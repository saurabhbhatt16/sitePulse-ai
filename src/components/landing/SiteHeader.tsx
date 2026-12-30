import Link from "next/link";
import { PulseMark } from "@/components/landing/PulseMark";
import { MotionLink } from "@/components/motion/MotionLink";

const navLinks = [
  { href: "#audit", label: "What we check" },
  { href: "#report", label: "Report" },
  { href: "#simulator", label: "Simulator" },
  { href: "#manual", label: "Manual mode" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-zinc-50"
        >
          <PulseMark />
          SitePulse AI
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md text-sm font-medium text-zinc-600 transition-colors duration-200 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-zinc-400 dark:hover:text-emerald-300"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <MotionLink
          href="/audit"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:px-4 sm:py-2.5 sm:text-sm dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
        >
          Start a free audit
        </MotionLink>
      </div>
    </header>
  );
}
