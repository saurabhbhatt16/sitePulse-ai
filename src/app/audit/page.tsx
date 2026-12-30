"use client";

import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import Link from "next/link";
import AuditForm from "@/components/audit/AuditForm";
import { Scorecard, ScorecardError } from "@/components/audit/Scorecard";
import { ReportActions } from "@/components/audit/ReportActions";
import { RoiSimulator } from "@/components/simulator/RoiSimulator";
import { PulseMark } from "@/components/landing/PulseMark";
import { sampleAuditResult } from "@/lib/audit/sample-result";
import { auditResultSchema } from "@/lib/validation/audit-result";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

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
    <div className="flex flex-1 flex-col bg-[var(--background)] font-sans text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--background)_92%,transparent)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <PulseMark />
            <span>SitePulse AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden text-sm text-[var(--muted)] hover:text-[var(--foreground)] sm:inline-flex">Home</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto w-full max-w-2xl">
          <header className="mb-8 sm:mb-10">
            <p className="text-xs font-semibold tracking-[0.08em] text-[var(--accent)] uppercase">
              SitePulse AI
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--foreground)] sm:text-5xl">
              Audit your online presence
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
              Choose a website URL or tell us about your business. We&apos;ll turn
              the signals into a growth score and revenue simulation.
            </p>
          </header>

          <AuditForm initialMode={initialMode} />

          <div className="mt-6 flex">
            <button
              type="button"
              aria-expanded={showSample}
              aria-controls="sample"
              onClick={() => setShowSample((open) => !open)}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <FileText aria-hidden className="h-4 w-4 text-[var(--accent)]" />
              {showSample ? "Hide sample report" : "Preview sample report"}
            </button>
          </div>
        </div>

        <div
          id="sample"
          hidden={!showSample}
          className="mx-auto mt-8 w-full max-w-2xl scroll-mt-24 lg:max-w-5xl"
        >
          <div className="mb-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <p className="text-xs font-semibold tracking-[0.08em] text-[var(--muted)] uppercase">
              {sampleReportLabel}
            </p>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>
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
