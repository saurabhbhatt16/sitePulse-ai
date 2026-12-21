import type { AuditResult } from "../validation/audit-result";

export type SimulatorInputs = AuditResult["simulatorDefaults"];
export type LiftInput = Pick<AuditResult["recommendations"][number], "estimatedLiftPct">;

function nonNegative(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

function conversionRate(value: number): number {
  return Math.min(100, nonNegative(value));
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function currentRevenue(input: SimulatorInputs): number {
  const visitors = nonNegative(input.monthlyVisitors);
  const rate = conversionRate(input.conversionRatePct);
  const customerValue = nonNegative(input.averageCustomerValue);
  return roundCurrency(visitors * (rate / 100) * customerValue);
}

export function projectedRevenue(input: SimulatorInputs, lifts: LiftInput[]): number {
  const visitors = nonNegative(input.monthlyVisitors);
  const rate = conversionRate(input.conversionRatePct);
  const customerValue = nonNegative(input.averageCustomerValue);
  const totalLiftPct = lifts.reduce((sum, lift) => sum + nonNegative(lift.estimatedLiftPct), 0);
  const projectedRate = Math.min(100, rate * (1 + totalLiftPct / 100));
  return roundCurrency(visitors * (projectedRate / 100) * customerValue);
}
