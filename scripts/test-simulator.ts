import type { LiftInput, SimulatorInputs } from "../src/lib/simulator/calculate";

type CalculateModule = {
  currentRevenue: (input: SimulatorInputs) => number;
  projectedRevenue: (input: SimulatorInputs, lifts: LiftInput[]) => number;
};

type CurrencyModule = {
  formatCurrency: (amountInInr: number, currency: "INR" | "USD", rate: number) => string;
  toDisplayAmount: (amountInInr: number, currency: "INR" | "USD", rate: number) => number;
};

type ConstantsModule = {
  ESTIMATED_INR_PER_USD: number;
  USD_ESTIMATE_NOTE: string;
};

type TestCase = {
  name: string;
  run: () => Promise<void>;
};

async function loadCalculate(): Promise<CalculateModule> {
  const modulePath = "../src/lib/simulator/calculate.ts";
  return (await import(modulePath)) as CalculateModule;
}

async function loadFormat(): Promise<CurrencyModule> {
  const modulePath = "../src/lib/simulator/format.ts";
  return (await import(modulePath)) as CurrencyModule;
}

async function loadConstants(): Promise<ConstantsModule> {
  const modulePath = "../src/lib/constants.ts";
  return (await import(modulePath)) as ConstantsModule;
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (!Object.is(actual, expected)) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`);
  }
}

function logResult(name: string, ok: boolean, detail: string): void {
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} :: ${detail}`);
}

const base: SimulatorInputs = {
  monthlyVisitors: 10_000,
  conversionRatePct: 2,
  averageCustomerValue: 1_000,
};

const tests: TestCase[] = [
  {
    name: "current revenue uses INR inputs",
    run: async () => {
      const { currentRevenue } = await loadCalculate();
      assertEqual(currentRevenue(base), 200_000, "current revenue");
    },
  },
  {
    name: "projected revenue applies relative lifts",
    run: async () => {
      const { projectedRevenue } = await loadCalculate();
      const lifts: LiftInput[] = [{ estimatedLiftPct: 10 }, { estimatedLiftPct: 25 }];
      assertEqual(projectedRevenue(base, lifts), 270_000, "projected revenue");
    },
  },
  {
    name: "zero visitors returns zero revenue",
    run: async () => {
      const { currentRevenue, projectedRevenue } = await loadCalculate();
      const input: SimulatorInputs = { ...base, monthlyVisitors: 0 };
      const lifts: LiftInput[] = [{ estimatedLiftPct: 25 }];
      assertEqual(currentRevenue(input), 0, "current revenue");
      assertEqual(projectedRevenue(input, lifts), 0, "projected revenue");
    },
  },
  {
    name: "projected conversion rate caps at 100 percent",
    run: async () => {
      const { currentRevenue, projectedRevenue } = await loadCalculate();
      const input: SimulatorInputs = {
        monthlyVisitors: 50,
        conversionRatePct: 100,
        averageCustomerValue: 1_000,
      };
      assertEqual(currentRevenue(input), 50_000, "current revenue");
      assertEqual(
        projectedRevenue(input, [{ estimatedLiftPct: 50 }]),
        50_000,
        "projected revenue",
      );
    },
  },
  {
    name: "no lifts keeps projected equal to current",
    run: async () => {
      const { currentRevenue, projectedRevenue } = await loadCalculate();
      assertEqual(projectedRevenue(base, []), currentRevenue(base), "no-lift revenue");
    },
  },
  {
    name: "negative inputs clamp to zero",
    run: async () => {
      const { currentRevenue, projectedRevenue } = await loadCalculate();
      const input: SimulatorInputs = {
        monthlyVisitors: -10,
        conversionRatePct: -5,
        averageCustomerValue: -1_000,
      };
      assertEqual(currentRevenue(input), 0, "current revenue");
      assertEqual(
        projectedRevenue(input, [{ estimatedLiftPct: -20 }]),
        0,
        "projected revenue",
      );
      assertEqual(
        projectedRevenue(base, [{ estimatedLiftPct: -25 }]),
        currentRevenue(base),
        "negative lift",
      );
    },
  },
  {
    name: "format uses INR grouping and USD conversion",
    run: async () => {
      const { formatCurrency, toDisplayAmount } = await loadFormat();
      const { ESTIMATED_INR_PER_USD, USD_ESTIMATE_NOTE } = await loadConstants();
      assertEqual(ESTIMATED_INR_PER_USD, 85, "exchange rate");
      assertEqual(formatCurrency(1_234_567, "INR", ESTIMATED_INR_PER_USD), "₹12,34,567", "INR");
      assertEqual(toDisplayAmount(8_500, "USD", ESTIMATED_INR_PER_USD), 100, "USD amount");
      assertEqual(formatCurrency(8_500, "USD", ESTIMATED_INR_PER_USD), "$100", "USD");
      assertEqual(
        USD_ESTIMATE_NOTE,
        "USD estimate @ ₹85/$ — not live.",
        "exchange-rate note",
      );
    },
  },
];

async function main(): Promise<void> {
  let passed = 0;
  let failed = 0;
  for (const test of tests) {
    try {
      await test.run();
      passed += 1;
      logResult(test.name, true, "ok");
    } catch (error: unknown) {
      failed += 1;
      logResult(test.name, false, error instanceof Error ? error.message : String(error));
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

await main();
