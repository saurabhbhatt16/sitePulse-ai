import type { ParsedHtmlSignals } from "../src/lib/validation/parsed-signals";

type ParseHtmlFn = (html: string, finalUrl: string) => ParsedHtmlSignals;

type SchemaModule = {
  parsedHtmlSignalsSchema: {
    parse: (value: unknown) => unknown;
  };
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

async function loadParseHtml(): Promise<ParseHtmlFn> {
  const modulePath = "../src/lib/audit/parse-html.ts";
  const mod = (await import(modulePath)) as { parseHtml: ParseHtmlFn };
  return mod.parseHtml;
}

async function loadSchema(): Promise<SchemaModule> {
  const modulePath = "../src/lib/validation/parsed-signals.ts";
  return (await import(modulePath)) as SchemaModule;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  assert(actualJson === expectedJson, `${label}: got ${actualJson}, expected ${expectedJson}`);
}

async function expectValid(result: unknown): Promise<void> {
  const schema = await loadSchema();
  schema.parsedHtmlSignalsSchema.parse(result);
}

async function expectInvalid(result: unknown): Promise<void> {
  const schema = await loadSchema();
  let threw = false;
  try {
    schema.parsedHtmlSignalsSchema.parse(result);
  } catch {
    threw = true;
  }
  assert(threw, "expected schema validation to reject the input");
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const tests: TestCase[] = [
  {
    name: "extracts full signal set",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `<!doctype html><html lang="en"><head>
        <title>  Acme   Studio  </title>
        <META NAME="Description" content="  Dental care in Pune  ">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="canonical" href="https://acme.example/">
      </head><body>
        <h1>Book   <span>Dental</span></h1>
        <h1>Care</h1>
        <img src="a.png" alt="Team">
        <img src="b.png">
        <img src="c.png" alt="  ">
        <a href="/contact">Contact Us</a>
        <button>Learn More</button>
        <input type="submit" value="Get Started">
      </body></html>`;

      const result = parseHtml(html, "https://acme.example/services/page");
      await expectValid(result);

      assertEqual(result.title, "Acme Studio", "title");
      assertEqual(result.metaDescription, "Dental care in Pune", "meta description");
      assertEqual(result.hasViewport, true, "viewport");
      assertEqual(result.h1s, ["Book Dental", "Care"], "h1s");
      assertEqual(result.images, { total: 3, missingAlt: 1 }, "images");
      assertEqual(
        result.ctaCandidates.map((cta) => cta.text),
        ["Contact Us", "Learn More", "Get Started"],
        "cta texts",
      );
      assertEqual(result.ctaCandidates[0]?.href, "https://acme.example/contact", "cta href");
      assertEqual(result.ctaCandidates[1]?.kind, "button", "cta kind");
      assertEqual(result.hasCanonical, true, "canonical");
      assertEqual(result.hasLang, true, "lang");
    },
  },
  {
    name: "returns empty signals for sparse malformed HTML",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const result = parseHtml("<html><body><p>Hello</p>", "https://example.com/");
      await expectValid(result);

      assertEqual(result.title, "", "title");
      assertEqual(result.metaDescription, "", "meta description");
      assertEqual(result.hasViewport, false, "viewport");
      assertEqual(result.h1s, [], "h1s");
      assertEqual(result.images, { total: 0, missingAlt: 0 }, "images");
      assertEqual(result.ctaCandidates, [], "ctas");
      assertEqual(result.hasCanonical, false, "canonical");
      assertEqual(result.hasLang, false, "lang");
    },
  },
  {
    name: 'does not count alt="" as missing',
    run: async () => {
      const parseHtml = await loadParseHtml();
      const result = parseHtml(
        '<img alt=""><img><img alt="   "><img alt="Photo">',
        "https://example.com/",
      );
      await expectValid(result);
      assertEqual(result.images, { total: 4, missingAlt: 1 }, "images");
    },
  },
  {
    name: "skips script, style, and template text in h1s and CTAs",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `<h1><script>SCRIPT</script>Hello<style>STYLE</style><template>TEMPLATE</template></h1>
        <button><script>BADCTA</script>Book Now</button>
        <a href="/x"><template>BADLINK</template>Contact</a>`;
      const result = parseHtml(html, "https://example.com/");
      await expectValid(result);

      assertEqual(result.h1s, ["Hello"], "h1s");
      assertEqual(
        result.ctaCandidates.map((cta) => cta.text),
        ["Book Now", "Contact"],
        "cta texts",
      );
    },
  },
  {
    name: "keeps CTA hrefs only for http and https",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `<a href="/ok">Contact</a>
        <a href="https://safe.example/x">Buy</a>
        <a href="javascript:alert(1)">Get Started</a>
        <a href="data:text/html,x">Download</a>
        <a href="mailto:a@b.com">Contact</a>
        <a href="tel:+123">Call</a>
        <a href="#hash">Learn More</a>`;
      const result = parseHtml(html, "https://example.com/base");
      await expectValid(result);

      const byText = (text: string) => result.ctaCandidates.find((cta) => cta.text === text);

      assertEqual(byText("Contact")?.href, "https://example.com/ok", "safe href");
      assertEqual(byText("Buy")?.href, "https://safe.example/x", "absolute href");
      assertEqual(byText("Get Started")?.href, undefined, "javascript href");
      assertEqual(byText("Download")?.href, undefined, "data href");
      assertEqual(byText("Call")?.href, undefined, "tel href");
      assertEqual(byText("Learn More")?.href, "https://example.com/base#hash", "fragment href");
      assert(
        result.ctaCandidates.filter((cta) => cta.text === "Contact").length === 2,
        "mailto CTA retained without href",
      );
    },
  },
  {
    name: "deduplicates CTAs before capping",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `${'<a href="/contact">Contact Us</a>'.repeat(3)}${'<a href="/other">Contact Us</a>'.repeat(2)}${"<button>Contact Us</button>".repeat(2)}`;
      const result = parseHtml(html, "https://example.com/");
      await expectValid(result);

      assertEqual(result.ctaCandidates.length, 3, "deduped count");
      assertEqual(
        result.ctaCandidates.map((cta) => cta.href ?? null),
        ["https://example.com/contact", "https://example.com/other", null],
        "deduped hrefs",
      );
    },
  },
  {
    name: "caps CTA candidates at 8",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const links = Array.from(
        { length: 12 },
        (_, index) => `<a href="/cta-${index}">Start ${index}</a>`,
      ).join("");
      const result = parseHtml(links, "https://example.com/");
      await expectValid(result);

      assertEqual(result.ctaCandidates.length, 8, "capped count");
      assertEqual(result.ctaCandidates[0]?.text, "Start 0", "first cta");
      assertEqual(result.ctaCandidates[7]?.text, "Start 7", "last cta");
    },
  },
  {
    name: "uses input value as CTA text",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `<input type="submit" value="Get Started">
        <input type="button" value="Book Now">
        <input type="submit">
        <button>Contact</button>`;
      const result = parseHtml(html, "https://example.com/");
      await expectValid(result);

      assertEqual(
        result.ctaCandidates.map((cta) => cta.text),
        ["Get Started", "Book Now", "Contact"],
        "cta texts",
      );
    },
  },
  {
    name: "truncates by code point with an ellipsis",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const manyEmoji = "😀".repeat(130);
      const html = `<title>${manyEmoji} End</title>
        <meta name="description" content="${"😀".repeat(250)} End">
        <h1>${manyEmoji} End</h1>
        <a href="/x">Get Started ${"😀".repeat(100)}</a>`;
      const result = parseHtml(html, "https://example.com/");
      await expectValid(result);

      const titleChars = Array.from(result.title);
      assert(titleChars.length === 120, `title chars ${titleChars.length}`);
      assert(titleChars[119] === "…", "title ellipsis");
      assert(result.title.startsWith("😀".repeat(119)), "title surrogate pairs");
      assert(!result.title.includes("\uFFFD"), "title replacement char");
      assert(Array.from(result.metaDescription).length === 240, "meta chars");
      assert(Array.from(result.h1s[0] ?? "").length === 120, "h1 chars");

      const ctaText = result.ctaCandidates[0]?.text ?? "";
      assert(Array.from(ctaText).length === 80, `cta chars ${Array.from(ctaText).length}`);
      assert(ctaText.endsWith("…"), "cta ellipsis");
    },
  },
  {
    name: "extracts metadata, structured data, forms, headings, and link signals",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `<!doctype html><html><head>
        <meta property="og:title" content="Acme">
        <meta name="twitter:card" content="summary">
        <link rel="sitemap" href="/sitemap.xml">
        <link rel="canonical" href="https://acme.example/">
        <script type="application/ld+json">{"@type":"LocalBusiness"}</script>
        <script type="application/ld+json">   </script>
      </head><body>
        <h2>Services</h2><h2>Pricing</h2><h2>About</h2>
        <form action="/contact"><input name="email"></form>
        <a href="/about">About</a>
        <a href="https://acme.example/contact">Contact</a>
        <a href="https://partner.example/">Partner</a>
        <a href="mailto:hi@acme.example">Email</a>
        <a href="javascript:void(0)">Unsafe</a>
      </body></html>`;

      const result = parseHtml(html, "https://acme.example/home");
      await expectValid(result);

      assertEqual(result.h2Count, 3, "h2 count");
      assertEqual(result.hasOgTags, true, "og tags");
      assertEqual(result.hasTwitterCard, true, "twitter card");
      assertEqual(result.hasJsonLd, true, "json ld");
      assertEqual(result.hasContactForm, true, "contact form");
      assertEqual(result.hasSitemapLink, true, "sitemap link");
      assertEqual(result.links, { internal: 2, external: 1 }, "link counts");
    },
  },
  {
    name: "caps h2 and link counts and ignores empty JSON-LD or form-less fields",
    run: async () => {
      const parseHtml = await loadParseHtml();
      const html = `${"<h2>Section</h2>".repeat(210)}${'<a href="/x">X</a>'.repeat(510)}${'<a href="https://other.example/">Y</a>'.repeat(510)}<script type="application/ld+json">  </script><form></form>`;
      const result = parseHtml(html, "https://acme.example/");
      await expectValid(result);

      assertEqual(result.h2Count, 200, "capped h2 count");
      assertEqual(result.links, { internal: 500, external: 500 }, "capped link counts");
      assertEqual(result.hasJsonLd, false, "empty json ld");
      assertEqual(result.hasContactForm, false, "empty form");
    },
  },
  {
    name: "rejects missingAlt greater than total images",
    run: async () => {
      const sample = {
        title: "",
        metaDescription: "",
        hasViewport: false,
        h1s: [],
        images: { total: 2, missingAlt: 3 },
        ctaCandidates: [],
        h2Count: 0,
        hasOgTags: false,
        hasTwitterCard: false,
        hasJsonLd: false,
        hasContactForm: false,
        hasSitemapLink: false,
        links: { internal: 0, external: 0 },
        hasCanonical: false,
        hasLang: false,
      };
      await expectInvalid(sample);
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
