import type { AuditResult } from "../src/lib/validation/audit-result";

type ReportModule = {
  CURRENCY_NOTE: string;
  formatReport: (result: AuditResult) => { plainText: string; markdown: string; csv: string };
};

type SampleModule = {
  sampleAuditResult: AuditResult;
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

function formatInr(value: number): string {
  return INR_FORMATTER.format(value);
}

async function loadReport(): Promise<ReportModule> {
  const modulePath = "../src/lib/audit/format-report.ts";
  return (await import(modulePath)) as ReportModule;
}

async function loadSample(): Promise<SampleModule> {
  const modulePath = "../src/lib/audit/sample-result.ts";
  return (await import(modulePath)) as SampleModule;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertIncludes(haystack: string, needle: string, label: string): void {
  assert(haystack.includes(needle), `${label}: missing ${JSON.stringify(needle)}`);
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const tests: TestCase[] = [
  {
    name: "reports include every recommendation title",
    run: async () => {
      const { formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      const report = formatReport(sampleAuditResult);
      for (const recommendation of sampleAuditResult.recommendations) {
        assertIncludes(report.plainText, recommendation.title, "plain text");
        assertIncludes(report.markdown, recommendation.title, "markdown");
      }
    },
  },
  {
    name: "reports include the overall score from the sample",
    run: async () => {
      const { formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      assert(sampleAuditResult.overall === 62, "sample overall score changed");
      const report = formatReport(sampleAuditResult);
      assertIncludes(
        report.plainText,
        `Overall: ${sampleAuditResult.overall}/100`,
        "plain text",
      );
      assertIncludes(
        report.markdown,
        `**Overall:** ${sampleAuditResult.overall}/100`,
        "markdown",
      );
    },
  },
  {
    name: "reports include INR amounts and the USD estimate note",
    run: async () => {
      const { CURRENCY_NOTE, formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      const defaults = sampleAuditResult.simulatorDefaults;
      assert(defaults.monthlyVisitors === 8200, "sample visitor count changed");
      assert(defaults.conversionRatePct === 1.8, "sample conversion rate changed");
      assert(defaults.averageCustomerValue === 2400, "sample customer value changed");
      assert(
        CURRENCY_NOTE === "USD is an estimate only; all amounts shown are INR (₹).",
        "currency note changed",
      );

      const report = formatReport(sampleAuditResult);
      const revenue = Math.round(
        (defaults.monthlyVisitors *
          (defaults.conversionRatePct / 100) *
          defaults.averageCustomerValue +
          Number.EPSILON) *
          100,
      ) / 100;
      const expectedVisitorLine = `Monthly visitors: ${NUMBER_FORMATTER.format(defaults.monthlyVisitors)}`;
      const expectedValueLine = `Average customer value: ${formatInr(defaults.averageCustomerValue)}`;
      const expectedRevenueLine = `Estimated current monthly revenue: ${formatInr(revenue)}`;

      for (const [label, text] of [
        ["plain text", report.plainText],
        ["markdown", report.markdown],
      ] as const) {
        assertIncludes(text, expectedVisitorLine, label);
        assertIncludes(text, expectedValueLine, label);
        assertIncludes(text, expectedRevenueLine, label);
        assertIncludes(text, CURRENCY_NOTE, label);
      }
      assertIncludes(report.plainText, "₹2,400", "plain text INR grouping");
      assertIncludes(report.markdown, "₹2,400", "markdown INR grouping");
      assertIncludes(report.plainText, "₹3,54,240", "plain text revenue grouping");
      assertIncludes(report.markdown, "₹3,54,240", "markdown revenue grouping");
    },
  },
  {
    name: "reports include total lift and projected monthly revenue",
    run: async () => {
      const { formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      const report = formatReport(sampleAuditResult);
      const totalLift = sampleAuditResult.recommendations.reduce(
        (sum, item) => sum + item.estimatedLiftPct,
        0,
      );
      assert(totalLift === 26, "unexpected sample total lift");

      for (const [label, text] of [
        ["plain text", report.plainText],
        ["markdown", report.markdown],
      ] as const) {
        assertIncludes(text, `Total estimated lift: ${totalLift}%`, label);
        assertIncludes(
          text,
          "Estimated projected monthly revenue (all fixes): ₹4,46,342",
          label,
        );
      }
    },
  },
  {
    name: "CSV report escapes commas, quotes, newlines, and formula prefixes",
    run: async () => {
      const { formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      const trickyTitle = '=SUM("A1", "B1")\nNext line';
      const result: AuditResult = {
        ...sampleAuditResult,
        recommendations: [
          { ...sampleAuditResult.recommendations[0], title: trickyTitle },
          ...sampleAuditResult.recommendations.slice(1),
        ],
      };

      const csv = formatReport(result).csv;
      assert(csv.startsWith("Section,Item,Value,Detail\r\n"), "missing CSV header");
      assert(csv.endsWith("\r\n"), "missing trailing CRLF");
      assertIncludes(csv, '"\'=SUM(""A1"", ""B1"")\nNext line"', "escaped cell");
      assertIncludes(csv, "Score,Overall,62,", "score row");
      assertIncludes(
        csv,
        "Simulator,Estimated current monthly revenue (INR),354240,",
        "current revenue row",
      );
      assertIncludes(
        csv,
        "Simulator,Estimated projected monthly revenue (INR),446342.4,",
        "projected revenue row",
      );
      assertIncludes(csv, "Simulator,Total estimated lift,26%,", "total lift row");
    },
  },
  {
    name: "no HTML is injected and angle brackets stay literal",
    run: async () => {
      const { formatReport } = await loadReport();
      const { sampleAuditResult } = await loadSample();
      const literalTitle = "Fix <landing> copy";
      const result: AuditResult = {
        ...sampleAuditResult,
        recommendations: [
          { ...sampleAuditResult.recommendations[0], title: literalTitle },
          ...sampleAuditResult.recommendations.slice(1),
        ],
      };
      const report = formatReport(result);
      assertIncludes(report.plainText, literalTitle, "plain text literal title");
      assertIncludes(report.markdown, literalTitle, "markdown literal title");

      for (const tag of ["<h1>", "<div>", "<script>", "<p>", "<strong>"]) {
        assert(!report.plainText.includes(tag), `plain text contains ${tag}`);
        assert(!report.markdown.includes(tag), `markdown contains ${tag}`);
      }
    },
  },
];

async function main(): Promise<void> {
  let passed = 0;
  let failed = 0;
  for (const test of tests) {
    try {
      await test.run();
      passed += 1;
      logResult(test.name, true, "ok");
    } catch (error: unknown) {
      failed += 1;
      logResult(test.name, false, error instanceof Error ? error.message : String(error));
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

await main();
