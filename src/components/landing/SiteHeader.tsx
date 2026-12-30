import Link from "next/link";
import { PulseMark } from "@/components/landing/PulseMark";
import { MotionLink } from "@/components/motion/MotionLink";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const navLinks = [
  { href: "#audit", label: "What we check" },
  { href: "#report", label: "Report" },
  { href: "#simulator", label: "Simulator" },
  { href: "#manual", label: "Manual mode" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--background)_92%,transparent)] backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <PulseMark />
          <span>SitePulse AI</span>
        </Link>
        <div className="flex items-center gap-3 sm:gap-5">
          <nav aria-label="Sections" className="hidden items-center gap-5 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md text-sm text-[var(--muted)] transition-colors duration-200 hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
          <MotionLink
            href="/audit"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#1f6a4a] px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#19573d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:bg-[#7bc89f] dark:text-[#102319] dark:hover:bg-[#93d6b1]"
          >
            Start free audit
          </MotionLink>
        </div>
      </div>
    </header>
  );
}
