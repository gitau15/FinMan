import { describe, it, expect } from 'vitest';
import { businessMath } from '../businessMath';
import { DEFAULT_CONFIG } from '../../config/defaultConfig';

describe('businessMath — §5.5', () => {
  it('break-even ≈ 1,666.67 cups at 2,000 invested and 1.2 profit/cup', () => {
    const r = businessMath([], [{ amount: 2000 }], DEFAULT_CONFIG);
    expect(r.grossProfitPerCup).toBe(1.2);
    expect(r.breakEvenCups).toBeCloseTo(1666.67, 1);
  });

  it('projected weekly profit = 1.2 × 50 × 5 = 300', () => {
    const r = businessMath([], [], DEFAULT_CONFIG);
    expect(r.projectedWeeklyProfit).toBe(300);
  });

  it('capture rate = 50 / 15000 ≈ 0.0033', () => {
    const r = businessMath([], [], DEFAULT_CONFIG);
    expect(r.captureRate).toBeCloseTo(0.0033, 4);
  });

  it('computes spoilage % from cups made vs sold', () => {
    const r = businessMath([{ cupsMade: 100, cupsSold: 80, revenue: 160, costs: 64 }], [], DEFAULT_CONFIG);
    expect(r.spoilagePct).toBe(20);
    expect(r.netProfit).toBe(96);
  });

  it('flags stop-loss once spend reaches the cap', () => {
    expect(businessMath([], [{ amount: 1999 }], DEFAULT_CONFIG).atStopLoss).toBe(false);
    expect(businessMath([], [{ amount: 2000 }], DEFAULT_CONFIG).atStopLoss).toBe(true);
  });

  it('aggregates multiple sales entries', () => {
    const r = businessMath(
      [
        { cupsMade: 50, cupsSold: 45, revenue: 90, costs: 36 },
        { cupsMade: 60, cupsSold: 60, revenue: 120, costs: 48 },
      ],
      [],
      DEFAULT_CONFIG,
    );
    expect(r.totalMade).toBe(110);
    expect(r.totalSold).toBe(105);
    expect(r.totalRevenue).toBe(210);
  });
});
