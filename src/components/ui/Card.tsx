import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type CardProps = {
  title?: string;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
};

export function Card({ title, icon: Icon, className = "", children }: CardProps) {
  return (
    <section
      className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(24,33,28,0.04)] sm:p-6 ${className}`}
    >
      {title ? (
        <div className="mb-5 flex items-center gap-2.5 border-b border-[var(--border)] pb-4">
          {Icon ? (
            <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
          ) : null}
          <h2 className="text-base font-semibold tracking-tight text-[var(--foreground)]">
            {title}
          </h2>
        </div>
      ) : null}
      {children}
    </section>
  );
}
