import http from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

type FetchSiteResult = {
  ok: boolean;
  code?: string;
  status?: number;
  url?: string;
  html?: string;
  contentType?: string;
  message?: string;
};

type FetchSiteOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  allowPrivateNetworkForTests?: boolean;
};

type FetchSiteFn = (input: string, opts?: FetchSiteOptions) => Promise<FetchSiteResult>;

async function loadFetchSite(): Promise<FetchSiteFn> {
  const modulePath = "../src/lib/audit/fetch-site.ts";
  const mod = (await import(modulePath)) as { fetchSite: FetchSiteFn };
  return mod.fetchSite;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

async function withServer(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
  fn: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Failed to bind test server");
  }
  try {
    await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const tests: TestCase[] = [
  {
    name: "rejects http (non-test mode)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("http://example.com");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "rejects ftp scheme",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("ftp://example.com/file.txt");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "rejects localhost",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://localhost/");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "rejects 127.0.0.1 literal",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://127.0.0.1/");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "rejects metadata/link-local IP",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://169.254.169.254/latest/meta-data/");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "rejects private 10.x IP",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://10.0.0.1/");
      assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
    },
  },
  {
    name: "dns failure for invalid domain",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://no-such-domain-xyz-12345.invalid/");
      assert(!r.ok && r.code === "dns_failure", JSON.stringify(r));
    },
  },
  {
    name: "local HTML happy path (test-only flag)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end("<html><head><title>Ok</title></head><body><h1>Hello</h1></body></html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(r.ok === true, JSON.stringify(r));
          if (r.ok) {
            assert(r.status === 200, `status ${r.status}`);
            assert((r.html ?? "").includes("<h1>Hello</h1>"), "missing html");
            assert((r.contentType ?? "").includes("text/html"), "content type");
          }
        },
      );
    },
  },
  {
    name: "rejects non-HTML content-type",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "application/json");
          res.end('{"ok":true}');
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(!r.ok && r.code === "non_html", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "rejects too-large body (streamed)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "text/html");
          res.end("a".repeat(2048));
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, {
            allowPrivateNetworkForTests: true,
            maxBytes: 512,
          });
          assert(!r.ok && r.code === "too_large", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "rejects too-large via content-length header",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "text/html");
          res.setHeader("content-length", "999999");
          res.end("small");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, {
            allowPrivateNetworkForTests: true,
            maxBytes: 512,
          });
          assert(!r.ok && r.code === "too_large", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "maps 403 to blocked",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 403;
          res.setHeader("content-type", "text/html");
          res.end("<html>Forbidden</html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(!r.ok && r.code === "blocked" && r.status === 403, JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "detects Cloudflare challenge (cf-mitigated header)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 403;
          res.setHeader("content-type", "text/html");
          res.setHeader("cf-mitigated", "challenge");
          res.end("<html>Just a moment...</html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(!r.ok && r.code === "blocked", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "detects Cloudflare challenge (200 + signature body)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "text/html");
          res.end("<html><body><script>window._cf_chl_opt={};</script></body></html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(!r.ok && r.code === "blocked", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "detects Cloudflare challenge (503 + signature body)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 503;
          res.setHeader("content-type", "text/html");
          res.end("<html><body><script>window._cf_chl_opt={};</script></body></html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, { allowPrivateNetworkForTests: true });
          assert(!r.ok && r.code === "blocked", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "blocks redirect to blocked private target",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (req, res) => {
          if (req.url === "/start") {
            res.statusCode = 302;
            res.setHeader("location", "http://169.254.169.254/latest/meta-data/");
            res.end();
            return;
          }
          res.statusCode = 200;
          res.setHeader("content-type", "text/html");
          res.end("<html>nope</html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(`${baseUrl}/start`, {
            allowPrivateNetworkForTests: true,
          });
          assert(!r.ok && r.code === "invalid_url", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "follows safe redirect (local, test-only)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (req, res) => {
          if (req.url === "/start") {
            res.statusCode = 302;
            res.setHeader("location", "/final");
            res.end("redirecting");
            return;
          }
          res.statusCode = 200;
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end("<html><body><h1>Final</h1></body></html>");
        },
        async (baseUrl) => {
          const r = await fetchSite(`${baseUrl}/start`, {
            allowPrivateNetworkForTests: true,
          });
          assert(r.ok === true, JSON.stringify(r));
          if (r.ok) {
            assert((r.url ?? "").endsWith("/final"), `url ${r.url}`);
            assert((r.html ?? "").includes("Final"), "missing body");
          }
        },
      );
    },
  },
  {
    name: "times out (local slow server)",
    run: async () => {
      const fetchSite = await loadFetchSite();
      await withServer(
        (_req, res) => {
          res.statusCode = 200;
          res.setHeader("content-type", "text/html");
          setTimeout(() => res.end("<html>late</html>"), 2000);
        },
        async (baseUrl) => {
          const r = await fetchSite(baseUrl, {
            allowPrivateNetworkForTests: true,
            timeoutMs: 200,
          });
          assert(!r.ok && r.code === "timeout", JSON.stringify(r));
        },
      );
    },
  },
  {
    name: "real public URL (example.com) returns HTML",
    run: async () => {
      const fetchSite = await loadFetchSite();
      const r = await fetchSite("https://example.com/");
      assert(r.ok === true, JSON.stringify(r));
      if (r.ok) {
        assert(r.status === 200, `status ${r.status}`);
        assert((r.html ?? "").toLowerCase().includes("example domain"), "missing content");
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
    } catch (e: unknown) {
      failed += 1;
      logResult(test.name, false, e instanceof Error ? e.message : String(e));
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

await main();
