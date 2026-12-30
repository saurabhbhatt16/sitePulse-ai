import { Building2, Globe2 } from "lucide-react";
import type { AuditMode } from "@/lib/validation/audit-input";

type ModeToggleProps = {
  value: AuditMode;
  onChange: (mode: AuditMode) => void;
};

const options = [
  {
    value: "url",
    label: "Website URL",
    description: "Audit an existing public site",
    Icon: Globe2,
  },
  {
    value: "manual",
    label: "Business details",
    description: "No website yet",
    Icon: Building2,
  },
] as const;

export function ModeToggle({ value, onChange }: ModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Audit input mode"
      className="grid gap-2 rounded-2xl border border-zinc-200 bg-zinc-100/70 p-1 dark:border-zinc-800 dark:bg-zinc-900/70 sm:grid-cols-2"
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.Icon;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              active
                ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-white/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100"
            }`}
          >
            <Icon aria-hidden className="h-5 w-5 shrink-0" />
            <span className="flex flex-col">
              <span className="text-sm font-semibold">{option.label}</span>
              <span className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                {option.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
