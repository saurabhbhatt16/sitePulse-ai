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
      className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-200/50 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-black/30 ${className}`}
    >
      {title ? (
        <div className="mb-4 flex items-center gap-2">
          {Icon ? (
            <Icon aria-hidden className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : null}
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
        </div>
      ) : null}
      {children}
    </section>
  );
}
