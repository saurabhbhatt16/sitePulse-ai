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
      className={`rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      {title ? (
        <div className="mb-5 flex items-center gap-2.5">
          {Icon ? (
            <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : null}
          <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {title}
          </h2>
        </div>
      ) : null}
      {children}
    </section>
  );
}
