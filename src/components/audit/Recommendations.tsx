import { TrendingUp } from "lucide-react";
import type { AuditResult } from "@/lib/validation/audit-result";

type RecommendationsProps = {
  recommendations: AuditResult["recommendations"];
};

export function Recommendations({ recommendations }: RecommendationsProps) {
  return (
    <ol className="divide-y divide-[var(--border)]">
      {recommendations.map((recommendation, index) => (
        <li
          key={recommendation.title}
          className="py-4 first:pt-0 last:pb-0"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[var(--foreground)]">
                  {recommendation.title}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  {recommendation.detail}
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
              <TrendingUp aria-hidden className="h-3.5 w-3.5" />
              +{recommendation.estimatedLiftPct}% lift
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
