import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { auditResultSchema, type AuditResult } from "../validation/audit-result.ts";
import { SYSTEM_INSTRUCTION, buildUserPrompt, type AuditSignals } from "./prompt.ts";

export type AuditGeminiErrorCode =
  | "missing_key"
  | "rate_limited"
  | "unavailable"
  | "model_not_found"
  | "timeout"
  | "network_error"
  | "invalid_output";

const ERROR_MESSAGES: Record<AuditGeminiErrorCode, string> = {
  missing_key: "The AI service is not configured.",
  rate_limited: "Free-tier limit reached. Try again later.",
  unavailable: "The AI service is busy. Try again in a minute.",
  model_not_found: "The configured AI model was not found. Check GEMINI_MODEL.",
  timeout: "The AI service took longer than expected. Try again.",
  network_error: "The AI service could not be reached. Try again.",
  invalid_output: "The AI response could not be used. Try again.",
};

export class AuditGeminiError extends Error {
  readonly code: AuditGeminiErrorCode;

  constructor(code: AuditGeminiErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "AuditGeminiError";
    this.code = code;
  }
}

export type GeminiGenerateParams = {
  model: string;
  contents: string;
  config?: {
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: unknown;
    temperature?: number;
    abortSignal?: AbortSignal;
  };
};

export type GeminiClientLike = {
  models: {
    generateContent: (params: GeminiGenerateParams) => Promise<{ text?: string | null }>;
  };
};

export type GenerateAuditOptions = {
  deadline?: number;
  budgetMs?: number;
  client?: GeminiClientLike;
  apiKey?: string;
  model?: string;
  sleep?: (ms: number) => Promise<void>;
};

export const GEMINI_BUDGET_MS = 60_000;
const RETRY_DELAY_MS = 2000;
const RETRY_MIN_REMAINING_MS = 3000;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const scoreSchema: Schema = {
  type: Type.INTEGER,
  minimum: 0,
  maximum: 100,
};

const issueSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, maxLength: "120" },
    severity: { type: Type.STRING, format: "enum", enum: ["high", "medium", "low"] },
    detail: { type: Type.STRING, maxLength: "240" },
  },
  required: ["title", "severity", "detail"],
  propertyOrdering: ["title", "severity", "detail"],
  minProperties: "3",
  maxProperties: "3",
};

const recommendationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, maxLength: "120" },
    detail: { type: Type.STRING, maxLength: "400" },
    estimatedLiftPct: { type: Type.NUMBER, minimum: 0, maximum: 100 },
  },
  required: ["title", "detail", "estimatedLiftPct"],
  propertyOrdering: ["title", "detail", "estimatedLiftPct"],
  minProperties: "3",
  maxProperties: "3",
};

const geminiResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overall: scoreSchema,
    seo: scoreSchema,
    mobile: scoreSchema,
    conversion: scoreSchema,
    issues: { type: Type.ARRAY, maxItems: "12", items: issueSchema },
    recommendations: {
      type: Type.ARRAY,
      minItems: "3",
      maxItems: "3",
      items: recommendationSchema,
    },
    simulatorDefaults: {
      type: Type.OBJECT,
      properties: {
        monthlyVisitors: { type: Type.INTEGER, minimum: 0 },
        conversionRatePct: { type: Type.NUMBER, minimum: 0, maximum: 100 },
        averageCustomerValue: { type: Type.NUMBER, minimum: 0 },
      },
      required: ["monthlyVisitors", "conversionRatePct", "averageCustomerValue"],
      propertyOrdering: ["monthlyVisitors", "conversionRatePct", "averageCustomerValue"],
      minProperties: "3",
      maxProperties: "3",
    },
  },
  required: [
    "overall",
    "seo",
    "mobile",
    "conversion",
    "issues",
    "recommendations",
    "simulatorDefaults",
  ],
  propertyOrdering: [
    "overall",
    "seo",
    "mobile",
    "conversion",
    "issues",
    "recommendations",
    "simulatorDefaults",
  ],
  minProperties: "7",
  maxProperties: "7",
};

function extractStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as Record<string, unknown>;

  for (const key of ["status", "statusCode"]) {
    const value = candidate[key];
    if (typeof value === "number") return value;
    if (typeof value === "string" && /^\d{3}$/.test(value)) return Number(value);
  }

  const httpResponse = candidate.sdkHttpResponse;
  if (httpResponse && typeof httpResponse === "object") {
    const status = (httpResponse as { status?: unknown }).status;
    if (typeof status === "number") return status;
    if (typeof status === "string" && /^\d{3}$/.test(status)) return Number(status);
  }

  return undefined;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function statusToError(status: number | undefined): AuditGeminiError {
  if (status === 429) return new AuditGeminiError("rate_limited");
  if (status === 404) return new AuditGeminiError("model_not_found");
  if (status === 503) return new AuditGeminiError("unavailable");
  if (status === undefined) return new AuditGeminiError("network_error");
  return new AuditGeminiError("invalid_output");
}

export async function generateAuditResult(
  signals: AuditSignals,
  options: GenerateAuditOptions,
): Promise<AuditResult> {
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) throw new AuditGeminiError("missing_key");

  const model = options.model ?? (process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL);
  const client =
    options.client ?? (new GoogleGenAI({ apiKey }) as unknown as GeminiClientLike);
  const sleep = options.sleep ?? defaultSleep;
  const contents = buildUserPrompt(signals);
  const deadline = options.deadline ?? Date.now() + (options.budgetMs ?? GEMINI_BUDGET_MS);
  let retried = false;

  while (true) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw new AuditGeminiError("timeout");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remainingMs);
    let text: string | null | undefined;

    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: geminiResponseSchema,
          temperature: 0,
          abortSignal: controller.signal,
        },
      });
      text = response?.text;
    } catch (error: unknown) {
      if (controller.signal.aborted) throw new AuditGeminiError("timeout");
      const status = extractStatus(error);
      const mapped = statusToError(status);
      if (
        (mapped.code === "unavailable" || mapped.code === "network_error") &&
        !retried &&
        deadline - Date.now() >= RETRY_MIN_REMAINING_MS
      ) {
        retried = true;
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      throw mapped;
    } finally {
      clearTimeout(timer);
    }

    if (typeof text !== "string" || !text.trim()) {
      throw new AuditGeminiError("invalid_output");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new AuditGeminiError("invalid_output");
    }

    const validated = auditResultSchema.safeParse(parsed);
    if (!validated.success) throw new AuditGeminiError("invalid_output");
    return validated.data;
  }
}
