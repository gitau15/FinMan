import type { AppConfig } from '../config/types';
import { goalTargetForMode } from '../config/defaultConfig';
import { round2 } from './money';

export type Verdict = 'AGGRESSIVE_OK' | 'TIGHT' | 'DELAY_OR_DOWNSIZE';

export const VERDICT_LABELS: Record<Verdict, string> = {
  AGGRESSIVE_OK: 'Aggressive OK',
  TIGHT: 'Tight',
  DELAY_OR_DOWNSIZE: 'Delay or downsize',
};

/** Which goals are selected, and at what variant, for a scenario. */
export interface GoalSelection {
  apartment: 'full' | 'lean' | 'off';
  business: 'on' | 'off';
  car: 'full' | 'alt' | 'off';
  /** Whether to include the emergency-fund top-up in the need. */
  emergency: boolean;
}

export const FULL_SELECTION: GoalSelection = {
  apartment: 'full',
  business: 'on',
  car: 'full',
  emergency: true,
};

export const BALANCED_SELECTION: GoalSelection = {
  apartment: 'full',
  business: 'on',
  car: 'alt',
  emergency: true,
};

export interface ScenarioResult {
  /** Sum of selected goal targets + emergency top-up. */
  goalsNeed: number;
  /** goalsNeed + living over the horizon. */
  totalNeed: number;
  /** Money available for goals after living: (avg − living) × weeks. */
  capacity: number;
  /** goalsNeed / weeks + weeklyLivingBudget. */
  requiredWeekly: number;
  /** capacity − goalsNeed. Positive = surplus, negative = shortfall. */
  surplus: number;
  /** Headroom recoverable by downsizing the selected goals. */
  downsizeHeadroom: number;
  verdict: Verdict;
}

function goal(config: AppConfig, id: string) {
  return config.goals.find((g) => g.id === id)!;
}

/**
 * scenarioSimulator — §5.2. Compare saving *capacity* at an average weekly income
 * against the *need* implied by the selected goals, and return a verdict.
 *
 * Capacity = (avgWeekly − living) × weeks.
 * goalsNeed = Σ selected goal targets + emergency top-up (target − current).
 * requiredWeekly = goalsNeed / weeks + living  (equivalently totalNeed / weeks).
 *
 * Reference figures (21 weeks, living 75, full selection, emergency 500→2000):
 *   goalsNeed = 1260 + 2000 + 11000 + 1500 = 15,760 ; totalNeed 17,335 ; req 826
 *   balanced (car alt 8000): goalsNeed 12,760 ; totalNeed 14,335 ; req 683
 *   avg 800 → capacity 15,225 (shortfall 535)   → TIGHT
 *   avg 650 → capacity 12,075 (shortfall 3,685) → DELAY_OR_DOWNSIZE
 *   avg 950 → capacity 18,375 (surplus 2,615)   → AGGRESSIVE_OK
 *
 * Verdict rule: capacity ≥ need → AGGRESSIVE_OK. Otherwise the shortfall is
 * "tight" if downsizing the selected goals could close it (shortfall ≤ headroom),
 * else "delay or downsize". Downsizing car full→alt frees 3,000 and apartment
 * full→lean frees 500, so with both selected the headroom is 3,500 — which puts
 * the 535 shortfall in TIGHT and the 3,685 shortfall in DELAY_OR_DOWNSIZE.
 */
export function scenarioSimulator(
  avgWeekly: number,
  weeks: number,
  selection: GoalSelection,
  config: AppConfig,
): ScenarioResult {
  const apartment = goal(config, 'apartment');
  const business = goal(config, 'business');
  const car = goal(config, 'car');

  let goalsNeed = 0;
  let downsizeHeadroom = 0;

  if (selection.apartment !== 'off') {
    goalsNeed += goalTargetForMode(apartment, selection.apartment);
    if (selection.apartment === 'full' && apartment.leanTarget != null) {
      downsizeHeadroom += apartment.target - apartment.leanTarget;
    }
  }
  if (selection.business === 'on') {
    goalsNeed += business.target;
  }
  if (selection.car !== 'off') {
    goalsNeed += goalTargetForMode(car, selection.car);
    if (selection.car === 'full' && car.altTarget != null) {
      downsizeHeadroom += car.target - car.altTarget;
    }
  }
  if (selection.emergency) {
    goalsNeed += Math.max(0, config.emergency.target - config.emergency.current);
  }

  const living = config.weeklyLivingBudget;
  const capacity = (avgWeekly - living) * weeks;
  const totalNeed = goalsNeed + living * weeks;
  // Round up: you must clear at least this much each week to fund the plan.
  const requiredWeekly = weeks > 0 ? Math.ceil(goalsNeed / weeks + living) : 0;
  const surplus = capacity - goalsNeed;

  let verdict: Verdict;
  if (surplus >= 0) {
    verdict = 'AGGRESSIVE_OK';
  } else if (-surplus <= downsizeHeadroom) {
    verdict = 'TIGHT';
  } else {
    verdict = 'DELAY_OR_DOWNSIZE';
  }

  return {
    goalsNeed: round2(goalsNeed),
    totalNeed: round2(totalNeed),
    capacity: round2(capacity),
    requiredWeekly: round2(requiredWeekly),
    surplus: round2(surplus),
    downsizeHeadroom: round2(downsizeHeadroom),
    verdict,
  };
}
