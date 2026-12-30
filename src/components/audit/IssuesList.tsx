import { AlertTriangle, CheckCircle2, Info, ShieldAlert, type LucideIcon } from "lucide-react";
import type { AuditResult } from "@/lib/validation/audit-result";

type IssuesListProps = {
  issues: AuditResult["issues"];
};

const severityMeta = {
  high: {
    Icon: ShieldAlert,
    label: "High",
    accent: "border-l-red-600 dark:border-l-red-400",
    className:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
  },
  medium: {
    Icon: AlertTriangle,
    label: "Medium",
    accent: "border-l-amber-600 dark:border-l-amber-400",
    className:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
  },
  low: {
    Icon: Info,
    label: "Low",
    accent: "border-l-sky-600 dark:border-l-sky-400",
    className:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300",
  },
} satisfies Record<
  AuditResult["issues"][number]["severity"],
  { Icon: LucideIcon; label: string; accent: string; className: string }
>;

export function IssuesList({ issues }: IssuesListProps) {
  if (issues.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
        <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0 text-[var(--accent)]" />
        No major issues detected from the available signals.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {issues.map((issue) => {
        const meta = severityMeta[issue.severity];
        const Icon = meta.Icon;

        return (
          <li
            key={`${issue.severity}-${issue.title}`}
            className={`flex items-start gap-3 rounded-lg border border-l-4 border-[var(--border)] bg-[var(--surface)] p-4 ${meta.accent}`}
          >
            <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--foreground)]">{issue.title}</p>
                <span
                  className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.className}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{issue.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
