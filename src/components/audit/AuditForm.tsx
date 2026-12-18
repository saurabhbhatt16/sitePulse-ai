"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import {
  auditInputSchema,
  defaultManualDraft,
  defaultUrlDraft,
  toFieldErrors,
  type AuditFieldName,
  type AuditInput,
  type AuditMode,
  type ManualDraft,
} from "@/lib/validation/audit-input";
import { Field } from "./Field";
import { ModeToggle } from "./ModeToggle";

export default function AuditForm() {
  const [mode, setMode] = useState<AuditMode>("url");
  const [urlDraft, setUrlDraft] = useState(defaultUrlDraft);
  const [manualDraft, setManualDraft] = useState(defaultManualDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<AuditInput | null>(null);

  const draft = mode === "url" ? urlDraft : manualDraft;
  const hasErrors = Object.keys(errors).length > 0;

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
    setSubmitted(null);
  }

  function updateWebsiteUrl(value: string) {
    setUrlDraft((current) => ({ ...current, websiteUrl: value }));
    clearError("websiteUrl");
    setSubmitted(null);
  }

  function updateManual(
    field: Exclude<keyof ManualDraft, "mode">,
    value: string,
  ) {
    setManualDraft((current) => ({ ...current, [field]: value }));
    clearError(field);
    setSubmitted(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = auditInputSchema.safeParse(draft);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      setSubmitted(null);
      return;
    }

    setErrors({});
    setSubmitted(result.data);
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

      <form onSubmit={handleSubmit} noValidate className="mt-6">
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
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
        >
          Continue to audit
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </form>

      {submitted ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0" />
            Input validated locally
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
            No API call yet — /api/audit arrives in Module 5.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-white/70 p-3 text-xs text-zinc-800 dark:bg-black/30 dark:text-zinc-100">
            {JSON.stringify(submitted, null, 2)}
          </pre>
        </div>
      ) : null}
    </section>
  );
}
