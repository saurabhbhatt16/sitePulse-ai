"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CircleAlert } from "lucide-react";
import {
  auditInputSchema,
  defaultManualDraft,
  defaultUrlDraft,
  toFieldErrors,
  type AuditFieldName,
  type AuditMode,
  type ManualDraft,
} from "@/lib/validation/audit-input";
import { auditResultSchema, type AuditResult } from "@/lib/validation/audit-result";
import { useToast } from "@/components/ui/Toast";
import { Field } from "./Field";
import { ModeToggle } from "./ModeToggle";
import { ReportActions } from "./ReportActions";
import { Scorecard, ScorecardError, ScorecardSkeleton } from "./Scorecard";
import { RoiSimulator } from "@/components/simulator/RoiSimulator";

type AuditStatus = "idle" | "loading" | "success" | "error";

const GENERIC_ERROR = "The AI response could not be used. Try again.";
const CLIENT_TIMEOUT_MS = 90_000;
const FIELD_ORDER: Record<AuditMode, AuditFieldName[]> = {
  url: ["websiteUrl"],
  manual: ["businessName", "niche", "city", "currentMonthlyCustomers"],
};

type AuditFormProps = {
  initialMode?: AuditMode;
};

export default function AuditForm({ initialMode = "url" }: AuditFormProps) {
  const [mode, setMode] = useState<AuditMode>(initialMode);
  const [urlDraft, setUrlDraft] = useState(defaultUrlDraft);
  const [manualDraft, setManualDraft] = useState(defaultManualDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<AuditStatus>("idle");
  const [result, setResult] = useState<AuditResult | null>(null);
  const [resultVersion, setResultVersion] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const fieldRefs = useRef<Partial<Record<AuditFieldName, HTMLInputElement | null>>>({});
  const { showToast } = useToast();

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const draft = mode === "url" ? urlDraft : manualDraft;
  const hasErrors = Object.keys(errors).length > 0;

  function resetLiveResult() {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setStatus("idle");
    setResult(null);
    setErrorMessage(null);
  }

  function clearError(field: string) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function changeMode(next: AuditMode) {
    setMode(next);
    setErrors({});
    resetLiveResult();
  }

  function updateWebsiteUrl(value: string) {
    setUrlDraft((current) => ({ ...current, websiteUrl: value }));
    clearError("websiteUrl");
    resetLiveResult();
  }

  function updateManual(
    field: Exclude<keyof ManualDraft, "mode">,
    value: string,
  ) {
    setManualDraft((current) => ({ ...current, [field]: value }));
    clearError(field);
    resetLiveResult();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsedInput = auditInputSchema.safeParse(draft);
    if (!parsedInput.success) {
      const nextErrors = toFieldErrors(parsedInput.error);
      setErrors(nextErrors);
      resetLiveResult();
      const firstInvalid = FIELD_ORDER[draft.mode].find((field) => nextErrors[field]);
      if (firstInvalid) fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setErrors({});
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);
    setStatus("loading");
    setResult(null);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedInput.data),
        signal: controller.signal,
      });

      const data: unknown = await response.json().catch(() => null);
      if (controller.signal.aborted) return;

      if (!response.ok) {
        const bodyError =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof (data as { error?: unknown }).error === "string"
            ? (data as { error: string }).error
            : GENERIC_ERROR;
        setErrorMessage(bodyError);
        setStatus("error");
        showToast(bodyError, "error");
        return;
      }

      const parsedResult = auditResultSchema.safeParse(data);
      if (controller.signal.aborted) return;
      if (!parsedResult.success) {
        setErrorMessage(GENERIC_ERROR);
        setStatus("error");
        showToast(GENERIC_ERROR, "error");
        return;
      }

      setResult(parsedResult.data);
      setResultVersion((current) => current + 1);
      setStatus("success");
    } catch {
      if (controller.signal.aborted) {
        if (timedOut) {
          const message = "The AI service took longer than expected. Try again.";
          setErrorMessage(message);
          setStatus("error");
          showToast(message, "error");
        }
        return;
      }
      const message = "We couldn't reach the audit service. Try again.";
      setErrorMessage(message);
      setStatus("error");
      showToast(message, "error");
    } finally {
      clearTimeout(timeoutId);
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }

  const fields: Record<AuditFieldName, string | undefined> = {
    websiteUrl: errors.websiteUrl,
    businessName: errors.businessName,
    niche: errors.niche,
    city: errors.city,
    currentMonthlyCustomers: errors.currentMonthlyCustomers,
  };

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(24,33,28,0.04)] sm:p-6">
      <div className="mb-6 border-b border-[var(--border)] pb-5">
        <p className="text-xs font-semibold tracking-[0.08em] text-[var(--accent)] uppercase">Audit setup</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--foreground)]">Start with a URL or business details</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Choose a mode, enter the details, and get a scored report with practical fixes.</p>
      </div>
      <ModeToggle value={mode} onChange={changeMode} />

      <form onSubmit={handleSubmit} noValidate aria-busy={status === "loading"} className="mt-6">
        {hasErrors ? (
          <p
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          >
            <CircleAlert aria-hidden className="h-4 w-4 shrink-0" />
            Please fix the highlighted fields.
          </p>
        ) : null}

        {mode === "url" ? (
          <Field
            ref={(node) => {
              fieldRefs.current.websiteUrl = node;
            }}
            id="websiteUrl"
            label="Website URL"
            value={urlDraft.websiteUrl}
            onChange={updateWebsiteUrl}
            error={fields.websiteUrl}
            placeholder="https://example.com"
            type="url"
            inputMode="url"
            hint="Include https:// — the public page check runs after this step."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              ref={(node) => {
                fieldRefs.current.businessName = node;
              }}
              id="businessName"
              label="Business name"
              value={manualDraft.businessName}
              onChange={(value) => updateManual("businessName", value)}
              error={fields.businessName}
              placeholder="Acme Studio"
            />
            <Field
              ref={(node) => {
                fieldRefs.current.niche = node;
              }}
              id="niche"
              label="Niche"
              value={manualDraft.niche}
              onChange={(value) => updateManual("niche", value)}
              error={fields.niche}
              placeholder="Local dental clinic"
            />
            <Field
              ref={(node) => {
                fieldRefs.current.city = node;
              }}
              id="city"
              label="City"
              value={manualDraft.city}
              onChange={(value) => updateManual("city", value)}
              error={fields.city}
              placeholder="Pune"
            />
            <Field
              ref={(node) => {
                fieldRefs.current.currentMonthlyCustomers = node;
              }}
              id="currentMonthlyCustomers"
              label="Current monthly customers"
              value={manualDraft.currentMonthlyCustomers}
              onChange={(value) =>
                updateManual("currentMonthlyCustomers", value)
              }
              error={fields.currentMonthlyCustomers}
              placeholder="120"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
            />
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-[var(--muted)]">Takes a moment. Results are based on public page signals.</p>
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1f6a4a] px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#19573d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto dark:bg-[#7bc89f] dark:text-[#102319] dark:hover:bg-[#93d6b1]"
          >
            {status === "loading" ? "Auditing..." : "Continue to audit"}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </button>
        </div>
      </form>

      {status === "loading" ? (
        <div className="mt-6">
          <ScorecardSkeleton />
        </div>
      ) : null}

      {status === "error" ? (
        <div className="mt-6">
          <ScorecardError message={errorMessage ?? undefined} />
        </div>
      ) : null}

      {status === "success" && result ? (
        <div className="mt-6 space-y-6">
          <Scorecard result={result} />
          <ReportActions result={result} />
          <RoiSimulator key={resultVersion} result={result} />
        </div>
      ) : null}
    </section>
  );
}
