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
      textClass: "text-[#1f6a4a] dark:text-[#7bc89f]",
      strokeClass: "text-[#1f6a4a] dark:text-[#7bc89f]",
    };
  }
  if (value >= 50) {
    return {
      label: "Fair",
      textClass: "text-[#a16207] dark:text-[#f0c36a]",
      strokeClass: "text-[#ca8a04] dark:text-[#f0c36a]",
    };
  }
  return {
    label: "Needs work",
    textClass: "text-[#b42318] dark:text-[#f87171]",
    strokeClass: "text-[#dc2626] dark:text-[#f87171]",
  };
}

export function ScoreGauge({ label, value }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const band = scoreBand(clamped);

  return (
    <div className="flex flex-col items-center bg-[var(--surface)] px-3 py-5">
      <div className="relative h-24 w-24">
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full"
          role="img"
          aria-label={`${label} score ${clamped} out of 100`}
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            className="text-[var(--border)]"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 50 50)"
            className={band.strokeClass}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-[var(--foreground)]">{clamped}</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-medium text-[var(--foreground)]">{label}</p>
      <p className={`mt-1 text-xs font-medium ${band.textClass}`}>{band.label}</p>
    </div>
  );
}
