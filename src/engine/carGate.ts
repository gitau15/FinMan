import type { AppConfig, GoalMode } from '../config/types';
import { goalTargetForMode } from '../config/defaultConfig';

/** State snapshot the car gate evaluates. Pure inputs — no DB access. */
export interface CarGateState {
  emergencyBalance: number;
  businessLaunched: boolean;
  carSaved: number;
  carMode: GoalMode;
  /** 4-week (config window) moving average of logged income. */
  avgIncome: number;
  /** Manual attestation: "the business is not draining personal cash." */
  businessNotDraining: boolean;
}

export interface GateCriterion {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface CarGateResult {
  criteria: GateCriterion[];
  pass: boolean;
  /** How many criteria passed. */
  passed: number;
  total: number;
  /** Amount required in the car fund (active target incl. buffer). */
  carRequired: number;
  /** "dec" if car fund ≥ Dec-path threshold, else "april". */
  recommendation: 'dec' | 'april';
}

/** Car fund threshold that unlocks the "December path" (§ checkpoint W16). */
export const DEC_PATH_MIN = 6500;

/**
 * carGate — §5.4. Live pass/fail across the five conditions that must all hold
 * before buying a car:
 *   1. Emergency fund ≥ minEmergency (2,000)
 *   2. Business launched / funded
 *   3. Car fund ≥ purchase + buffer (the active car target, which already
 *      bakes in the 1,000 buffer)
 *   4. 4-week average income ≥ minAvgIncome (750)
 *   5. Manual attestation that the business isn't draining personal cash
 */
export function carGate(state: CarGateState, config: AppConfig): CarGateResult {
  const car = config.goals.find((g) => g.id === 'car')!;
  const carRequired = goalTargetForMode(car, state.carMode);
  const { minEmergency, minAvgIncome } = config.carGate;
  const sym = config.currencySymbol;

  const criteria: GateCriterion[] = [
    {
      id: 'emergency',
      label: `Emergency fund ≥ ${sym}${minEmergency.toLocaleString()}`,
      pass: state.emergencyBalance >= minEmergency,
      detail: `Have ${sym}${state.emergencyBalance.toLocaleString()}`,
    },
    {
      id: 'business',
      label: 'Business launched / funded',
      pass: state.businessLaunched,
      detail: state.businessLaunched ? 'Launched' : 'Not yet launched',
    },
    {
      id: 'carFund',
      label: `Car fund ≥ ${sym}${carRequired.toLocaleString()} (price + buffer)`,
      pass: state.carSaved >= carRequired,
      detail: `Have ${sym}${state.carSaved.toLocaleString()}`,
    },
    {
      id: 'avgIncome',
      label: `4-week avg income ≥ ${sym}${minAvgIncome.toLocaleString()}`,
      pass: state.avgIncome >= minAvgIncome,
      detail: `Avg ${sym}${Math.round(state.avgIncome).toLocaleString()}`,
    },
    {
      id: 'attestation',
      label: 'Business not draining personal cash',
      pass: state.businessNotDraining,
      detail: state.businessNotDraining ? 'Attested' : 'Not attested',
    },
  ];

  const passed = criteria.filter((c) => c.pass).length;
  return {
    criteria,
    pass: passed === criteria.length,
    passed,
    total: criteria.length,
    carRequired,
    recommendation: state.carSaved >= DEC_PATH_MIN ? 'dec' : 'april',
  };
}
