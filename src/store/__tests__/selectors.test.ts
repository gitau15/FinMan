import { describe, it, expect } from 'vitest';
import { deriveState, type RawState } from '../selectors';
import { DEFAULT_CONFIG, cloneConfig } from '../../config/defaultConfig';
import type { WeekRecord, GoalRecord, EmergencyFundRecord } from '../../db/db';

function goal(id: GoalRecord['id'], target: number, mode: GoalRecord['mode'] = 'full'): GoalRecord {
  return { id, name: id, target, saved: 0, mode, status: 'active', securedFlag: false, ledger: [] };
}

function week(weekNo: number, income: number, alloc: Partial<WeekRecord['actualAllocation']>, priorityGoalId: WeekRecord['priorityGoalId'] = 'apartment'): WeekRecord {
  return {
    weekNo,
    startDate: '2026-01-01',
    incomeEntries: [{ id: `w${weekNo}`, amount: income }],
    actualAllocation: { living: 75, emergency: 0, priority: 0, buffer: 0, ...alloc },
    priorityGoalId,
    notes: '',
    confirmed: true,
  };
}

function baseRaw(weeks: WeekRecord[]): RawState {
  const config = cloneConfig(DEFAULT_CONFIG);
  const ef: EmergencyFundRecord = { id: 'main', balance: 500, history: [] };
  return {
    weeks,
    goals: [goal('apartment', 1260), goal('business', 2000), goal('car', 11000)],
    emergencyFund: ef,
    businessLog: [],
    businessSpend: [],
    checkpoints: [],
    config,
  };
}

describe('deriveState — aggregation from raw records (§11)', () => {
  it('sums weekly emergency allocations onto the starting balance', () => {
    const raw = baseRaw([
      week(1, 650, { emergency: 75, priority: 500 }),
      week(2, 650, { emergency: 75, priority: 500 }),
    ]);
    const d = deriveState(raw);
    expect(d.emergencyBalance).toBe(500 + 150);
  });

  it('routes weekly priority to the tagged goal', () => {
    const raw = baseRaw([week(1, 650, { emergency: 75, priority: 500 }, 'apartment')]);
    const d = deriveState(raw);
    expect(d.goals.find((g) => g.id === 'apartment')!.saved).toBe(500);
    expect(d.goals.find((g) => g.id === 'car')!.saved).toBe(0);
  });

  it('auto-advances the active priority goal once apartment is funded', () => {
    const raw = baseRaw([
      week(1, 1260 + 75 + 75, { emergency: 75, priority: 1260 }, 'apartment'),
    ]);
    const d = deriveState(raw);
    expect(d.goals.find((g) => g.id === 'apartment')!.funded).toBe(true);
    expect(d.activePriorityGoalId).toBe('business');
  });

  it('editing a past week changes downstream aggregates (recompute)', () => {
    const before = deriveState(baseRaw([week(1, 650, { emergency: 75, priority: 500 }, 'apartment')]));
    const editedWeek = week(1, 900, { emergency: 75, priority: 750 }, 'apartment');
    const after = deriveState(baseRaw([editedWeek]));
    expect(after.goals.find((g) => g.id === 'apartment')!.saved).toBe(750);
    expect(after.goals.find((g) => g.id === 'apartment')!.saved).not.toBe(
      before.goals.find((g) => g.id === 'apartment')!.saved,
    );
  });

  it('includes manual ledger contributions in a goal saved total', () => {
    const raw = baseRaw([]);
    raw.goals[0].ledger.push({ date: '2026-01-05', amount: 200 });
    const d = deriveState(raw);
    expect(d.goals.find((g) => g.id === 'apartment')!.saved).toBe(200);
  });

  it('ignores unconfirmed weeks in aggregates', () => {
    const w = week(1, 650, { emergency: 75, priority: 500 });
    w.confirmed = false;
    const d = deriveState(baseRaw([w]));
    expect(d.emergencyBalance).toBe(500);
    expect(d.goals.find((g) => g.id === 'apartment')!.saved).toBe(0);
  });

  it('computes runway from liquid cash ÷ living budget', () => {
    const raw = baseRaw([week(1, 650, { emergency: 75, priority: 500 }, 'apartment')]);
    const d = deriveState(raw);
    // liquid = emergency 575 + apartment 500 = 1075 ; runway = 1075 / 75 ≈ 14.3
    expect(d.liquidCash).toBe(1075);
    expect(d.runway).toBeCloseTo(14.3, 1);
  });
});
