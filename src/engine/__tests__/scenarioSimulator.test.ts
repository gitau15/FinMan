import { describe, it, expect } from 'vitest';
import {
  scenarioSimulator,
  FULL_SELECTION,
  BALANCED_SELECTION,
} from '../scenarioSimulator';
import { DEFAULT_CONFIG } from '../../config/defaultConfig';

describe('scenarioSimulator — §1/§5.2 reference figures', () => {
  it('full plan need is 15,760 goals / 17,335 total / 826 weekly', () => {
    const r = scenarioSimulator(800, 21, FULL_SELECTION, DEFAULT_CONFIG);
    expect(r.goalsNeed).toBe(15760);
    expect(r.totalNeed).toBe(17335);
    expect(Math.round(r.requiredWeekly)).toBe(826);
  });

  it('balanced plan (car alt) need is 12,760 / 14,335 / 683 weekly', () => {
    const r = scenarioSimulator(700, 21, BALANCED_SELECTION, DEFAULT_CONFIG);
    expect(r.goalsNeed).toBe(12760);
    expect(r.totalNeed).toBe(14335);
    expect(Math.round(r.requiredWeekly)).toBe(683);
  });

  it('avg 800 → capacity 15,225, shortfall 535 → TIGHT', () => {
    const r = scenarioSimulator(800, 21, FULL_SELECTION, DEFAULT_CONFIG);
    expect(r.capacity).toBe(15225);
    expect(r.surplus).toBe(-535);
    expect(r.verdict).toBe('TIGHT');
  });

  it('avg 650 → capacity 12,075, shortfall 3,685 → DELAY_OR_DOWNSIZE', () => {
    const r = scenarioSimulator(650, 21, FULL_SELECTION, DEFAULT_CONFIG);
    expect(r.capacity).toBe(12075);
    expect(r.surplus).toBe(-3685);
    expect(r.verdict).toBe('DELAY_OR_DOWNSIZE');
  });

  it('avg 950 → capacity 18,375, surplus 2,615 → AGGRESSIVE_OK', () => {
    const r = scenarioSimulator(950, 21, FULL_SELECTION, DEFAULT_CONFIG);
    expect(r.capacity).toBe(18375);
    expect(r.surplus).toBe(2615);
    expect(r.verdict).toBe('AGGRESSIVE_OK');
  });
});

describe('scenarioSimulator — downsize headroom', () => {
  it('full selection headroom = apartment 500 + car 3,000 = 3,500', () => {
    const r = scenarioSimulator(800, 21, FULL_SELECTION, DEFAULT_CONFIG);
    expect(r.downsizeHeadroom).toBe(3500);
  });
});
