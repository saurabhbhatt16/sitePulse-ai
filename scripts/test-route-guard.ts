import type { AuditResult } from "../src/lib/validation/audit-result";
import type { RouteGuard } from "../src/lib/audit/route-guard";

type GuardModule = {
  CACHE_MAX_ENTRIES: number;
  CACHE_TTL_MS: number;
  RATE_LIMIT_MAX: number;
  RATE_LIMIT_WINDOW_MS: number;
  createRouteGuard: (options?: {
    maxRequests?: number;
    windowMs?: number;
    cacheTtlMs?: number;
    cacheMaxEntries?: number;
    now?: () => number;
  }) => RouteGuard;
  getClientId: (request: Request) => string;
};

type ConfigModule = {
  default: {
    headers: () => Promise<
      Array<{ source: string; headers: Array<{ key: string; value: string }> }>
    >;
  };
};

type SampleModule = {
  sampleAuditResult: AuditResult;
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

async function loadGuard(): Promise<GuardModule> {
  return (await import("../src/lib/audit/route-guard.ts")) as GuardModule;
}

async function loadConfig(): Promise<ConfigModule> {
  return (await import("../next.config.ts")) as ConfigModule;
}

async function loadSample(): Promise<SampleModule> {
  return (await import("../src/lib/audit/sample-result.ts")) as SampleModule;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const tests: TestCase[] = [
  {
    name: "rate limit enforces a per-IP fixed window",
    run: async () => {
      const { createRouteGuard, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } = await loadGuard();
      let clock = 1000;
      const guard = createRouteGuard({ now: () => clock });

      assert(RATE_LIMIT_MAX === 5, "unexpected default rate limit");
      assert(RATE_LIMIT_WINDOW_MS === 60_000, "unexpected default window");

      for (let i = 0; i < RATE_LIMIT_MAX; i += 1) {
        assert(guard.allow("1.1.1.1"), `request ${i + 1} should be allowed`);
      }
      assert(!guard.allow("1.1.1.1"), "request over limit should be denied");
      assert(guard.allow("2.2.2.2"), "other IP should not be affected");

      clock += RATE_LIMIT_WINDOW_MS;
      assert(guard.allow("1.1.1.1"), "window reset should allow again");
    },
  },
  {
    name: "cache returns identical results until TTL expires",
    run: async () => {
      const { createRouteGuard, CACHE_TTL_MS } = await loadGuard();
      const { sampleAuditResult } = await loadSample();
      let clock = 5000;
      const guard = createRouteGuard({ now: () => clock });
      const input = {
        mode: "manual",
        businessName: "Acme Studio",
        niche: "Clinic",
        city: "Pune",
        currentMonthlyCustomers: 120,
      };

      assert(guard.getCached(input) === undefined, "unexpected cache hit");
      guard.setCached(input, sampleAuditResult);
      assert(guard.getCached(input) === sampleAuditResult, "cache miss before expiry");
      assert(
        guard.getCached({ ...input }) === sampleAuditResult,
        "equivalent input should hit cache",
      );
      assert(
        guard.getCached({ ...input, city: "Mumbai" }) === undefined,
        "different input should miss cache",
      );

      clock += CACHE_TTL_MS;
      assert(guard.getCached(input) === undefined, "expired entry should miss");
    },
  },
  {
    name: "cache evicts the least recently used entry at capacity",
    run: async () => {
      const { createRouteGuard } = await loadGuard();
      const { sampleAuditResult } = await loadSample();
      const guard = createRouteGuard({ cacheMaxEntries: 2 });

      guard.setCached({ mode: "url", websiteUrl: "https://a.example" }, sampleAuditResult);
      guard.setCached({ mode: "url", websiteUrl: "https://b.example" }, sampleAuditResult);
      assert(
        guard.getCached({ mode: "url", websiteUrl: "https://a.example" }) !== undefined,
        "first entry should be present",
      );
      guard.setCached({ mode: "url", websiteUrl: "https://c.example" }, sampleAuditResult);

      assert(
        guard.getCached({ mode: "url", websiteUrl: "https://a.example" }) !== undefined,
        "recently used entry should survive",
      );
      assert(
        guard.getCached({ mode: "url", websiteUrl: "https://b.example" }) === undefined,
        "oldest entry should be evicted",
      );
      assert(
        guard.getCached({ mode: "url", websiteUrl: "https://c.example" }) !== undefined,
        "newest entry should be present",
      );
    },
  },
  {
    name: "client id uses the first forwarded address",
    run: async () => {
      const { getClientId } = await loadGuard();
      const forwarded = new Request("http://localhost/api/audit", {
        headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
      });
      const realIp = new Request("http://localhost/api/audit", {
        headers: { "x-real-ip": "198.51.100.4" },
      });
      assert(getClientId(forwarded) === "203.0.113.9", "first forwarded IP expected");
      assert(getClientId(realIp) === "198.51.100.4", "x-real-ip expected");
      assert(
        getClientId(new Request("http://localhost/api/audit")) === "local",
        "fallback client id expected",
      );
    },
  },
  {
    name: "response headers include a restrictive Content-Security-Policy",
    run: async () => {
      const config = await loadConfig();
      const rules = await config.default.headers();
      const headers = rules.flatMap((rule) => rule.headers);
      const csp = headers.find((header) => header.key === "Content-Security-Policy")?.value ?? "";

      for (const directive of [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
      ]) {
        assert(csp.includes(directive), `missing CSP directive: ${directive}`);
      }
      assert(
        headers.some((header) => header.key === "X-Frame-Options" && header.value === "DENY"),
        "missing X-Frame-Options",
      );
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
