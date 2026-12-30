import { Check } from "lucide-react";
import { BackToTop } from "@/components/landing/BackToTop";
import { FeatureSection } from "@/components/landing/FeatureSection";
import { Hero } from "@/components/landing/Hero";
import { SampleReportDownloads } from "@/components/landing/SampleReportDownloads";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";

const auditChecks = [
  { label: "SEO", detail: "Title, meta description, H1s, and image alt text" },
  { label: "Mobile", detail: "Viewport tag and responsive readiness" },
  { label: "Conversion", detail: "Calls to action and page links" },
];

const manualPoints = [
  "Business name, niche, and city",
  "Current monthly customers",
  "The same scored report and revenue simulator",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[var(--background)] font-sans text-[var(--foreground)]">
      <SiteHeader />
      <main>
        <Hero />
        <FeatureSection
          id="audit"
          eyebrow="Audit"
          title="Audit your website"
          body="Enter a public URL to check SEO signals, mobile readiness, and conversion basics. The tool fetches the page safely, parses its structure, and turns the findings into clear scores."
          ctaLabel="Run a URL audit"
          ctaHref="/audit"
          visualHidden={false}
          visual={
            <div className="grid gap-4 sm:grid-cols-3">
              {auditChecks.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(24,33,28,0.04)]"
                >
                  <p className="text-xs font-semibold tracking-[0.08em] text-[var(--accent)] uppercase">
                    {item.label}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{item.detail}</p>
                </div>
              ))}
            </div>
          }
        />
        <FeatureSection
          id="report"
          eyebrow="Report"
          title="Get a clear report"
          body="Review scores, detected issues, and three prioritized fixes. Export the report as Markdown or PDF when you need to share it."
          ctaLabel="Preview the sample report"
          ctaHref="/audit#sample"
          reverse
          visualHidden={false}
          visual={<SampleReportDownloads />}
        />
        <FeatureSection
          id="simulator"
          eyebrow="Simulator"
          title="Model the upside"
          body="Use the ROI simulator to adjust visitors, conversion rate, and customer value. The chart compares current revenue with the projected lift from the recommended fixes."
          ctaLabel="Open the simulator"
          ctaHref="/audit#simulator"
          visualHidden={false}
          visual={
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(24,33,28,0.04)]">
              <div className="flex items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.08em] text-[var(--muted)] uppercase">Revenue estimate</p>
                  <p className="mt-2 text-sm text-[var(--muted)]">Current vs. projected monthly revenue</p>
                </div>
                <p className="text-sm font-semibold text-[var(--accent)]">After fixes</p>
              </div>
              <div className="mt-6 space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-[var(--muted)]">Current</span>
                    <span className="font-medium text-[var(--foreground)]">Baseline</span>
                  </div>
                  <div className="h-3 rounded-full bg-[var(--surface-muted)]">
                    <div className="h-3 w-[46%] rounded-full bg-[#9aa8a0] dark:bg-[#5f6f66]" />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-[var(--muted)]">Projected</span>
                    <span className="font-medium text-[var(--accent)]">With recommendations</span>
                  </div>
                  <div className="h-3 rounded-full bg-[var(--surface-muted)]">
                    <div className="h-3 w-[72%] rounded-full bg-[#1f6a4a] dark:bg-[#7bc89f]" />
                  </div>
                </div>
              </div>
            </div>
          }
        />
        <FeatureSection
          id="manual"
          eyebrow="Manual mode"
          title="No website yet?"
          body="Use manual mode to enter a few business details and still get a practical report. It is a useful starting point before a site goes live."
          ctaLabel="Try manual mode"
          ctaHref="/audit#manual"
          reverse
          visualHidden={false}
          visual={
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(24,33,28,0.04)]">
              <p className="text-xs font-semibold tracking-[0.08em] text-[var(--muted)] uppercase">
                What you&apos;ll enter
              </p>
              <ul className="mt-5 space-y-3">
                {manualPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm leading-6 text-[var(--muted)]">
                    <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          }
        />
      </main>
      <SiteFooter />
      <BackToTop />
    </div>
  );
}
