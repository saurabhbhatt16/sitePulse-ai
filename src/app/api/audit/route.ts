import { parseHtml } from "../../../lib/audit/parse-html.ts";
import {
  fetchSite,
  type FetchSiteOptions,
  type FetchSiteResult,
} from "../../../lib/audit/fetch-site.ts";
import {
  AuditGeminiError,
  GEMINI_BUDGET_MS,
  generateAuditResult,
  type GenerateAuditOptions,
  type GeminiClientLike,
} from "../../../lib/audit/gemini.ts";
import type { AuditSignals } from "../../../lib/audit/prompt";
import {
  createRouteGuard,
  getClientId,
  RATE_LIMIT_WINDOW_MS,
  type RouteGuard,
} from "../../../lib/audit/route-guard.ts";
import { auditInputSchema } from "../../../lib/validation/audit-input.ts";
import type { AuditResult } from "../../../lib/validation/audit-result";
import { parsedHtmlSignalsSchema } from "../../../lib/validation/parsed-signals.ts";

export const maxDuration = 90;

const MAX_BODY_BYTES = 10 * 1024;
const MAX_FETCH_MS = 8000;
const RATE_LIMIT_MESSAGE =
  "Too many audits right now. Please wait a minute and try again.";
const defaultGuard = createRouteGuard();

type FetchSiteFn = (input: string, opts?: FetchSiteOptions) => Promise<FetchSiteResult>;
type GenerateAuditFn = (
  signals: AuditSignals,
  options: GenerateAuditOptions,
) => Promise<AuditResult>;

export type AuditHandlerDeps = {
  fetchSite?: FetchSiteFn;
  generateAudit?: GenerateAuditFn;
  geminiClient?: GeminiClientLike;
  apiKey?: string;
  model?: string;
  sleep?: (ms: number) => Promise<void>;
  deadlineMs?: number;
  now?: () => number;
  guard?: RouteGuard;
};

function jsonError(
  status: number,
  error: string,
  headers?: HeadersInit,
): Response {
  return Response.json({ error }, { status, headers });
}

function methodNotAllowed(): Response {
  return jsonError(405, "Method not allowed.");
}

export function GET(): Response {
  return methodNotAllowed();
}

export function PUT(): Response {
  return methodNotAllowed();
}

export function PATCH(): Response {
  return methodNotAllowed();
}

export function DELETE(): Response {
  return methodNotAllowed();
}

async function readBodyWithLimit(
  request: Request,
): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const declared = request.headers.get("content-length");
  if (declared) {
    const length = Number(declared);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
      return { ok: false, response: jsonError(413, "The request is too large.") };
    }
  }

  const body = request.body;
  if (!body) return { ok: true, text: "" };

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, response: jsonError(413, "The request is too large.") };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder("utf-8", { fatal: false }).decode(merged) };
}

function mapFetchError(error: Extract<FetchSiteResult, { ok: false }>): Response {
  switch (error.code) {
    case "invalid_url":
      return jsonError(400, "Please check the form fields.");
    case "timeout":
      return jsonError(504, error.message);
    case "blocked":
      return jsonError(422, error.message);
    case "dns_failure":
      return jsonError(422, error.message);
    case "non_html":
      return jsonError(422, error.message);
    case "too_large":
      return jsonError(413, error.message);
    case "network_error":
      return jsonError(502, error.message);
  }
}

function geminiStatus(code: AuditGeminiError["code"]): number {
  switch (code) {
    case "missing_key":
      return 500;
    case "rate_limited":
      return 429;
    case "unavailable":
      return 503;
    case "model_not_found":
      return 500;
    case "timeout":
      return 504;
    case "network_error":
    case "invalid_output":
      return 502;
  }
}

function isAbortError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

export function createAuditHandler(deps: AuditHandlerDeps = {}) {
  const now = deps.now ?? Date.now;
  const guard = deps.guard ?? defaultGuard;
  const fetchFn = deps.fetchSite ?? fetchSite;
  const generateFn = deps.generateAudit ?? generateAuditResult;
  const generateOptions: Omit<GenerateAuditOptions, "deadline"> = {
    ...(deps.geminiClient !== undefined ? { client: deps.geminiClient } : {}),
    ...(deps.apiKey !== undefined ? { apiKey: deps.apiKey } : {}),
    ...(deps.model !== undefined ? { model: deps.model } : {}),
    ...(deps.sleep !== undefined ? { sleep: deps.sleep } : {}),
  };

  return async function auditHandler(request: Request): Promise<Response> {
    if (!guard.allow(getClientId(request))) {
      return jsonError(
        429,
        RATE_LIMIT_MESSAGE,
        { "Retry-After": String(Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)) },
      );
    }

    const body = await readBodyWithLimit(request);
    if (!body.ok) return body.response;

    let raw: unknown;
    try {
      raw = JSON.parse(body.text);
    } catch {
      return jsonError(400, "Please check the form fields.");
    }

    const parsed = auditInputSchema.safeParse(raw);
    if (!parsed.success) return jsonError(400, "Please check the form fields.");

    const input = parsed.data;
    const cached = guard.getCached(input);
    if (cached) {
      return Response.json(cached, {
        status: 200,
        headers: { "x-sitepulse-cache": "HIT" },
      });
    }

    let signals: AuditSignals;

    if (input.mode === "url") {
      let fetched: FetchSiteResult;
      try {
        fetched = await fetchFn(input.websiteUrl, { timeoutMs: MAX_FETCH_MS });
      } catch (error: unknown) {
        if (isAbortError(error)) {
          return jsonError(504, "The site took too long to respond. Try again or use Manual mode.");
        }
        return jsonError(502, "We couldn't reach this site. Check the URL or try again.");
      }
      if (!fetched.ok) return mapFetchError(fetched);

      let parsedSignals;
      try {
        parsedSignals = parsedHtmlSignalsSchema.safeParse(
          parseHtml(fetched.html, fetched.url),
        );
      } catch {
        return jsonError(422, "We couldn't analyze that page. Try Manual mode.");
      }
      if (!parsedSignals.success) {
        return jsonError(422, "We couldn't analyze that page. Try Manual mode.");
      }

      signals = { mode: "url", url: input.websiteUrl, parsed: parsedSignals.data };
    } else {
      signals = {
        mode: "manual",
        businessName: input.businessName,
        niche: input.niche,
        city: input.city,
        currentMonthlyCustomers: input.currentMonthlyCustomers,
      };
    }

    try {
      const deadline = now() + (deps.deadlineMs ?? GEMINI_BUDGET_MS);
      const result = await generateFn(signals, { ...generateOptions, deadline });
      guard.setCached(input, result);
      return Response.json(result, { status: 200 });
    } catch (error: unknown) {
      if (error instanceof AuditGeminiError) {
        return jsonError(geminiStatus(error.code), error.message);
      }
      if (isAbortError(error)) {
        return jsonError(504, "The AI service took longer than expected. Try again.");
      }
      return jsonError(502, "The AI response could not be used. Try again.");
    }
  };
}

export function POST(request: Request): Promise<Response> {
  return createAuditHandler()(request);
}
