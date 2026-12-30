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
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <SiteHeader />
      <main>
        <Hero />
        <FeatureSection
          id="audit"
          title="Audit your website"
          body="Enter a public URL to check SEO signals, mobile readiness, and conversion basics. The tool fetches the page safely, parses its structure, and turns the findings into scores and recommended fixes."
          ctaLabel="Start website audit"
          ctaHref="/audit"
          visual={
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white px-5 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
              {auditChecks.map((item) => (
                <div key={item.label} className="flex items-start gap-3 py-4">
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          }
        />
        <FeatureSection
          id="report"
          title="Download and understand your SEO report"
          body="Review the scorecard, detected issues, and three prioritized fixes. Download the Markdown or PDF version to share with your team."
          ctaLabel="See a sample report"
          ctaHref="/audit#sample"
          reverse
          visualHidden={false}
          visual={<SampleReportDownloads />}
        />
        <FeatureSection
          id="simulator"
          title="Simulate your revenue"
          body="Adjust monthly visitors, conversion rate, and average customer value, then apply the recommended fixes to compare current and projected monthly revenue in INR or USD."
          ctaLabel="Try the simulator"
          ctaHref="/audit#sample"
          visual={
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <span>Current vs. projected</span>
                <span>INR (₹) / USD ($)</span>
              </div>
              <div className="mt-6 flex h-32 items-end gap-6">
                <div className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="h-14 rounded-t-lg bg-zinc-300 dark:bg-zinc-700" />
                  <p className="text-center text-xs text-zinc-600 dark:text-zinc-400">
                    Current
                  </p>
                </div>
                <div className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="h-24 rounded-t-lg bg-emerald-500 dark:bg-emerald-400" />
                  <p className="text-center text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Projected
                  </p>
                </div>
              </div>
            </div>
          }
        />
        <FeatureSection
          id="manual"
          title="Manual mode for businesses without a website"
          body="No public site yet? Enter your business name, niche, city, and current monthly customers. You’ll get the same scored report, three prioritized fixes, and a revenue simulator with no URL fetch."
          ctaLabel="Audit without a website"
          ctaHref="/audit#manual"
          reverse
          visual={
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                What the manual audit covers
              </p>
              <ul className="mt-4 space-y-3">
                {manualPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                    <span className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                      {point}
                    </span>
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
