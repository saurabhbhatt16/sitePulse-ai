# SitePulse AI: Interactive AI Website Audit & Growth Simulator

## Overview
A 100% free full-stack web app that audits a business's online presence and simulates revenue growth.
- Mode A (Website URL): backend fetches the public URL safely (timeout, blocked-site handling), parses title, meta description, H1s, image alt attributes, viewport tag, and CTA buttons/links with Cheerio.
- Mode B (Manual/No website): business name, niche, city, current monthly customers.
- /api/audit sends the signals to Gemini and returns a strict Zod-validated JSON result: overall, SEO, mobile, and conversion scores (0-100), 3 prioritized recommendations with estimated conversion lift %, and default simulator metrics.
- Interactive ROI simulator: sliders for monthly visitors/leads, current conversion rate (%), and average customer value. INR (₹) / USD ($) toggle. Live Recharts chart comparing Current vs. Projected monthly revenue after applying the recommended fixes.
- Scorecard dashboard: score gauges, detected technical issues, the 3 AI fixes, and one-click Copy/Download report.

## Tech stack
- Next.js (App Router) + TypeScript
- Tailwind CSS + Lucide React
- Cheerio (HTML parsing)
- @google/genai with gemini-3.5-flash-lite, structured JSON output
- Zod (validation)
- Recharts (charts)

## Rules
- 100% free dependencies and free API tiers only. No paid scraping, voice, or image APIs.
- Stateless MVP: no database. Keep state on the client and in API routes.
- Never hardcode the Gemini API key. Read it from GEMINI_API_KEY in .env.local, and make sure .env.local is in .gitignore.
- Responsive modern SaaS UI with loading skeletons and error fallbacks.
- Build one module at a time. Do not start a module unless I ask. Do not modify finished modules unless I ask.
- Ask before installing packages beyond the stack above.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
