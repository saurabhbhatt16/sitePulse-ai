import {
  Activity,
  CircleDollarSign,
  Gauge,
  Lightbulb,
  ListChecks,
  MousePointerClick,
  Users,
  type LucideIcon,
} from "lucide-react";
import { IssuesList } from "@/components/audit/IssuesList";
import { Recommendations } from "@/components/audit/Recommendations";
import { Card } from "@/components/ui/Card";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { ScoreGauge } from "@/components/ui/ScoreGauge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ESTIMATED_INR_PER_USD } from "@/lib/constants";
import { formatCurrency } from "@/lib/simulator/format";
import type { AuditResult } from "@/lib/validation/audit-result";

type ScorecardProps = {
  result: AuditResult;
};

type StatProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

function Stat({ icon: Icon, label, value }: StatProps) {
  return (
    <div className="flex items-start gap-3 bg-[var(--surface)] p-4 sm:p-5">
      <Icon aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
      <div>
        <p className="text-xs text-[var(--muted)]">{label}</p>
        <p className="mt-1 text-base font-semibold text-[var(--foreground)]">{value}</p>
      </div>
    </div>
  );
}

export function Scorecard({ result }: ScorecardProps) {
  return (
    <section className="space-y-6">
      <Card title="Health score" icon={Gauge}>
        <div className="grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
          <ScoreGauge label="Overall" value={result.overall} />
          <ScoreGauge label="SEO" value={result.seo} />
          <ScoreGauge label="Mobile" value={result.mobile} />
          <ScoreGauge label="Conversion" value={result.conversion} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Detected issues" icon={ListChecks}>
          <IssuesList issues={result.issues} />
        </Card>
        <Card title="Prioritized fixes" icon={Lightbulb}>
          <Recommendations recommendations={result.recommendations} />
        </Card>
      </div>

      <Card title="Simulator defaults" icon={Activity}>
        <div className="grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-3">
          <Stat
            icon={Users}
            label="Visitors / month"
            value={formatNumber(result.simulatorDefaults.monthlyVisitors)}
          />
          <Stat
            icon={MousePointerClick}
            label="Conversion rate"
            value={`${formatNumber(result.simulatorDefaults.conversionRatePct)}%`}
          />
          <Stat
            icon={CircleDollarSign}
            label="Customer value (INR)"
            value={formatCurrency(
              result.simulatorDefaults.averageCustomerValue,
              "INR",
              ESTIMATED_INR_PER_USD,
            )}
          />
        </div>
      </Card>
    </section>
  );
}

export function ScorecardSkeleton() {
  return (
    <section className="space-y-6" aria-busy="true">
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-44" />
          ))}
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        </Card>
        <Card>
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        </Card>
      </div>
    </section>
  );
}

export function ScorecardError({ message }: { message?: string }) {
  return (
    <section className="space-y-6">
      <ErrorFallback message={message} />
    </section>
  );
}
