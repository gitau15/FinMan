import type { AppConfig, IncomeTier } from '../config/types';

/**
 * Classify a week's income into a tier (§1):
 *   income < defensiveMax            → DEFENSIVE
 *   defensiveMax ≤ income ≤ windfallMin → NORMAL
 *   income > windfallMin             → WINDFALL
 *
 * With defaults (defensiveMax 600, windfallMin 900): <600 defensive,
 * 600–900 normal, >900 windfall — exactly the §1 tiers.
 */
export function determineTier(income: number, config: AppConfig): IncomeTier {
  const { defensiveMax, windfallMin } = config.tiers;
  if (income < defensiveMax) return 'defensive';
  if (income > windfallMin) return 'windfall';
  return 'normal';
}

export const TIER_LABELS: Record<IncomeTier, string> = {
  defensive: 'Defensive',
  normal: 'Normal',
  windfall: 'Windfall',
};

/**
 * N-week moving average of logged weekly income totals. Uses the most recent
 * `window` entries; averages whatever is available when there are fewer.
 * Returns 0 for an empty series.
 */
export function movingAverage(weeklyTotals: number[], window: number): number {
  if (weeklyTotals.length === 0) return 0;
  const slice = weeklyTotals.slice(-window);
  const sum = slice.reduce((a, b) => a + b, 0);
  return sum / slice.length;
}

/** Sum the amounts of a week's individual income entries. */
export function weekIncomeTotal(entries: { amount: number }[]): number {
  return entries.reduce((a, e) => a + e.amount, 0);
}
