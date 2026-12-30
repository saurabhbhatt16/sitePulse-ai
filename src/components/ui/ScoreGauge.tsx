type ScoreGaugeProps = {
  label: string;
  value: number;
};

type ScoreBand = {
  label: string;
  textClass: string;
  strokeClass: string;
};

function scoreBand(value: number): ScoreBand {
  if (value >= 75) {
    return {
      label: "Strong",
      textClass: "text-emerald-700 dark:text-emerald-300",
      strokeClass: "text-emerald-600 dark:text-emerald-400",
    };
  }
  if (value >= 50) {
    return {
      label: "Fair",
      textClass: "text-amber-700 dark:text-amber-300",
      strokeClass: "text-amber-600 dark:text-amber-400",
    };
  }
  return {
    label: "Needs work",
    textClass: "text-red-700 dark:text-red-300",
    strokeClass: "text-red-600 dark:text-red-400",
  };
}

export function ScoreGauge({ label, value }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const band = scoreBand(clamped);

  return (
    <div className="flex flex-col items-center bg-white px-3 py-5 dark:bg-zinc-950">
      <div className="relative h-24 w-24">
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full"
          role="img"
          aria-label={`${label}: ${value} out of 100, ${band.label}`}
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
            className={band.strokeClass}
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
          <span className="text-xs text-zinc-600 dark:text-zinc-400">/ 100</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</p>
      <p className={`mt-0.5 text-xs font-semibold ${band.textClass}`}>{band.label}</p>
    </div>
  );
}
