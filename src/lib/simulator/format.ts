export type Currency = "INR" | "USD";

function rateOrFallback(rate: number): number {
  return Number.isFinite(rate) && rate > 0 ? rate : 1;
}

export function toDisplayAmount(
  amountInInr: number,
  currency: Currency,
  estimatedInrPerUsd: number,
): number {
  const safeAmount = Number.isFinite(amountInInr) ? Math.max(0, amountInInr) : 0;
  if (currency === "INR") return safeAmount;
  return safeAmount / rateOrFallback(estimatedInrPerUsd);
}

export function formatCurrency(
  amountInInr: number,
  currency: Currency,
  estimatedInrPerUsd: number,
): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const amount = toDisplayAmount(amountInInr, currency, estimatedInrPerUsd);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
