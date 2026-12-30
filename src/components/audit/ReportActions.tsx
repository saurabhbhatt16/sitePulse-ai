"use client";

import { useMemo } from "react";
import { Download, FileDown, FileText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { formatPdf } from "@/lib/audit/format-pdf";
import { formatReport } from "@/lib/audit/format-report";
import type { AuditResult } from "@/lib/validation/audit-result";

type ReportActionsProps = {
  result: AuditResult;
};

const MD_ERROR = "Markdown download failed. Try again.";
const PDF_ERROR = "PDF download failed. Try again.";

export function ReportActions({ result }: ReportActionsProps) {
  const report = useMemo(() => formatReport(result), [result]);
  const { showToast } = useToast();

  function handleDownload() {
    try {
      const blob = new Blob([report.markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "site-pulse-ai-report.md";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Downloaded report");
    } catch {
      showToast(MD_ERROR, "error");
    }
  }

  async function handleDownloadPdf() {
    try {
      const bytes = await formatPdf(result);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "site-pulse-ai-report.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Downloaded PDF");
    } catch {
      showToast(PDF_ERROR, "error");
    }
  }

  return (
    <Card title="Export report" icon={FileText}>
      <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-300">
        Download the Markdown or PDF version of the report.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:border-emerald-800 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
        >
          <Download aria-hidden className="h-4 w-4" />
          Download .md
        </button>
        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition-colors duration-200 hover:border-emerald-500 hover:bg-zinc-50 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-zinc-900 dark:hover:text-emerald-300"
        >
          <FileDown aria-hidden className="h-4 w-4" />
          Download PDF
        </button>
      </div>
    </Card>
  );
}
