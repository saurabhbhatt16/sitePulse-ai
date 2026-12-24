import { parseHtml } from "../../../lib/audit/parse-html.ts";
import {
  fetchSite,
  type FetchSiteOptions,
  type FetchSiteResult,
} from "../../../lib/audit/fetch-site.ts";
import {
  AuditGeminiError,
  generateAuditResult,
  type GenerateAuditOptions,
  type GeminiClientLike,
} from "../../../lib/audit/gemini.ts";
import type { AuditSignals } from "../../../lib/audit/prompt";
import { auditInputSchema } from "../../../lib/validation/audit-input.ts";
import type { AuditResult } from "../../../lib/validation/audit-result";
import { parsedHtmlSignalsSchema } from "../../../lib/validation/parsed-signals.ts";

const MAX_BODY_BYTES = 10 * 1024;
const TOTAL_BUDGET_MS = 20_000;
const MAX_FETCH_MS = 8000;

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
};

function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status });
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
    case "invalid_output":
      return 502;
  }
}

export function createAuditHandler(deps: AuditHandlerDeps = {}) {
  const now = deps.now ?? Date.now;
  const deadline = now() + (deps.deadlineMs ?? TOTAL_BUDGET_MS);
  const fetchFn = deps.fetchSite ?? fetchSite;
  const generateFn = deps.generateAudit ?? generateAuditResult;
  const generateOptions: Omit<GenerateAuditOptions, "deadline"> = {
    ...(deps.geminiClient !== undefined ? { client: deps.geminiClient } : {}),
    ...(deps.apiKey !== undefined ? { apiKey: deps.apiKey } : {}),
    ...(deps.model !== undefined ? { model: deps.model } : {}),
    ...(deps.sleep !== undefined ? { sleep: deps.sleep } : {}),
  };

  return async function auditHandler(request: Request): Promise<Response> {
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
    let signals: AuditSignals;

    if (input.mode === "url") {
      const remaining = deadline - now();
      if (remaining <= 0) return jsonError(504, "The AI service took too long. Try again.");

      let fetched: FetchSiteResult;
      try {
        fetched = await fetchFn(input.websiteUrl, {
          timeoutMs: Math.min(MAX_FETCH_MS, remaining),
        });
      } catch {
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
      const result = await generateFn(signals, { ...generateOptions, deadline });
      return Response.json(result, { status: 200 });
    } catch (error: unknown) {
      if (error instanceof AuditGeminiError) {
        return jsonError(geminiStatus(error.code), error.message);
      }
      return jsonError(502, "The AI response could not be used. Try again.");
    }
  };
}

export function POST(request: Request): Promise<Response> {
  return createAuditHandler()(request);
}
