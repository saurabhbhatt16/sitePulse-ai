"use client";

import { useMemo } from "react";
import { Copy, Download, FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { formatPdf } from "@/lib/audit/format-pdf";
import { formatReport } from "@/lib/audit/format-report";
import type { AuditResult } from "@/lib/validation/audit-result";

type ReportActionsProps = {
  result: AuditResult;
};

const MD_ERROR = "Markdown download failed. Try again.";
const CSV_ERROR = "CSV download failed. Try again.";
const PDF_ERROR = "PDF download failed. Try again.";
const COPY_ERROR = "Copy failed. Try again.";

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReportActions({ result }: ReportActionsProps) {
  const report = useMemo(() => formatReport(result), [result]);
  const { showToast } = useToast();

  function handleDownload() {
    try {
      downloadBlob(
        new Blob([report.markdown], { type: "text/markdown;charset=utf-8" }),
        "site-pulse-ai-report.md",
      );
      showToast("Downloaded report");
    } catch {
      showToast(MD_ERROR, "error");
    }
  }

  function handleDownloadCsv() {
    try {
      downloadBlob(
        new Blob([report.csv], { type: "text/csv;charset=utf-8" }),
        "site-pulse-ai-report.csv",
      );
      showToast("Downloaded CSV");
    } catch {
      showToast(CSV_ERROR, "error");
    }
  }

  async function handleDownloadPdf() {
    try {
      const bytes = await formatPdf(result);
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "site-pulse-ai-report.pdf");
      showToast("Downloaded PDF");
    } catch {
      showToast(PDF_ERROR, "error");
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(report.markdown);
      showToast("Copied report");
    } catch {
      showToast(COPY_ERROR, "error");
    }
  }

  return (
    <Card title="Export report" icon={FileText}>
      <p className="text-sm leading-6 text-[var(--muted)]">
        Copy the report or download it as Markdown, CSV, or PDF.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1f6a4a] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#19573d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto dark:bg-[#7bc89f] dark:text-[#102319] dark:hover:bg-[#93d6b1]"
        >
          <Download aria-hidden className="h-4 w-4" />
          Download .md
        </button>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto"
        >
          <FileSpreadsheet aria-hidden className="h-4 w-4" />
          Download .csv
        </button>
        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto"
        >
          <FileDown aria-hidden className="h-4 w-4" />
          Download PDF
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto"
        >
          <Copy aria-hidden className="h-4 w-4" />
          Copy report
        </button>
      </div>
    </Card>
  );
}
