import Link from "next/link";

const productLinks = [
  { href: "/audit", label: "Audit" },
  { href: "#report", label: "Report" },
  { href: "#simulator", label: "Simulator" },
  { href: "#manual", label: "Manual mode" },
] as const;

const resourceLinks = [
  { href: "/audit#sample", label: "Sample report" },
] as const;

const year = 2026;

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 pt-10 pb-24 sm:px-6 sm:pb-12 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              SitePulse AI
            </p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              Audit public-page signals and model the revenue impact of fixing
              what matters most.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Product
              </p>
              <ul className="mt-4 space-y-3">
                {productLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-md text-sm text-zinc-600 transition-colors duration-200 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-zinc-400 dark:hover:text-emerald-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Resources
              </p>
              <ul className="mt-4 space-y-3">
                {resourceLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-md text-sm text-zinc-600 transition-colors duration-200 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-zinc-400 dark:hover:text-emerald-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Notes
              </p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                <li>Sample data is fictional and for demonstration only.</li>
                <li>100% free stack. No database. Public-page signals only.</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-zinc-200 pt-6 text-sm leading-6 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} SitePulse AI</p>
          <p>Sample data. No API call on this page.</p>
        </div>
      </div>
    </footer>
  );
}
