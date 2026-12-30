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
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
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
      <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
        <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0" />
        No issues detected.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {issues.map((issue, index) => {
        const meta = severityMeta[issue.severity];
        const Icon = meta.Icon;

        return (
          <li key={`${issue.title}-${index}`} className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <span
                className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.className}`}
              >
                <Icon aria-hidden className="h-3.5 w-3.5" />
                {meta.label}
              </span>
              <div className={`min-w-0 border-l-2 pl-3 ${meta.accent}`}>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {issue.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                  {issue.detail}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
