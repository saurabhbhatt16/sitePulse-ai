"use client";

import { ReportActions } from "@/components/audit/ReportActions";
import { sampleAuditResult } from "@/lib/audit/sample-result";

export function SampleReportDownloads() {
  return (
    <div className="space-y-3">
      <p className="text-center text-xs font-medium text-zinc-600 dark:text-zinc-400">
        Sample report. Data is fictional, no API call.
      </p>
      <ReportActions result={sampleAuditResult} />
    </div>
  );
}
