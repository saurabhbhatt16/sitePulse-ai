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
        <label htmlFor={id} className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
          {label}
        </label>
        <output
          htmlFor={id}
          className="text-sm font-semibold text-zinc-900 dark:text-zinc-50"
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
        className="h-2 w-full cursor-pointer accent-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:accent-emerald-400"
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
        <p className="max-w-xl text-sm text-zinc-600 dark:text-zinc-300">
          Adjust the inputs to see how the recommended fixes change monthly revenue.
        </p>
        <div>
          <CurrencyToggle value={currency} onChange={setCurrency} />
          <p className="mt-2 text-left text-xs text-zinc-500 dark:text-zinc-400 sm:text-right">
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
        <legend className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Apply recommended fixes
        </legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {result.recommendations.map((recommendation) => (
            <label
              key={recommendation.title}
              className="flex cursor-pointer items-start gap-2 rounded-xl border border-zinc-200 p-3 text-xs text-zinc-700 dark:border-zinc-800 dark:text-zinc-200"
            >
              <input
                type="checkbox"
                checked={selectedTitles.includes(recommendation.title)}
                onChange={() => toggleRecommendation(recommendation.title)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:accent-emerald-400"
              />
              <span>
                <span className="block font-semibold">{recommendation.title}</span>
                <span className="mt-1 block text-zinc-500 dark:text-zinc-400">
                  +{recommendation.estimatedLiftPct}% relative lift
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Current monthly revenue</p>
          <p className="mt-1 break-words text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {display(current)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Projected monthly revenue
          </p>
          <p className="mt-1 break-words text-2xl font-semibold text-emerald-700 dark:text-emerald-300">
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
