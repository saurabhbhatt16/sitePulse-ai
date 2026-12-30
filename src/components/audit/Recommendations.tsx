import { TrendingUp } from "lucide-react";
import type { AuditResult } from "@/lib/validation/audit-result";

type RecommendationsProps = {
  recommendations: AuditResult["recommendations"];
};

export function Recommendations({ recommendations }: RecommendationsProps) {
  return (
    <ol className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {recommendations.map((recommendation, index) => (
        <li
          key={recommendation.title}
          className="py-4 first:pt-0 last:pb-0"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {recommendation.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                  {recommendation.detail}
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-1 self-start rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <TrendingUp aria-hidden className="h-3.5 w-3.5" />+{recommendation.estimatedLiftPct}%
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
