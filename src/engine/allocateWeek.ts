import type { AppConfig, Allocation, IncomeTier } from '../config/types';
import { round2 } from './money';
import { determineTier } from './income';

/** Minimal state the allocator needs; keeps the engine decoupled from the DB. */
export interface AllocateState {
  /** Current emergency-fund balance. */
  emergencyBalance: number;
}

export interface AllocationResult extends Allocation {
  tier: IncomeTier;
  /** True when the emergency contribution was reduced because the fund is (near) target. */
  emergencyCapped: boolean;
}

/**
 * allocateWeek — §5.1. Given a week's total income and current state, return the
 * recommended waterfall split for that week.
 *
 * Order of allocation (§1):
 *   1. Living budget
 *   2. Emergency contribution (per tier), capped so we never overshoot target
 *   3. Remainder to the active priority goal
 *   4. Windfall excess over (living + emergency + priorityCap) → buffer
 *
 * Worked examples the tests lock in (emergency far below target):
 *   500  → living 75, emergency 35, priority 390            (defensive)
 *   650  → living 75, emergency 75, priority 500            (normal)
 *   800  → living 75, emergency 75, priority 650            (normal)
 *   1100 → living 75, emergency 100, priority 700, buffer 225 (windfall)
 */
export function allocateWeek(
  income: number,
  config: AppConfig,
  state: AllocateState,
): AllocationResult {
  const tier = determineTier(income, config);
  const rule = config.waterfall[tier];

  const safeIncome = Math.max(0, income);

  // 1. Living — never allocate more than the income available.
  const living = Math.min(rule.living, safeIncome);
  let remainder = safeIncome - living;

  // 2. Emergency — the tier contribution, but never past the target and never
  //    more than what's left this week.
  const roomToTarget = Math.max(0, config.emergency.target - state.emergencyBalance);
  const desiredEmergency = Math.min(rule.emergency, remainder);
  const emergency = Math.min(desiredEmergency, roomToTarget);
  const emergencyCapped = emergency < desiredEmergency;
  remainder -= emergency;

  // 3 & 4. Priority + buffer. Only the windfall tier caps the priority and
  //        spills the excess into a discretionary buffer.
  let priority = remainder;
  let buffer = 0;
  if (tier === 'windfall' && rule.priorityCap != null) {
    priority = Math.min(remainder, rule.priorityCap);
    buffer = remainder - priority;
  }

  return {
    living: round2(living),
    emergency: round2(emergency),
    priority: round2(priority),
    buffer: round2(buffer),
    tier,
    emergencyCapped,
  };
}
