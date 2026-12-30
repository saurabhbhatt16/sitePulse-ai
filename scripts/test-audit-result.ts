import type { AuditResult } from "../src/lib/validation/audit-result";

type SafeParseResult = {
  success: boolean;
  error?: {
    issues: Array<{ path: unknown[] }>;
  };
};

type SchemaModule = {
  auditResultSchema: {
    safeParse: (value: unknown) => SafeParseResult;
  };
};

type SampleModule = {
  sampleAuditResult: AuditResult;
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

async function loadSchema(): Promise<SchemaModule> {
  const modulePath = "../src/lib/validation/audit-result.ts";
  return (await import(modulePath)) as SchemaModule;
}

async function loadSample(): Promise<SampleModule> {
  const modulePath = "../src/lib/audit/sample-result.ts";
  return (await import(modulePath)) as SampleModule;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function pathsOf(result: SafeParseResult): string[] {
  if (result.success || !result.error) return [];
  return result.error.issues.map((issue) => issue.path.map(String).join("."));
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const tests: TestCase[] = [
  {
    name: "sample result passes schema validation",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();
      const result = schema.auditResultSchema.safeParse(sample.sampleAuditResult);
      assert(result.success, `sample failed: ${JSON.stringify(pathsOf(result))}`);
    },
  },
  {
    name: "rejects score 150 and two recommendations",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();
      const invalid = {
        ...sample.sampleAuditResult,
        overall: 150,
        recommendations: sample.sampleAuditResult.recommendations.slice(0, 2),
      };
      const result = schema.auditResultSchema.safeParse(invalid);
      const paths = pathsOf(result);

      assert(!result.success, "invalid result unexpectedly passed");
      assert(paths.includes("overall"), `missing overall path: ${JSON.stringify(paths)}`);
      assert(
        paths.includes("recommendations"),
        `missing recommendations path: ${JSON.stringify(paths)}`,
      );
    },
  },
  {
    name: "rejects duplicate recommendation titles",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();
      const recommendations = sample.sampleAuditResult.recommendations;
      const invalid = {
        ...sample.sampleAuditResult,
        recommendations: [
          recommendations[0],
          { ...recommendations[1], title: recommendations[0].title },
          recommendations[2],
        ],
      };
      const result = schema.auditResultSchema.safeParse(invalid);
      const paths = pathsOf(result);

      assert(!result.success, "duplicate titles unexpectedly passed");
      assert(
        paths.includes("recommendations"),
        `missing recommendations path: ${JSON.stringify(paths)}`,
      );
    },
  },
  {
    name: "rejects unknown top-level and nested keys",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();

      const topLevel = schema.auditResultSchema.safeParse({
        ...sample.sampleAuditResult,
        unexpected: true,
      });
      const nested = schema.auditResultSchema.safeParse({
        ...sample.sampleAuditResult,
        simulatorDefaults: {
          ...sample.sampleAuditResult.simulatorDefaults,
          unexpected: true,
        },
      });

      assert(!topLevel.success, "top-level unknown key unexpectedly passed");
      assert(!nested.success, "nested unknown key unexpectedly passed");
    },
  },
  {
    name: "rejects estimatedLiftPct above 100",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();
      const invalid = {
        ...sample.sampleAuditResult,
        recommendations: sample.sampleAuditResult.recommendations.map((item, index) =>
          index === 0 ? { ...item, estimatedLiftPct: 150 } : item,
        ),
      };
      const result = schema.auditResultSchema.safeParse(invalid);
      const paths = pathsOf(result);

      assert(!result.success, "lift above 100 unexpectedly passed");
      assert(
        paths.includes("recommendations.0.estimatedLiftPct"),
        `missing lift path: ${JSON.stringify(paths)}`,
      );
    },
  },
  {
    name: "rejects more than 12 issues",
    run: async () => {
      const schema = await loadSchema();
      const sample = await loadSample();
      const invalid = {
        ...sample.sampleAuditResult,
        issues: Array.from({ length: 13 }, () => sample.sampleAuditResult.issues[0]),
      };
      const result = schema.auditResultSchema.safeParse(invalid);
      const paths = pathsOf(result);

      assert(!result.success, "13 issues unexpectedly passed");
      assert(paths.includes("issues"), `missing issues path: ${JSON.stringify(paths)}`);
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
    } catch (e: unknown) {
      failed += 1;
      logResult(test.name, false, e instanceof Error ? e.message : String(e));
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

await main();
