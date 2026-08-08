import { describe, it, expect } from 'vitest';
import { allocateWeek } from '../allocateWeek';
import { DEFAULT_CONFIG } from '../../config/defaultConfig';

// Emergency far below target so contributions are not capped — matches §1 examples.
const state = { emergencyBalance: 500 };

describe('allocateWeek — §1 worked examples', () => {
  it('500 → defensive: living 75, emergency 35, priority 390', () => {
    const r = allocateWeek(500, DEFAULT_CONFIG, state);
    expect(r.tier).toBe('defensive');
    expect(r).toMatchObject({ living: 75, emergency: 35, priority: 390, buffer: 0 });
  });

  it('650 → normal: living 75, emergency 75, priority 500', () => {
    const r = allocateWeek(650, DEFAULT_CONFIG, state);
    expect(r.tier).toBe('normal');
    expect(r).toMatchObject({ living: 75, emergency: 75, priority: 500, buffer: 0 });
  });

  it('800 → normal: living 75, emergency 75, priority 650', () => {
    const r = allocateWeek(800, DEFAULT_CONFIG, state);
    expect(r.tier).toBe('normal');
    expect(r).toMatchObject({ living: 75, emergency: 75, priority: 650, buffer: 0 });
  });

  it('1100 → windfall: living 75, emergency 100, priority 700, buffer 225', () => {
    const r = allocateWeek(1100, DEFAULT_CONFIG, state);
    expect(r.tier).toBe('windfall');
    expect(r).toMatchObject({ living: 75, emergency: 100, priority: 700, buffer: 225 });
  });
});

describe('allocateWeek — tier boundaries', () => {
  it('exactly 600 is normal (defensiveMax is exclusive)', () => {
    expect(allocateWeek(600, DEFAULT_CONFIG, state).tier).toBe('normal');
  });
  it('exactly 900 is normal (windfallMin is exclusive)', () => {
    expect(allocateWeek(900, DEFAULT_CONFIG, state).tier).toBe('normal');
  });
  it('901 is windfall', () => {
    expect(allocateWeek(901, DEFAULT_CONFIG, state).tier).toBe('windfall');
  });
});

describe('allocateWeek — emergency capping', () => {
  it('caps the emergency contribution at the target and redirects to priority', () => {
    const nearTarget = { emergencyBalance: 1980 }; // room = 20
    const r = allocateWeek(650, DEFAULT_CONFIG, nearTarget);
    expect(r.emergency).toBe(20);
    expect(r.emergencyCapped).toBe(true);
    // 650 − 75 − 20 = 555 flows to priority.
    expect(r.priority).toBe(555);
  });

  it('contributes nothing to emergency when already at target', () => {
    const atTarget = { emergencyBalance: 2000 };
    const r = allocateWeek(800, DEFAULT_CONFIG, atTarget);
    expect(r.emergency).toBe(0);
    expect(r.priority).toBe(725);
  });
});

describe('allocateWeek — tiny incomes', () => {
  it('never allocates more living than income available', () => {
    const r = allocateWeek(50, DEFAULT_CONFIG, state);
    expect(r).toMatchObject({ living: 50, emergency: 0, priority: 0, buffer: 0 });
  });
});
