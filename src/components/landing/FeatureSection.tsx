import type { ReactNode } from "react";
import { MotionLink } from "@/components/motion/MotionLink";
import { Reveal } from "@/components/motion/Reveal";

type FeatureSectionProps = {
  id: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  visual: ReactNode;
  reverse?: boolean;
  visualHidden?: boolean;
};

export function FeatureSection({
  id,
  title,
  body,
  ctaLabel,
  ctaHref,
  visual,
  reverse = false,
  visualHidden = true,
}: FeatureSectionProps) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-zinc-200 dark:border-zinc-800">
      <Reveal scroll>
        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-24">
          <div className={`lg:col-span-6 ${reverse ? "lg:order-2" : ""}`}>
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
              {title}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400 sm:text-lg">
              {body}
            </p>
            <MotionLink
              href={ctaHref}
              className="mt-8 inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 transition-colors duration-200 hover:border-emerald-500 hover:bg-zinc-50 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-zinc-900 dark:hover:text-emerald-300"
            >
              {ctaLabel}
            </MotionLink>
          </div>
          <div
            aria-hidden={visualHidden ? true : undefined}
            className={`lg:col-span-6 ${reverse ? "lg:order-1" : ""}`}
          >
            {visual}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
