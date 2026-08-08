import type { AppConfig } from '../config/types';
import { round2, pct } from './money';

export interface SalesEntry {
  cupsMade: number;
  cupsSold: number;
  revenue: number;
  costs: number;
}

export interface SpendEntry {
  amount: number;
}

export interface BusinessMathResult {
  // Actuals (aggregated from the sales log)
  totalMade: number;
  totalSold: number;
  totalRevenue: number;
  totalCosts: number;
  totalSpend: number;
  /** cups made but not sold, as a % of cups made. */
  spoilagePct: number;
  /** Gross profit per cup from config (price − variable cost). */
  grossProfitPerCup: number;
  /** Actual realised profit per cup sold: (revenue − costs) / sold. */
  actualProfitPerCup: number;
  /** Cups to break even on invested spend: invested / gross profit per cup. */
  breakEvenCups: number;
  /** Projected weekly profit at target volume. */
  projectedWeeklyProfit: number;
  /** Target cups/day as a fraction of campus population. */
  captureRate: number;
  /** Realised net profit so far: revenue − costs. */
  netProfit: number;
  /** True once spend reaches or exceeds the stop-loss cap. */
  atStopLoss: boolean;
  stopLossCap: number;
}

/**
 * businessMath — §5.5. Unit economics for the juice-vending pilot.
 *
 * With defaults (price 2.0, variable 0.8 → profit 1.2/cup) and 2,000 invested,
 * break-even = 2,000 / 1.2 ≈ 1,666.67 cups. Projected weekly profit at
 * 50 cups/day × 5 days = 1.2 × 250 = 300. Capture rate 50 / 15,000 ≈ 0.33%.
 */
export function businessMath(
  sales: SalesEntry[],
  spend: SpendEntry[],
  config: AppConfig,
): BusinessMathResult {
  const d = config.businessDefaults;
  const business = config.goals.find((g) => g.id === 'business')!;
  const stopLossCap = business.stopLossCap ?? business.target;

  const totalMade = sales.reduce((a, s) => a + s.cupsMade, 0);
  const totalSold = sales.reduce((a, s) => a + s.cupsSold, 0);
  const totalRevenue = sales.reduce((a, s) => a + s.revenue, 0);
  const totalCosts = sales.reduce((a, s) => a + s.costs, 0);
  const totalSpend = spend.reduce((a, s) => a + s.amount, 0);

  const grossProfitPerCup = d.pricePerCup - d.variableCostPerCup;
  const actualProfitPerCup = totalSold > 0 ? (totalRevenue - totalCosts) / totalSold : 0;
  const invested = totalSpend > 0 ? totalSpend : stopLossCap;
  const breakEvenCups = grossProfitPerCup > 0 ? invested / grossProfitPerCup : Infinity;
  const projectedWeeklyProfit = grossProfitPerCup * d.targetCupsPerDay * d.daysPerWeek;
  const captureRate = d.campusPopulation > 0 ? d.targetCupsPerDay / d.campusPopulation : 0;

  return {
    totalMade,
    totalSold,
    totalRevenue: round2(totalRevenue),
    totalCosts: round2(totalCosts),
    totalSpend: round2(totalSpend),
    spoilagePct: round2(pct(totalMade - totalSold, totalMade)),
    grossProfitPerCup: round2(grossProfitPerCup),
    actualProfitPerCup: round2(actualProfitPerCup),
    breakEvenCups: Number.isFinite(breakEvenCups) ? round2(breakEvenCups) : Infinity,
    projectedWeeklyProfit: round2(projectedWeeklyProfit),
    captureRate: Math.round(captureRate * 10000) / 10000, // fraction, 4 dp
    netProfit: round2(totalRevenue - totalCosts),
    atStopLoss: totalSpend >= stopLossCap,
    stopLossCap,
  };
}
