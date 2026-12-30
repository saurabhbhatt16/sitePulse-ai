"use client";

import { ReportActions } from "@/components/audit/ReportActions";
import { sampleAuditResult } from "@/lib/audit/sample-result";

export function SampleReportDownloads() {
  return (
    <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(24,33,28,0.04)]">
      <p className="text-xs font-medium tracking-[0.04em] text-[var(--muted)] uppercase">
        Sample report. Data is fictional, no API call.
      </p>
      <ReportActions result={sampleAuditResult} />
    </div>
  );
}
