"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { CurrencyToggle } from "@/components/simulator/CurrencyToggle";
import { RevenueChart } from "@/components/simulator/RevenueChart";
import { ESTIMATED_INR_PER_USD, USD_ESTIMATE_NOTE } from "@/lib/constants";
import { currentRevenue, projectedRevenue, type SimulatorInputs } from "@/lib/simulator/calculate";
import { formatCurrency, type Currency } from "@/lib/simulator/format";
import type { AuditResult } from "@/lib/validation/audit-result";

type RoiSimulatorProps = {
  result: AuditResult;
};

type SliderProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
};

const MAX_VISITORS = 100_000;
const MAX_CONVERSION_RATE = 25;
const MAX_CUSTOMER_VALUE = 20_000;

function initialValue(value: number, max: number): number {
  const safe = Number.isFinite(value) ? value : 0;
  return Math.min(max, Math.max(0, safe));
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: SliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-xs font-medium text-[var(--foreground)]">
          {label}
        </label>
        <output
          htmlFor={id}
          className="text-sm font-semibold tabular-nums text-[var(--foreground)]"
        >
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={display}
        className="h-2 w-full cursor-pointer accent-[#1f6a4a] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:accent-[#7bc89f]"
      />
    </div>
  );
}

export function RoiSimulator({ result }: RoiSimulatorProps) {
  const defaults = result.simulatorDefaults;
  const [monthlyVisitors, setMonthlyVisitors] = useState(() =>
    initialValue(defaults.monthlyVisitors, MAX_VISITORS),
  );
  const [conversionRatePct, setConversionRatePct] = useState(() =>
    initialValue(defaults.conversionRatePct, MAX_CONVERSION_RATE),
  );
  const [averageCustomerValue, setAverageCustomerValue] = useState(() =>
    initialValue(defaults.averageCustomerValue, MAX_CUSTOMER_VALUE),
  );
  const [currency, setCurrency] = useState<Currency>("INR");
  const [selectedTitles, setSelectedTitles] = useState<string[]>(() =>
    result.recommendations.map((recommendation) => recommendation.title),
  );

  const inputs = useMemo<SimulatorInputs>(
    () => ({ monthlyVisitors, conversionRatePct, averageCustomerValue }),
    [monthlyVisitors, conversionRatePct, averageCustomerValue],
  );
  const lifts = useMemo(
    () =>
      result.recommendations
        .filter((recommendation) => selectedTitles.includes(recommendation.title))
        .map((recommendation) => ({ estimatedLiftPct: recommendation.estimatedLiftPct })),
    [result.recommendations, selectedTitles],
  );

  const current = useMemo(() => currentRevenue(inputs), [inputs]);
  const projected = useMemo(() => projectedRevenue(inputs, lifts), [inputs, lifts]);
  const display = (value: number) => formatCurrency(value, currency, ESTIMATED_INR_PER_USD);

  function toggleRecommendation(title: string) {
    setSelectedTitles((previous) =>
      previous.includes(title)
        ? previous.filter((item) => item !== title)
        : [...previous, title],
    );
  }

  return (
    <Card title="ROI what-if simulator" icon={SlidersHorizontal}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-xl text-sm leading-6 text-[var(--muted)]">
          Adjust the inputs to see how the recommended fixes change monthly revenue.
        </p>
        <div>
          <CurrencyToggle value={currency} onChange={setCurrency} />
          <p className="mt-2 text-left text-xs leading-5 text-[var(--muted)] sm:text-right">
            {USD_ESTIMATE_NOTE}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <Slider
          id="simulator-visitors"
          label="Monthly visitors"
          value={monthlyVisitors}
          min={0}
          max={MAX_VISITORS}
          step={100}
          display={display(monthlyVisitors)}
          onChange={setMonthlyVisitors}
        />
        <Slider
          id="simulator-conversion-rate"
          label="Conversion rate"
          value={conversionRatePct}
          min={0}
          max={MAX_CONVERSION_RATE}
          step={0.1}
          display={`${conversionRatePct.toFixed(1)}%`}
          onChange={setConversionRatePct}
        />
        <Slider
          id="simulator-customer-value"
          label="Average customer value"
          value={averageCustomerValue}
          min={0}
          max={MAX_CUSTOMER_VALUE}
          step={100}
          display={display(averageCustomerValue)}
          onChange={setAverageCustomerValue}
        />
      </div>

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold tracking-[0.04em] text-[var(--foreground)] uppercase">
          Apply recommended fixes
        </legend>
        <div className="mt-3 divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)]">
          {result.recommendations.map((recommendation) => (
            <label
              key={recommendation.title}
              className="flex cursor-pointer items-start gap-3 bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)] transition-colors duration-200 hover:bg-[var(--surface-muted)]"
            >
              <input
                type="checkbox"
                checked={selectedTitles.includes(recommendation.title)}
                onChange={() => toggleRecommendation(recommendation.title)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#1f6a4a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:accent-[#7bc89f]"
              />
              <span>
                <span className="block font-semibold">{recommendation.title}</span>
                <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                  +{recommendation.estimatedLiftPct}% relative lift
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2">
        <div className="bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs text-[var(--muted)]">Current monthly revenue</p>
          <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-[var(--foreground)]">
            {display(current)}
          </p>
        </div>
        <div className="bg-[var(--accent-soft)] p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--accent)]">
            Projected monthly revenue
          </p>
          <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-[var(--accent)]">
            {display(projected)}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <RevenueChart
          current={current}
          projected={projected}
          currency={currency}
          estimatedInrPerUsd={ESTIMATED_INR_PER_USD}
        />
      </div>
    </Card>
  );
}
