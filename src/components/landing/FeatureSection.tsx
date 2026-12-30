import type { ReactNode } from "react";
import { MotionLink } from "@/components/motion/MotionLink";
import { Reveal } from "@/components/motion/Reveal";

type FeatureSectionProps = {
  id: string;
  eyebrow?: string;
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
  eyebrow,
  title,
  body,
  ctaLabel,
  ctaHref,
  visual,
  reverse = false,
  visualHidden = true,
}: FeatureSectionProps) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-[var(--border)]">
      <Reveal scroll>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8">
          <div className={`lg:col-span-5 ${reverse ? "lg:order-2" : ""}`}>
            {eyebrow ? (
              <p className="text-xs font-semibold tracking-[0.08em] text-[var(--accent)] uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
              {title}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
              {body}
            </p>
            <MotionLink
              href={ctaHref}
              className="mt-7 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-[var(--accent)] underline decoration-[color-mix(in_srgb,var(--accent)_35%,transparent)] underline-offset-4 transition-colors duration-200 hover:decoration-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {ctaLabel}
              <span aria-hidden="true">&rarr;</span>
            </MotionLink>
          </div>
          <div
            className={`lg:col-span-7 ${reverse ? "lg:order-1" : ""} ${visualHidden ? "hidden lg:block" : ""}`}
          >
            {visual}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
