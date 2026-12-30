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
      className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              active
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-[0_1px_2px_rgba(24,33,28,0.06)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
