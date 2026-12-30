import { MotionLink } from "@/components/motion/MotionLink";
import { Reveal } from "@/components/motion/Reveal";

const signals = ["SEO signals", "Mobile readiness", "Conversion cues"];

export function Hero() {
  return (
    <section className="border-b border-[var(--border)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-24">
        <div className="lg:col-span-7">
          <Reveal delay={0} y={20} duration={0.6}>
            <p className="text-sm font-medium tracking-[0.08em] text-[var(--accent)] uppercase">
              Website audit & growth estimate
            </p>
          </Reveal>
          <Reveal delay={0.06} y={20} duration={0.6}>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--foreground)] sm:text-5xl lg:text-6xl">
              Find what&apos;s holding your site back. See what fixing it could be worth.
            </h1>
          </Reveal>
          <Reveal delay={0.12} y={20} duration={0.6}>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--muted)]">
              SitePulse AI reviews your public page or business details and turns the
              signals into scores, prioritized fixes, and a revenue what-if simulator.
            </p>
          </Reveal>
          <Reveal delay={0.18} y={20} duration={0.6}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <MotionLink
                href="/audit"
                className="inline-flex items-center justify-center rounded-md bg-[#1f6a4a] px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#19573d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:bg-[#7bc89f] dark:text-[#102319] dark:hover:bg-[#93d6b1]"
              >
                Run a free audit
              </MotionLink>
              <MotionLink
                href="#audit"
                className="inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                See what we check
              </MotionLink>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.14} y={20} duration={0.6} className="lg:col-span-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(24,33,28,0.04)]">
            <p className="text-xs font-semibold tracking-[0.08em] text-[var(--muted)] uppercase">
              In one report
            </p>
            <ul className="mt-5 space-y-4">
              {signals.map((signal, index) => (
                <li key={signal} className="flex items-start gap-4 border-b border-[var(--border)] pb-4 last:border-b-0 last:pb-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{signal}</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                      {index === 0 && "Title, meta, headings, and image alt text."}
                      {index === 1 && "Viewport and mobile-readiness basics."}
                      {index === 2 && "Calls to action and paths to contact."}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-lg bg-[var(--surface-muted)] px-4 py-3 text-sm leading-6 text-[var(--muted)]">
              No account. No database. Results stay in your browser session.
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
