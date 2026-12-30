import { inflateSync } from "node:zlib";
import type { AuditResult } from "../src/lib/validation/audit-result";

type PdfModule = {
  formatPdf: (result: AuditResult) => Promise<Uint8Array>;
};

type SampleModule = {
  sampleAuditResult: AuditResult;
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

async function loadPdf(): Promise<PdfModule> {
  return (await import("../src/lib/audit/format-pdf.ts")) as PdfModule;
}

async function loadSample(): Promise<SampleModule> {
  return (await import("../src/lib/audit/sample-result.ts")) as SampleModule;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertIncludes(haystack: string, needle: string, label: string): void {
  assert(haystack.includes(needle), `${label}: missing ${JSON.stringify(needle)}`);
}

function extractText(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes);
  const chunks: string[] = [];
  const streamPattern = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  for (const match of raw.toString("latin1").matchAll(streamPattern)) {
    let content = Buffer.from(match[1], "latin1");
    if (content[0] === 0x78 && (content[1] === 0x01 || content[1] === 0x9c || content[1] === 0xda)) {
      content = inflateSync(content);
    }
    const text = content.toString("latin1");
    if (!text.includes("BT")) continue;
    for (const hex of text.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      const value = Buffer.from(hex[1], "hex").toString("latin1");
      chunks.push(value);
    }
    for (const literal of text.matchAll(/\((?:\\.|[^()\\])*\)\s*Tj/g)) {
      const value = literal[0]
        .slice(0, -2)
        .slice(1, -1)
        .replace(/\\([()\\])/g, "$1");
      chunks.push(value);
    }
  }
  return chunks.join("\n");
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const tests: TestCase[] = [
  {
    name: "PDF output starts with %PDF and is non-empty",
    run: async () => {
      const { formatPdf } = await loadPdf();
      const { sampleAuditResult } = await loadSample();
      const bytes = await formatPdf(sampleAuditResult);
      assert(bytes.length > 1000, `expected non-empty PDF, got ${bytes.length} bytes`);
      assert(
        Buffer.from(bytes.subarray(0, 4)).toString("ascii") === "%PDF",
        "missing %PDF header",
      );
    },
  },
  {
    name: "extracted PDF text contains overall score and recommendation titles",
    run: async () => {
      const { formatPdf } = await loadPdf();
      const { sampleAuditResult } = await loadSample();
      const text = extractText(await formatPdf(sampleAuditResult));
      assertIncludes(text, `Overall: ${sampleAuditResult.overall}/100`, "overall score");
      for (const recommendation of sampleAuditResult.recommendations) {
        assertIncludes(text, recommendation.title.replace(/[^\x20-\x7E]/g, ""), "recommendation");
      }
      assertIncludes(text, "INR 2,400", "INR customer value");
      assertIncludes(text, "INR 3,54,240", "INR current revenue");
      assertIncludes(text, "INR 4,46,342", "INR projected revenue");
      assertIncludes(text, "Total estimated lift: 26%", "total lift");
      assertIncludes(text, "USD is an estimate only; all amounts shown are INR.", "currency note");
      assert(!text.includes("₹"), "PDF must use INR instead of rupee symbol");
    },
  },
  {
    name: "extracted PDF text includes detected issues and simulator defaults",
    run: async () => {
      const { formatPdf } = await loadPdf();
      const { sampleAuditResult } = await loadSample();
      const text = extractText(await formatPdf(sampleAuditResult));
      for (const issue of sampleAuditResult.issues) {
        assertIncludes(text, `- [${issue.severity}] ${issue.title}`, "issue");
      }
      assertIncludes(text, "Monthly visitors: 8,200", "visitors");
      assertIncludes(text, "Conversion rate: 1.8%", "conversion rate");
    },
  },
  {
    name: "sanitizes rupee symbol, punctuation, and non-WinAnsi characters",
    run: async () => {
      const { formatPdf } = await loadPdf();
      const { sampleAuditResult } = await loadSample();
      const result: AuditResult = {
        ...sampleAuditResult,
        recommendations: [
          {
            ...sampleAuditResult.recommendations[0],
            title: "Cut ₹ cost - fix “hero” copy",
          },
          ...sampleAuditResult.recommendations.slice(1),
        ],
      };
      const text = extractText(await formatPdf(result));
      assertIncludes(text, 'Cut INR cost - fix "hero" copy', "sanitized title");
      assert(!text.includes("₹"), "rupee symbol must be replaced");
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
