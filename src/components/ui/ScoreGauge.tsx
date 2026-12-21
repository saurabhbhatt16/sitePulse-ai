type ScoreGaugeProps = {
  label: string;
  value: number;
};

function scoreColor(value: number): string {
  if (value >= 80) return "text-emerald-500";
  if (value >= 60) return "text-lime-500";
  if (value >= 40) return "text-amber-500";
  return "text-red-500";
}

export function ScoreGauge({ label, value }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const colorClass = scoreColor(clamped);

  return (
    <div className="flex flex-col items-center rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="relative h-24 w-24">
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full"
          role="img"
          aria-label={`${label}: ${value} out of 100`}
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth="8"
            className="text-zinc-200 dark:text-zinc-800"
            stroke="currentColor"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className={colorClass}
            stroke="currentColor"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {value}
          </span>
          <span className="text-[10px] text-zinc-500 dark:text-zinc-500">/ 100</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</p>
    </div>
  );
}
