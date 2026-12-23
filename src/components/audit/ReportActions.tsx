"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, FileText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatReport } from "@/lib/audit/format-report";
import type { AuditResult } from "@/lib/validation/audit-result";

type ReportActionsProps = {
  result: AuditResult;
};

type Feedback = {
  message: string;
  tone: "success" | "error";
};

const COPY_ERROR = "Copy failed — clipboard unavailable. Use Download instead.";

export function ReportActions({ result }: ReportActionsProps) {
  const report = useMemo(() => formatReport(result), [result]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    };
  }, []);

  function showFeedback(next: Feedback) {
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    setFeedback(next);
    feedbackTimeout.current = setTimeout(() => setFeedback(null), 2000);
  }

  async function handleCopy() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      showFeedback({ message: COPY_ERROR, tone: "error" });
      return;
    }
    try {
      await navigator.clipboard.writeText(report.plainText);
      showFeedback({ message: "Copied report", tone: "success" });
    } catch {
      showFeedback({ message: COPY_ERROR, tone: "error" });
    }
  }

  function handleDownload() {
    const blob = new Blob([report.markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "site-pulse-ai-report.md";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showFeedback({ message: "Downloaded report", tone: "success" });
  }

  return (
    <Card title="Export report" icon={FileText}>
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Copy the plain-text report or download the Markdown version.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
        >
          <Copy aria-hidden className="h-4 w-4" />
          Copy plain text
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:bg-emerald-500 dark:hover:bg-emerald-400"
        >
          <Download aria-hidden className="h-4 w-4" />
          Download .md
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={`mt-3 min-h-5 text-xs ${
          feedback?.tone === "error"
            ? "text-red-700 dark:text-red-300"
            : "text-emerald-700 dark:text-emerald-300"
        }`}
      >
        {feedback?.message ?? "\u00a0"}
      </p>
    </Card>
  );
}
