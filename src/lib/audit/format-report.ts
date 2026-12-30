import {
  currentRevenue,
  projectedRevenue,
  type SimulatorInputs,
} from "../simulator/calculate.ts";
import type { AuditResult } from "../validation/audit-result";

type ReportFormats = {
  plainText: string;
  markdown: string;
  csv: string;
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

function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function formatCsv(
  result: AuditResult,
  current: number,
  projected: number,
  totalLiftPct: number,
): string {
  const rows: Array<[string, string, string, string]> = [
    ["Section", "Item", "Value", "Detail"],
    ...(
      [
        ["Overall", result.overall],
        ["SEO", result.seo],
        ["Mobile", result.mobile],
        ["Conversion", result.conversion],
      ] as const
    ).map(([label, value]) => ["Score", label, String(value), ""] as [string, string, string, string]),
    ...result.issues.map(
      (issue): [string, string, string, string] => [
        "Issue",
        issue.severity,
        issue.title,
        issue.detail,
      ],
    ),
    ...result.recommendations.map(
      (recommendation): [string, string, string, string] => [
        "Fix",
        recommendation.title,
        `${recommendation.estimatedLiftPct}%`,
        recommendation.detail,
      ],
    ),
    ["Simulator", "Monthly visitors", String(result.simulatorDefaults.monthlyVisitors), ""],
    ["Simulator", "Conversion rate", `${result.simulatorDefaults.conversionRatePct}%`, ""],
    [
      "Simulator",
      "Average customer value (INR)",
      String(result.simulatorDefaults.averageCustomerValue),
      "",
    ],
    ["Simulator", "Total estimated lift", `${totalLiftPct}%`, ""],
    ["Simulator", "Estimated current monthly revenue (INR)", String(current), ""],
    ["Simulator", "Estimated projected monthly revenue (INR)", String(projected), ""],
    ["Note", "Currency", CURRENCY_NOTE, ""],
  ];

  return `${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

export function formatReport(result: AuditResult): ReportFormats {
  const defaults: SimulatorInputs = result.simulatorDefaults;
  const { monthlyVisitors, conversionRatePct, averageCustomerValue } = defaults;
  const current = currentRevenue(defaults);
  const totalLiftPct = result.recommendations.reduce(
    (sum, recommendation) => sum + recommendation.estimatedLiftPct,
    0,
  );
  const projected = projectedRevenue(defaults, result.recommendations);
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
    `Monthly visitors: ${formatNumber(monthlyVisitors)}\nConversion rate: ${conversionRatePct}%\nAverage customer value: ${formatInr(averageCustomerValue)}\nTotal estimated lift: ${totalLiftPct}%\nEstimated current monthly revenue: ${formatInr(current)}\nEstimated projected monthly revenue (all fixes): ${formatInr(projected)}`,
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
    `- Monthly visitors: ${formatNumber(monthlyVisitors)}\n- Conversion rate: ${conversionRatePct}%\n- Average customer value: ${formatInr(averageCustomerValue)}\n- Total estimated lift: ${totalLiftPct}%\n- Estimated current monthly revenue: ${formatInr(current)}\n- Estimated projected monthly revenue (all fixes): ${formatInr(projected)}`,
    "## Currency note",
    CURRENCY_NOTE,
  ].join("\n\n");

  return { plainText, markdown, csv: formatCsv(result, current, projected, totalLiftPct) };
}
