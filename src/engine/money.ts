/**
 * Currency + number formatting helpers. Pure and config-driven: the currency
 * symbol comes from `AppConfig.currencySymbol`.
 */

/** Round to 2 decimals, killing floating-point noise (e.g. 0.1+0.2). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Format a number with the configured currency symbol, e.g. `u1,234.50`. */
export function formatMoney(amount: number, symbol: string): string {
  const rounded = round2(amount);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const [whole, frac] = abs.toFixed(2).split('.');
  const withSep = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // Drop trailing ".00" for whole amounts to keep the UI calm.
  const fracPart = frac === '00' ? '' : `.${frac}`;
  return `${sign}${symbol}${withSep}${fracPart}`;
}

/** Clamp a value into [min, max]. */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Percentage of `part` over `whole`, clamped to [0, 100]; 0 when whole ≤ 0. */
export function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return clamp((part / whole) * 100, 0, 100);
}
