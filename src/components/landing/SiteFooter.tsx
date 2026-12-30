import Link from "next/link";
import { PulseMark } from "@/components/landing/PulseMark";

const productLinks = [
  { href: "/audit", label: "Run audit" },
  { href: "#report", label: "Report" },
  { href: "#simulator", label: "Simulator" },
  { href: "#manual", label: "Manual mode" },
] as const;

const resourceLinks = [
  { href: "/audit#sample", label: "Sample report" },
  { href: "#audit", label: "What we check" },
] as const;

const year = 2026;

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <PulseMark />
              <span>SitePulse AI</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-[var(--muted)]">
              Audit public-page signals and model the revenue impact of fixing
              what matters most.
            </p>
            <div className="mt-6 grid max-w-sm grid-cols-2 gap-3">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                <p className="text-xs font-semibold tracking-[0.06em] text-[var(--muted)] uppercase">Scope</p>
                <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">Public page signals, not a full crawl.</p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                <p className="text-xs font-semibold tracking-[0.06em] text-[var(--muted)] uppercase">Privacy</p>
                <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">Stateless. No account required.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Product</p>
              <ul className="mt-4 space-y-3">
                {productLinks.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="rounded-md text-sm text-[var(--muted)] transition-colors duration-200 hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Resources</p>
              <ul className="mt-4 space-y-3">
                {resourceLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-md text-sm text-[var(--muted)] transition-colors duration-200 hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Get started</p>
              <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
                Run a free audit and export the report as Markdown or PDF.
              </p>
              <Link
                href="/audit"
                className="mt-4 inline-flex rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm font-medium text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Open audit
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--muted)]">&copy; {year} SitePulse AI. All rights reserved.</p>
          <p className="text-sm text-[var(--muted)]">Built for clear, actionable website decisions.</p>
        </div>
      </div>
    </footer>
  );
}
