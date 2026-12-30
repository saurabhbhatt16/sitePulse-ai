"use client";

import type { Currency } from "@/lib/simulator/format";

type CurrencyToggleProps = {
  value: Currency;
  onChange: (value: Currency) => void;
};

const options = [
  { value: "INR", label: "INR (₹)" },
  { value: "USD", label: "USD ($)" },
] as const;

export function CurrencyToggle({ value, onChange }: CurrencyToggleProps) {
  return (
    <div
      role="group"
      aria-label="Display currency"
      className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/70 p-1 dark:border-zinc-800 dark:bg-zinc-900/70"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              active
                ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-white/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
