"use client";

import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import AuditForm from "@/components/audit/AuditForm";
import { Scorecard, ScorecardError } from "@/components/audit/Scorecard";
import { ReportActions } from "@/components/audit/ReportActions";
import { RoiSimulator } from "@/components/simulator/RoiSimulator";
import { sampleAuditResult } from "@/lib/audit/sample-result";
import { auditResultSchema } from "@/lib/validation/audit-result";

const sampleReportLabel = "Sample data — no API call";

export default function AuditPage() {
  const [showSample, setShowSample] = useState(false);
  const [initialMode, setInitialMode] = useState<"url" | "manual">("url");
  const didApplyManualHash = useRef(false);
  const sampleParse = auditResultSchema.safeParse(sampleAuditResult);

  useEffect(() => {
    if (!didApplyManualHash.current && window.location.hash === "#manual") {
      didApplyManualHash.current = true;
      setInitialMode("manual");
    }
  }, []);

  useEffect(() => {
    const showIfSampleHash = () => {
      if (window.location.hash === "#sample") setShowSample(true);
    };
    showIfSampleHash();
    window.addEventListener("hashchange", showIfSampleHash);
    return () => window.removeEventListener("hashchange", showIfSampleHash);
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-50 px-4 py-8 font-sans dark:bg-black sm:px-6 sm:py-12 lg:px-8">
      <main className="w-full">
        <div className="mx-auto w-full max-w-2xl">
          <header className="mb-8 text-center sm:mb-10">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              SitePulse AI
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.15] tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
              Audit your online presence
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400 sm:text-lg">
              Choose a website URL or tell us about your business. We&apos;ll turn
              the signals into a growth score and revenue simulation.
            </p>
          </header>

          <AuditForm initialMode={initialMode} />

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              aria-expanded={showSample}
              aria-controls="sample"
              onClick={() => setShowSample((open) => !open)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 shadow-sm transition-colors duration-200 hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
            >
              <FileText aria-hidden className="h-4 w-4" />
              {showSample ? "Hide sample report" : "Preview sample report"}
            </button>
          </div>
        </div>

        <div
          id="sample"
          hidden={!showSample}
          className="mx-auto mt-6 w-full max-w-2xl scroll-mt-24 lg:max-w-5xl"
        >
          <p className="mb-4 text-center text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {sampleReportLabel}
          </p>
          {sampleParse.success ? (
            <>
              <Scorecard result={sampleParse.data} />
              <div className="mt-6">
                <ReportActions result={sampleParse.data} />
              </div>
              <div className="mt-6">
                <RoiSimulator result={sampleParse.data} />
              </div>
            </>
          ) : (
            <ScorecardError message="Sample report data is unavailable." />
          )}
        </div>
      </main>
    </div>
  );
}
