import { CircleAlert } from "lucide-react";

type ErrorFallbackProps = {
  message?: string;
};

export function ErrorFallback({
  message = "We couldn't render this report. Please try again.",
}: ErrorFallbackProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 p-6 text-center sm:p-8 dark:border-red-900 dark:bg-red-950/30"
    >
      <CircleAlert aria-hidden className="h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
      <p className="text-base font-semibold text-red-800 dark:text-red-200">Report unavailable</p>
      <p className="text-sm leading-6 text-red-700 dark:text-red-300">{message}</p>
    </div>
  );
}
