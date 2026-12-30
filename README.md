# SitePulse AI

Audit a business's online presence and simulate monthly revenue growth. 100% free stack; stateless MVP with no database.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` (ignored by Git) with a free Gemini API key:
   ```env
   GEMINI_API_KEY=your-key-here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   Optional: omit `GEMINI_MODEL` to use `gemini-3.5-flash-lite`.
3. Run the test suite:
   ```bash
   npm test
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. Choose Website URL (Mode A) or Business details (Mode B), or click "Preview sample report" without an API call.

## Scripts

- `npm run lint` — ESLint
- `npm test` — fetch, parse, validation, simulator, report, and API route tests
- `npm run build` — production build

## Known issues

- `cheerio` (and its transitive HTML/CSS parser tree) has open advisories for DoS on hostile HTML/CSS selectors; no safe 1.x fix yet. Mitigated by fetch timeouts, response size caps, SSRF IP checks, and Zod validation.
