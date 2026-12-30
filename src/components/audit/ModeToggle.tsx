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
      className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 sm:grid-cols-2"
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
            className={`flex items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              active
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-[0_1px_2px_rgba(24,33,28,0.06)]"
                : "text-[var(--muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--foreground)]"
            }`}
          >
            <Icon aria-hidden className={`h-5 w-5 shrink-0 ${active ? "text-[var(--accent)]" : ""}`} />
            <span className="flex flex-col">
              <span className="text-sm font-semibold">{option.label}</span>
              <span className="text-xs leading-5 text-[var(--muted)]">
                {option.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
