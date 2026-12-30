import { forwardRef } from "react";
import { CircleAlert } from "lucide-react";

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  type?: "text" | "url" | "number";
  inputMode?: "text" | "url" | "numeric";
  min?: number;
  step?: number;
};

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  {
    id,
    label,
    value,
    onChange,
    error,
    hint,
    placeholder,
    type = "text",
    inputMode = "text",
    min,
    step,
  },
  ref,
) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
      >
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        min={min}
        step={step}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-zinc-950 outline-none transition-colors duration-200 placeholder:text-zinc-400 focus:ring-2 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-900"
            : "border-zinc-200 focus:border-emerald-500 focus:ring-emerald-500/30 dark:border-zinc-800"
        }`}
      />
      {hint ? (
        <p id={hintId} className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium leading-5 text-red-700 dark:text-red-300"
        >
          <CircleAlert aria-hidden className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
});
