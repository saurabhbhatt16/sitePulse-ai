"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, type Currency } from "@/lib/simulator/format";

type RevenueChartProps = {
  current: number;
  projected: number;
  currency: Currency;
  estimatedInrPerUsd: number;
};

export function RevenueChart({
  current,
  projected,
  currency,
  estimatedInrPerUsd,
}: RevenueChartProps) {
  const data = [{ name: "Monthly revenue", current, projected }];
  const display = (value: number) => formatCurrency(value, currency, estimatedInrPerUsd);

  return (
    <div>
      <p className="sr-only">
        Current monthly revenue: {display(current)}. Projected monthly revenue:{" "}
        {display(projected)}.
      </p>
      <div className="h-64 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12, fill: "var(--chart-axis)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              width={88}
              tickFormatter={(value) => display(Number(value))}
              tick={{ fontSize: 11, fill: "var(--chart-axis)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip formatter={(value) => display(Number(value ?? 0))} />
            <Legend />
            <Bar dataKey="current" name="Current" fill="#a1a1aa" radius={[6, 6, 0, 0]} />
            <Bar dataKey="projected" name="Projected" fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
