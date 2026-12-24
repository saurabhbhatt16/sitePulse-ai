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
import { Field } from "./Field";
import { ModeToggle } from "./ModeToggle";
import { ReportActions } from "./ReportActions";
import { Scorecard, ScorecardError, ScorecardSkeleton } from "./Scorecard";
import { RoiSimulator } from "@/components/simulator/RoiSimulator";

type AuditStatus = "idle" | "loading" | "success" | "error";

const GENERIC_ERROR = "The AI response could not be used. Try again.";
const CLIENT_TIMEOUT_MS = 90_000;

export default function AuditForm() {
  const [mode, setMode] = useState<AuditMode>("url");
  const [urlDraft, setUrlDraft] = useState(defaultUrlDraft);
  const [manualDraft, setManualDraft] = useState(defaultManualDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<AuditStatus>("idle");
  const [result, setResult] = useState<AuditResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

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
      setErrors(toFieldErrors(parsedInput.error));
      resetLiveResult();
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
        return;
      }

      const parsedResult = auditResultSchema.safeParse(data);
      if (controller.signal.aborted) return;
      if (!parsedResult.success) {
        setErrorMessage(GENERIC_ERROR);
        setStatus("error");
        return;
      }

      setResult(parsedResult.data);
      setStatus("success");
    } catch {
      if (controller.signal.aborted) {
        if (timedOut) {
          setErrorMessage("The AI service took longer than expected. Try again.");
          setStatus("error");
        }
        return;
      }
      setErrorMessage("We couldn't reach the audit service. Try again.");
      setStatus("error");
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
    <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/50 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-black/40 sm:p-7">
      <ModeToggle value={mode} onChange={changeMode} />

      <form onSubmit={handleSubmit} noValidate aria-busy={status === "loading"} className="mt-6">
        {hasErrors ? (
          <p
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <CircleAlert aria-hidden className="h-4 w-4 shrink-0" />
            Please fix the highlighted fields.
          </p>
        ) : null}

        {mode === "url" ? (
          <Field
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
              id="businessName"
              label="Business name"
              value={manualDraft.businessName}
              onChange={(value) => updateManual("businessName", value)}
              error={fields.businessName}
              placeholder="Acme Studio"
            />
            <Field
              id="niche"
              label="Niche"
              value={manualDraft.niche}
              onChange={(value) => updateManual("niche", value)}
              error={fields.niche}
              placeholder="Local dental clinic"
            />
            <Field
              id="city"
              label="City"
              value={manualDraft.city}
              onChange={(value) => updateManual("city", value)}
              error={fields.city}
              placeholder="Pune"
            />
            <Field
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

        <button
          type="submit"
          disabled={status === "loading"}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
        >
          {status === "loading" ? "Auditing…" : "Continue to audit"}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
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
          <RoiSimulator result={result} />
        </div>
      ) : null}
    </section>
  );
}
