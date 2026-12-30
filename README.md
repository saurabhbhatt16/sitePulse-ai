# SitePulse AI

**Interactive AI website audit and revenue growth simulator.**

SitePulse AI audits a business's public online presence, turns technical and conversion signals into clear scores, and models the monthly revenue impact of fixing the highest-priority issues. It is a free, stateless full-stack Next.js application with no database, no account requirement, and no paid third-party services.

---

## Table of contents

- [What it does](#what-it-does)
- [Key features](#key-features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [API reference](#api-reference)
- [Security and privacy](#security-and-privacy)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Testing](#testing)
- [Configuration](#configuration)
- [Limitations and known issues](#limitations-and-known-issues)

---

## What it does

A small business owner enters either a public website URL or a few manual business details. SitePulse AI returns a structured audit report with:

1. **Four 0–100 scores** — Overall, SEO, Mobile, and Conversion.
2. **Detected technical issues** — severity-ranked findings grounded in the supplied signals.
3. **Three prioritized fixes** — each with a conservative estimated relative conversion lift (%).
4. **Simulator defaults** — monthly visitors, conversion rate, and average customer value (INR).
5. **Interactive ROI simulator** — sliders and fix checkboxes that compare current vs. projected monthly revenue in a live chart.
6. **Exportable reports** — Markdown, CSV, PDF, and one-click Copy.

Everything runs on free tiers: the Gemini API (`gemini-3.5-flash-lite`) is the only external service, and its key is supplied by the developer via `.env.local`. A built-in fictional sample report lets visitors explore the full dashboard, simulator, and downloads without an API call.

---

## Key features

### Dual-mode input (`/audit`)

| Mode | Inputs | Signal source |
| --- | --- | --- |
| **Mode A — Website URL** | Public `https://` URL | Safe server-side fetch + Cheerio HTML parsing |
| **Mode B — Manual / No website** | Business name, niche, city, current monthly customers | Structured business context sent to Gemini |

Both modes produce the exact same validated report and simulator. Client-side Zod validation provides field-level errors and focus management; the server re-validates every request authoritatively. Deep links `/audit#manual` and `/audit#sample` preselect the mode or open the sample report.

### Signals collected in URL mode

- Title and meta description (normalized, code-point truncated)
- Viewport tag (mobile readiness)
- H1 texts and H2 count (heading hierarchy)
- Image total and missing `alt` attributes (accessibility / image SEO)
- CTA candidates from links, buttons, role-buttons, and submit inputs (action-word heuristic, deduplicated, safe `href` resolution)
- Open Graph and Twitter Card tags
- JSON-LD structured data presence
- Contact/interactive form presence
- Internal vs. external link counts
- Canonical link and `html[lang]` flags

The raw HTML is never forwarded to Gemini — only a bounded, normalized JSON signal object (max 8,000 characters) treated explicitly as untrusted data.

### AI analysis and validation

`@google/genai` calls `gemini-3.5-flash-lite` with a strict response schema, deterministic temperature (`0`), a system instruction that treats signals as untrusted data, and a deadline/abort budget. Responses are parsed as JSON and validated with a strict Zod schema (`auditResultSchema`): 0–100 integer scores, at most 12 issues, exactly 3 unique recommendations with lifts capped at 0–100%, and bounded simulator defaults. Invalid model output is rejected, never shown to the user.

### Interactive ROI simulator

- Sliders for monthly visitors, conversion rate (%), and average customer value
- Toggle each recommendation on/off to model its individual or combined lift
- INR (₹) / USD ($) display toggle using a clearly labeled indicative rate
- Live Recharts bar chart comparing current vs. projected monthly revenue, with accessible screen-reader summary
- State resets automatically when a new audit result arrives

### Reports and exports

- Scorecard with circular score gauges, detected issues, prioritized fixes, and simulator defaults
- Markdown (`.md`), CSV (`.csv` with RFC 4180 escaping and spreadsheet formula-injection protection), and generated PDF (`.pdf` via `pdf-lib`)
- One-click **Copy report** to clipboard
- Toast notifications for success and error states
- Reports include total lift and both current and projected monthly revenue

### UI, accessibility, and performance

- Responsive modern SaaS layout with sticky header, footer, and back-to-top control
- Loading skeletons during audits and error fallbacks with actionable messages
- Light/dark theme toggle persisted to `localStorage`, with a pre-hydration inline script to avoid flash of wrong theme
- Tokenized CSS variables for consistent colors and dark-mode chart styling
- Framer Motion scroll reveals with `reducedMotion="user"` and CSS reduced-motion support
- Accessible labels, `aria-invalid`/`aria-describedby` on form fields, `aria-pressed` toggles, `role="alert"` errors, focus-visible outlines, and SR-only chart summaries
- Next.js App Router with static prerendering for marketing/audit pages and automatic route-level code splitting

### Quota protection and reliability

- **In-memory per-IP rate limiting** (5 requests / 60s, `429` + `Retry-After`)
- **In-memory short-lived result cache** (10-minute TTL, SHA-256 input key, LRU eviction, 200 entries, `x-sitepulse-cache: HIT`) — no Redis or external cache service required
- One retry with 2s backoff for transient Gemini `503` and network errors, bounded by a 60s Gemini deadline and 90s route `maxDuration`
- Client and server request timeouts, 10 KB request body cap, and abort handling

---

## How it works

```text
Browser (/ or /audit)
   │
   │  POST /api/audit  { mode: "url" | "manual", ... }
   ▼
Rate limit (per IP) ──► 429 + Retry-After
   │
   ▼
Body size cap (10 KB) ──► JSON parse ──► Zod auditInputSchema
   │
   ▼
Result cache lookup (SHA-256 of validated input) ──► 200 + x-sitepulse-cache: HIT
   │ miss
   ▼
Mode A: fetchSite()  ──►  parseHtml()  ──►  parsedHtmlSignalsSchema
Mode B: business fields
   │
   ▼
generateAuditResult() ──► Gemini gemini-3.5-flash-lite (strict JSON schema)
   │                       + untrusted-data system instruction
   │                       + deadline / retry
   ▼
auditResultSchema (strict Zod validation)
   │
   ▼
Store in cache ──► 200 JSON { overall, seo, mobile, conversion, issues,
                              recommendations, simulatorDefaults }
   │
   ▼
Client renders Scorecard · ReportActions (.md / .csv / .pdf / Copy) · RoiSimulator
```

Step-by-step:

1. **Input & client validation** — `AuditForm.tsx` validates drafts with `auditInputSchema`, highlights invalid fields, and aborts stale in-flight requests.
2. **Transport & authorization** — `route.ts` applies a per-IP fixed-window rate limit, enforces a 10 KB streaming body cap, and checks the in-memory result cache.
3. **Safe URL acquisition** (Mode A) — `fetch-site.ts` validates scheme/host, resolves DNS, rejects private/reserved IP ranges, and makes a **pinned-IP** `http`/`https` request via a custom `lookup` callback (closing DNS-rebinding/TOCTOU gaps). Redirects are revalidated per hop (max 3), with an 8s timeout, 1.5 MB body cap, HTML content-type check, and Cloudflare challenge detection.
4. **Signal extraction** (Mode A) — `parse-html.ts` uses Cheerio to produce a bounded `ParsedHtmlSignals` object validated by `parsedHtmlSignalsSchema`.
5. **AI reasoning** — `prompt.ts` serializes signals as untrusted JSON data; `gemini.ts` requests schema-constrained JSON with structured error mapping (`missing_key`, `rate_limited`, `unavailable`, `model_not_found`, `timeout`, `network_error`, `invalid_output`).
6. **Strict contract** — `auditResultSchema` rejects malformed, out-of-range, or duplicate results before any response is returned.
7. **Presentation & simulation** — `Scorecard`, `ReportActions`, and `RoiSimulator` render the result; `calculate.ts` computes current and projected revenue with finite/non-negative clamping and conversion-rate caps.
8. **Export** — `format-report.ts` builds plain text, Markdown, and CSV; `format-pdf.ts` generates a paginated WinAnsi-safe PDF.

---

## Tech stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict) | UI, routing, API route handlers, static prerendering |
| Styling | Tailwind CSS 4, CSS custom properties | Design tokens, responsive SaaS UI, light/dark themes |
| Icons | Lucide React | Consistent iconography |
| Motion | Framer Motion | Reduced-motion-aware scroll reveals |
| HTML parsing | Cheerio | Safe extraction of page signals |
| AI | `@google/genai` (`gemini-3.5-flash-lite`) | Structured scoring and recommendations |
| Validation | Zod 4 | Input, parsed-signal, and AI-output contracts |
| Charts | Recharts | Current vs. projected revenue chart |
| PDF export | `pdf-lib` | Client-side PDF generation |
| Security headers | `next.config.ts` | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` |
| Testing | Node native test scripts (`node --experimental-strip-types`) | Unit and integration coverage without extra test deps |

All dependencies are free/open-source; the only paid-tier-capable service (Gemini) is used within its free tier. No database, cache server, auth provider, or paid scraping/voice/image API is used.

---

## Project structure

```text
src/
  app/
    layout.tsx                  Root layout, fonts, theme script, providers
    globals.css                 Tailwind import, light/dark design tokens
    page.tsx                    Landing page
    audit/page.tsx              Audit workspace + sample report preview
    api/audit/route.ts          POST handler, size cap, rate limit, cache, error mapping
    icon.svg                    App icon
  components/
    audit/                      AuditForm, Field, ModeToggle, Scorecard,
                                IssuesList, Recommendations, ReportActions
    simulator/                  RoiSimulator, RevenueChart, CurrencyToggle
    landing/                    SiteHeader, Hero, FeatureSection, SiteFooter,
                                SampleReportDownloads, BackToTop, PulseMark
    motion/                     MotionProvider, Reveal, MotionLink
    ui/                         Card, ScoreGauge, Skeleton, ErrorFallback,
                                ThemeToggle, Toast
  lib/
    audit/
      fetch-site.ts             SSRF-safe pinned-IP fetcher
      parse-html.ts             Cheerio signal extraction
      prompt.ts                 Untrusted-data prompt builder
      gemini.ts                 Gemini client, schema, deadline, retries
      route-guard.ts            In-memory rate limiter + LRU result cache
      format-report.ts          Plain text, Markdown, CSV generation
      format-pdf.ts             PDF generation
      sample-result.ts          Fictional demo audit result
    simulator/
      calculate.ts              Revenue math
      format.ts                 INR/USD formatting
    validation/
      audit-input.ts            Request schemas and field errors
      audit-result.ts           Strict AI-result contract
      parsed-signals.ts         Parser-output contract
    constants.ts                INR/USD indicative rate and note
scripts/                        Eight executable test suites
next.config.ts                  Security headers and build config
.env.example                    Environment variable template
```

---

## API reference

### `POST /api/audit`

**URL mode**

```json
{ "mode": "url", "websiteUrl": "https://example.com" }
```

**Manual mode**

```json
{
  "mode": "manual",
  "businessName": "Acme Studio",
  "niche": "Local dental clinic",
  "city": "Pune",
  "currentMonthlyCustomers": 120
}
```

**200 response**

```json
{
  "overall": 62,
  "seo": 58,
  "mobile": 71,
  "conversion": 54,
  "issues": [{ "title": "...", "severity": "medium", "detail": "..." }],
  "recommendations": [
    { "title": "...", "detail": "...", "estimatedLiftPct": 8.5 }
  ],
  "simulatorDefaults": {
    "monthlyVisitors": 8200,
    "conversionRatePct": 1.8,
    "averageCustomerValue": 2400
  }
}
```

Cache hits include header `x-sitepulse-cache: HIT`.

**Error responses** (all `{ "error": string }`):

| Status | Meaning |
| --- | --- |
| `400` | Malformed JSON or invalid input fields |
| `413` | Request body or target page exceeds size limits |
| `422` | Domain not found, blocked, non-HTML page, or unparseable signals |
| `429` | Per-IP rate limit (`Retry-After: 60`) or Gemini free-tier quota reached |
| `500` | Gemini API key missing or configured model not found |
| `502` | Target site unreachable or AI response unusable |
| `503` | Gemini service busy after retry |
| `504` | Site or AI service timed out |

`GET`, `PUT`, `PATCH`, and `DELETE` return `405`. Error messages are user-facing and never include SDK errors or the API key.

---

## Security and privacy

- **SSRF defense** — HTTPS-only URLs (test-only HTTP flag), credential rejection, blocked hostnames/IP literals, DNS resolution of all records with private/reserved IPv4 and IPv6 checks, and **pinned-IP socket connections** via a custom `lookup` to prevent DNS rebinding. Every redirect hop is revalidated (max 3).
- **Bounded work** — 10 KB request body cap, 8s fetch timeout, 1.5 MB page cap, 8,000-character signal cap, 60s Gemini deadline, and 90s route `maxDuration`.
- **Prompt-injection posture** — scraped/manual inputs are framed as untrusted data; raw HTML is never sent; output is schema-constrained and Zod-validated.
- **HTTP hardening** — Content-Security-Policy, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: DENY`.
- **Secret hygiene** — `GEMINI_API_KEY` is read only from `.env.local` (git-ignored); no secrets are hardcoded or echoed in responses.
- **Stateless by design** — no database, accounts, cookies, or personal data persistence. Rate-limit buckets and result caches live only in process memory.
- **CSV safety** — spreadsheet formula prefixes (`=`, `+`, `-`, `@`) are neutralized and quoting follows RFC 4180.

---

## Getting started

**Requirements:** Node.js with `--experimental-strip-types` support (Node 22+) and npm.

```bash
npm install
```

Create `.env.local` (git-ignored) from `.env.example`:

```env
GEMINI_API_KEY=your-free-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

`GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.

```bash
npm run dev
```

Open `http://localhost:3000`. Choose **Website URL** or **Business details**, or click **Preview sample report** to inspect the scorecard, exports, and simulator without calling Gemini.

For production:

```bash
npm run build
npm run start
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build with TypeScript checking |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint .`) |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Run all eight test suites |

---

## Testing

`npm test` executes eight standalone Node test scripts with no extra test framework:

| Suite | Coverage |
| --- | --- |
| `test-fetch-site.ts` | URL/IP validation, DNS/private-IP blocking, redirects, size/timeout/blocked handling, live `example.com` fetch |
| `test-parse-html.ts` | Signal extraction, truncation, CTA dedup/caps, metadata/JSON-LD/forms/links, schema bounds |
| `test-audit-result.ts` | Strict AI-result contract, score ranges, unique titles, lift cap, unknown keys |
| `test-simulator.ts` | Revenue calculation, lift summation, rate/revenue clamping, INR/USD formatting |
| `test-format-report.ts` | Plain text, Markdown, CSV content, INR formatting, escaping, literal angle brackets |
| `test-format-pdf.ts` | PDF header, extracted text content, WinAnsi sanitization |
| `test-route-guard.ts` | Rate-limit window, TTL/LRU cache, client ID extraction, CSP directives |
| `test-audit-route.ts` | Full API route behavior, error-code mapping, retries, prompt injection, rate limit, cache, no secret leakage |

---

## Configuration

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for live audits) | — | Free Gemini API key; ignored by Git |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Override the Gemini model ID |

Key in-code tuning constants: `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`, `CACHE_TTL_MS` / `CACHE_MAX_ENTRIES` (`src/lib/audit/route-guard.ts`), `GEMINI_BUDGET_MS` (`src/lib/audit/gemini.ts`), `MAX_FETCH_MS` / `MAX_BODY_BYTES` (`src/app/api/audit/route.ts`), and `ESTIMATED_INR_PER_USD` (`src/lib/constants.ts`).

---

## Limitations and known issues

- **Single-page, best-effort audit** — URL mode inspects the fetched landing page only (not a full site crawl); some sites block automated requests, in which case Manual mode is suggested.
- **In-memory guard state** — rate limiting and result caching are per server process; they are not shared across multiple instances or serverless cold starts. A distributed cache (e.g., Redis) would be needed for multi-instance deployments.
- **Indicative currency conversion** — USD is a static estimate at ₹85/$ (`ESTIMATED_INR_PER_USD`), not a live forex rate. Revenue lifts are illustrative estimates, not guarantees.
- **Cheerio advisory** — `cheerio` (and its transitive HTML/CSS parser tree) has open DoS advisories for hostile HTML/CSS selectors with no safe 1.x fix yet. Mitigated by fetch timeouts, response size caps, pinned-IP SSRF checks, and Zod validation.
- **Free-tier quotas** — heavy usage can hit Gemini's free-tier rate limit; the API returns `429` with a clear message.
