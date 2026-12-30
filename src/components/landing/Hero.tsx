import { MotionLink } from "@/components/motion/MotionLink";
import { Reveal } from "@/components/motion/Reveal";

export function Hero() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
      <div className="max-w-3xl">
        <Reveal delay={0} y={24} duration={0.7}>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 sm:text-5xl lg:text-6xl">
            See what your site is missing, then model what fixing it could be worth
          </h1>
        </Reveal>
        <Reveal delay={0.12} y={24} duration={0.7} className="mt-6 max-w-xl">
          <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400 sm:text-lg">
            SitePulse AI reviews your public page or business details and turns the
            signals into scores, prioritized fixes, and a revenue what-if simulator.
          </p>
        </Reveal>
        <Reveal delay={0.18} y={24} duration={0.7} className="mt-8">
          <svg
            aria-hidden="true"
            viewBox="0 0 240 16"
            className="h-4 w-60 text-emerald-600 dark:text-emerald-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 8h52l10-6 14 12 14-12 14 12 10-6h124" />
          </svg>
        </Reveal>
        <Reveal delay={0.24} y={24} duration={0.7} className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <MotionLink
              href="/audit"
              className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              Audit my website
            </MotionLink>
            <MotionLink
              href="/audit#sample"
              className="inline-flex w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 transition-colors duration-200 hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:w-auto dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
            >
              Try the sample report
            </MotionLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
