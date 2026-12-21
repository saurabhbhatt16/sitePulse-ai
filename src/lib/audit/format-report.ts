import type { AuditResult } from "../validation/audit-result";

export type ReportFormats = {
  plainText: string;
  markdown: string;
};

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const CURRENCY_NOTE = "USD is an estimate only; all amounts shown are INR (₹).";

function formatInr(value: number): string {
  return INR_FORMATTER.format(value);
}

function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(value);
}

function formatRevenue(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatReport(result: AuditResult): ReportFormats {
  const { monthlyVisitors, conversionRatePct, averageCustomerValue } = result.simulatorDefaults;
  const currentRevenue = formatRevenue(
    monthlyVisitors * (conversionRatePct / 100) * averageCustomerValue,
  );
  const scores = [
    ["Overall", result.overall],
    ["SEO", result.seo],
    ["Mobile", result.mobile],
    ["Conversion", result.conversion],
  ] as const;

  const plainScores = scores.map(([label, value]) => `${label}: ${value}/100`).join("\n");
  const plainIssues = result.issues.length
    ? result.issues
        .map((issue) => `- [${issue.severity}] ${issue.title}\n  ${issue.detail}`)
        .join("\n\n")
    : "- None detected";
  const plainRecommendations = result.recommendations
    .map(
      (recommendation, index) =>
        `${index + 1}. ${recommendation.title}\n   Estimated lift: ${recommendation.estimatedLiftPct}%\n   ${recommendation.detail}`,
    )
    .join("\n\n");

  const markdownScores = scores
    .map(([label, value]) => `- **${label}:** ${value}/100`)
    .join("\n");
  const markdownIssues = result.issues.length
    ? result.issues
        .map((issue) => `- **[${issue.severity}] ${issue.title}** — ${issue.detail}`)
        .join("\n")
    : "- None detected";
  const markdownRecommendations = result.recommendations
    .map(
      (recommendation, index) =>
        `${index + 1}. **${recommendation.title}**\n   - Estimated lift: ${recommendation.estimatedLiftPct}%\n   - ${recommendation.detail}`,
    )
    .join("\n\n");

  const plainText = [
    "SITEPULSE AI AUDIT REPORT",
    "========================\n\nScores\n------",
    plainScores,
    "Detected issues\n---------------",
    plainIssues,
    "Prioritized fixes\n-----------------",
    plainRecommendations,
    "Simulator defaults\n------------------",
    `Monthly visitors: ${formatNumber(monthlyVisitors)}\nConversion rate: ${conversionRatePct}%\nAverage customer value: ${formatInr(averageCustomerValue)}\nEstimated current monthly revenue: ${formatInr(currentRevenue)}`,
    "Currency note\n-------------",
    CURRENCY_NOTE,
  ].join("\n\n");

  const markdown = [
    "# SitePulse AI Audit Report",
    "## Scores",
    markdownScores,
    "## Detected issues",
    markdownIssues,
    "## Prioritized fixes",
    markdownRecommendations,
    "## Simulator defaults",
    `- Monthly visitors: ${formatNumber(monthlyVisitors)}\n- Conversion rate: ${conversionRatePct}%\n- Average customer value: ${formatInr(averageCustomerValue)}\n- Estimated current monthly revenue: ${formatInr(currentRevenue)}`,
    "## Currency note",
    CURRENCY_NOTE,
  ].join("\n\n");

  return { plainText, markdown };
}
