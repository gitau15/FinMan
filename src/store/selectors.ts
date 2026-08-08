import type { AppConfig, GoalId } from '../config/types';
import { goalTargetForMode } from '../config/defaultConfig';
import type {
  WeekRecord,
  GoalRecord,
  EmergencyFundRecord,
  BusinessLogRecord,
  BusinessSpendRecord,
  CheckpointRecord,
} from '../db/db';
import {
  movingAverage,
  weekIncomeTotal,
  determineTier,
  runwayWeeks,
  carGate,
  type CarGateResult,
  checkpointEvaluator,
  CHECKPOINT_WEEKS,
  type CheckpointResult,
  businessMath,
  type BusinessMathResult,
  currentWeekNo,
} from '../engine';
import { startOfWeek } from 'date-fns';

/** Raw persisted records — the single source of truth. */
export interface RawState {
  weeks: WeekRecord[];
  goals: GoalRecord[];
  emergencyFund: EmergencyFundRecord;
  businessLog: BusinessLogRecord[];
  businessSpend: BusinessSpendRecord[];
  checkpoints: CheckpointRecord[];
  config: AppConfig;
}

export interface DerivedGoal extends GoalRecord {
  /** Live target for the selected mode. */
  activeTarget: number;
  /** Live saved amount: waterfall priority routed here + manual ledger. */
  saved: number;
  funded: boolean;
}

export interface DerivedState {
  goals: DerivedGoal[];
  emergencyBalance: number;
  /** apartment → business → car; first not-funded, not-secured goal. */
  activePriorityGoalId: GoalId | null;
  /** Sorted confirmed weekly income totals (chronological). */
  weeklyIncomeTotals: { weekNo: number; total: number }[];
  avgIncome: number;
  currentTier: ReturnType<typeof determineTier>;
  /** Liquid cash = emergency + all goal savings + buffers. */
  liquidCash: number;
  runway: number;
  currentWeek: number;
  carGate: CarGateResult;
  checkpoints: CheckpointResult[];
  business: BusinessMathResult;
}

const PRIORITY_ORDER: GoalId[] = ['apartment', 'business', 'car'];

/** Sum manual ledger contributions on a goal. */
function ledgerSum(goal: GoalRecord): number {
  return goal.ledger.reduce((a, e) => a + e.amount, 0);
}

/** Sum of waterfall priority routed to a specific goal across confirmed weeks. */
function priorityRoutedTo(weeks: WeekRecord[], goalId: GoalId): number {
  return weeks
    .filter((w) => w.confirmed && w.priorityGoalId === goalId)
    .reduce((a, w) => a + w.actualAllocation.priority, 0);
}

/**
 * Derive every live aggregate from the raw records. This is the heart of the
 * "edit a past week → everything recomputes" guarantee (§11): nothing is stored
 * incrementally; saved balances, tiers, checkpoints and gates are all computed
 * fresh from the source-of-truth records on every read.
 */
export function deriveState(raw: RawState, now: Date = new Date()): DerivedState {
  const { weeks, goals, emergencyFund, businessLog, businessSpend, config } = raw;

  // Emergency balance = starting balance + weekly emergency allocations + manual history.
  const emergencyFromWeeks = weeks
    .filter((w) => w.confirmed)
    .reduce((a, w) => a + w.actualAllocation.emergency, 0);
  const emergencyManual = emergencyFund.history.reduce((a, h) => a + h.amount, 0);
  const emergencyBalance = config.emergency.current + emergencyFromWeeks + emergencyManual;

  const derivedGoals: DerivedGoal[] = goals.map((g) => {
    const activeTarget = goalTargetForMode(
      config.goals.find((c) => c.id === g.id) ?? { ...g },
      g.mode,
    );
    const saved = priorityRoutedTo(weeks, g.id) + ledgerSum(g);
    return {
      ...g,
      activeTarget,
      saved,
      funded: saved >= activeTarget || g.securedFlag || g.status === 'funded' || g.status === 'secured',
    };
  });

  // Active priority goal: first in order that is neither funded nor secured.
  const activePriorityGoalId =
    PRIORITY_ORDER.find((id) => {
      const g = derivedGoals.find((x) => x.id === id);
      return g && !g.funded;
    }) ?? null;

  const weeklyIncomeTotals = weeks
    .filter((w) => w.confirmed)
    .sort((a, b) => a.weekNo - b.weekNo)
    .map((w) => ({ weekNo: w.weekNo, total: weekIncomeTotal(w.incomeEntries) }));

  const totalsOnly = weeklyIncomeTotals.map((w) => w.total);
  const avgIncome = movingAverage(totalsOnly, config.carGate.avgWindowWeeks);
  const lastTotal = totalsOnly[totalsOnly.length - 1] ?? 0;
  const currentTier = determineTier(lastTotal, config);

  const buffers = weeks.filter((w) => w.confirmed).reduce((a, w) => a + w.actualAllocation.buffer, 0);
  const goalSavings = derivedGoals.reduce((a, g) => a + g.saved, 0);
  const liquidCash = emergencyBalance + goalSavings + buffers;
  const runway = runwayWeeks(liquidCash, config);

  const carGoal = derivedGoals.find((g) => g.id === 'car')!;
  const businessGoal = derivedGoals.find((g) => g.id === 'business')!;
  const apartmentGoal = derivedGoals.find((g) => g.id === 'apartment')!;

  const gate = carGate(
    {
      emergencyBalance,
      businessLaunched: businessGoal.status === 'funded' || businessGoal.securedFlag,
      carSaved: carGoal.saved,
      carMode: carGoal.mode,
      avgIncome,
      businessNotDraining: attestation(raw.checkpoints, 21, 'attestation'),
    },
    config,
  );

  const business = businessMath(businessLog, businessSpend, config);

  // Count distinct calendar weeks with at least one business sales log.
  const logWeekKeys = new Set(
    businessLog.map((l) => startOfWeek(new Date(l.date)).toISOString().slice(0, 10)),
  );

  const checkpointData = {
    apartmentSaved: apartmentGoal.saved,
    apartmentTarget: apartmentGoal.activeTarget,
    apartmentSecured: apartmentGoal.securedFlag,
    emergencyBalance,
    businessSaved: businessGoal.saved,
    businessTarget: businessGoal.activeTarget,
    businessLaunched: businessGoal.status === 'funded' || businessGoal.securedFlag,
    businessLogWeeks: logWeekKeys.size,
    carSaved: carGoal.saved,
    carGate: gate,
  };

  const checkpoints = CHECKPOINT_WEEKS.map((wk) =>
    checkpointEvaluator(wk, checkpointData, config),
  );

  return {
    goals: derivedGoals,
    emergencyBalance,
    activePriorityGoalId,
    weeklyIncomeTotals,
    avgIncome,
    currentTier,
    liquidCash,
    runway,
    currentWeek: currentWeekNo(config, now),
    carGate: gate,
    checkpoints,
    business,
  };
}

/** Read a stored checkpoint attestation (defaults false). */
export function attestation(checkpoints: CheckpointRecord[], week: number, key: string): boolean {
  return checkpoints.find((c) => c.week === week)?.attestations[key] ?? false;
}
