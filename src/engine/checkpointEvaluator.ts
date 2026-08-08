import type { AppConfig } from '../config/types';
import type { CarGateResult } from './carGate';

export type CheckpointStatus = 'PASS' | 'AT_RISK' | 'FAIL';

/** The set of checkpoint weeks (§5.3). */
export const CHECKPOINT_WEEKS = [4, 8, 12, 16, 21] as const;
export type CheckpointWeek = (typeof CHECKPOINT_WEEKS)[number];

export interface CriterionResult {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface CheckpointResult {
  week: CheckpointWeek;
  status: CheckpointStatus;
  criteria: CriterionResult[];
  /** Plain-language remediation shown when not PASS. */
  remediation: string;
  /** For W16: which path the car fund puts the user on. */
  path?: 'dec' | 'april';
}

/** Everything a checkpoint may inspect. Pure inputs. */
export interface CheckpointData {
  apartmentSaved: number;
  apartmentTarget: number;
  apartmentSecured: boolean;
  emergencyBalance: number;
  businessSaved: number;
  businessTarget: number;
  businessLaunched: boolean;
  /** Distinct weeks with at least one business sales log. */
  businessLogWeeks: number;
  carSaved: number;
  /** Live car-gate result, used at W21. */
  carGate: CarGateResult;
}

/** Roll individual criteria into an overall status. */
function rollUp(criteria: CriterionResult[]): CheckpointStatus {
  const passed = criteria.filter((c) => c.pass).length;
  if (passed === criteria.length) return 'PASS';
  if (passed === 0) return 'FAIL';
  return 'AT_RISK';
}

/**
 * checkpointEvaluator — §5.3. Evaluate the milestone criteria for a given
 * checkpoint week against a data snapshot.
 */
export function checkpointEvaluator(
  week: CheckpointWeek,
  data: CheckpointData,
  config: AppConfig,
): CheckpointResult {
  const sym = config.currencySymbol;
  const money = (n: number) => `${sym}${Math.round(n).toLocaleString()}`;

  switch (week) {
    case 4: {
      const criteria: CriterionResult[] = [
        {
          id: 'apartment-half',
          label: 'Apartment fund ≥ 50% of target',
          pass: data.apartmentSaved >= data.apartmentTarget * 0.5,
          detail: `${money(data.apartmentSaved)} / ${money(data.apartmentTarget)}`,
        },
        {
          id: 'emergency-grown',
          label: `Emergency fund > ${money(500)}`,
          pass: data.emergencyBalance > 500,
          detail: money(data.emergencyBalance),
        },
      ];
      return {
        week,
        status: rollUp(criteria),
        criteria,
        remediation: 'Apartment savings are behind. Delay the move 2–4 weeks or switch to the lean apartment target.',
      };
    }

    case 8: {
      const criteria: CriterionResult[] = [
        {
          id: 'apartment-funded',
          label: 'Apartment funded or secured',
          pass: data.apartmentSecured || data.apartmentSaved >= data.apartmentTarget,
          detail: data.apartmentSecured ? 'Secured' : `${money(data.apartmentSaved)} / ${money(data.apartmentTarget)}`,
        },
        {
          id: 'emergency-1k',
          label: `Emergency fund ≥ ${money(1000)}`,
          pass: data.emergencyBalance >= 1000,
          detail: money(data.emergencyBalance),
        },
        {
          id: 'business-half',
          label: 'Business fund ≥ 50% of budget',
          pass: data.businessSaved >= data.businessTarget * 0.5,
          detail: `${money(data.businessSaved)} / ${money(data.businessTarget)}`,
        },
      ];
      return {
        week,
        status: rollUp(criteria),
        criteria,
        remediation: 'Secure the apartment before spending on the business. If income is thin, hold the business launch a week and top up the emergency fund first.',
      };
    }

    case 12: {
      const criteria: CriterionResult[] = [
        {
          id: 'business-launched',
          label: 'Business launched',
          pass: data.businessLaunched,
          detail: data.businessLaunched ? 'Launched' : 'Not launched',
        },
        {
          id: 'emergency-1_5k',
          label: `Emergency fund ≥ ${money(1500)}`,
          pass: data.emergencyBalance >= 1500,
          detail: money(data.emergencyBalance),
        },
        {
          id: 'car-started',
          label: 'Car fund started',
          pass: data.carSaved > 0,
          detail: money(data.carSaved),
        },
        {
          id: 'business-logs',
          label: '≥ 4 weeks of business logs',
          pass: data.businessLogWeeks >= 4,
          detail: `${data.businessLogWeeks} week(s) logged`,
        },
      ];
      return {
        week,
        status: rollUp(criteria),
        criteria,
        remediation: 'The business must be running and logged by now. If unit economics look weak, use the stop-loss and redirect cash to the car fund.',
      };
    }

    case 16: {
      const decPath = data.carSaved >= 6500;
      const criteria: CriterionResult[] = [
        {
          id: 'car-6500',
          label: `Car fund ≥ ${money(6500)} (December path)`,
          pass: decPath,
          detail: money(data.carSaved),
        },
      ];
      return {
        week,
        status: decPath ? 'PASS' : 'AT_RISK',
        criteria,
        path: decPath ? 'dec' : 'april',
        remediation: decPath
          ? 'On track for the December car purchase.'
          : 'Car fund is short for December — plan for the April path and keep the waterfall pointed at the car.',
      };
    }

    case 21: {
      const g = data.carGate;
      const criteria: CriterionResult[] = g.criteria.map((c) => ({
        id: c.id,
        label: c.label,
        pass: c.pass,
        detail: c.detail,
      }));
      return {
        week,
        status: rollUp(criteria),
        criteria,
        path: g.recommendation,
        remediation: g.pass
          ? 'All car-gate conditions met — you can buy.'
          : 'Car gate not cleared. Close the failing conditions before buying, or take the April path and keep building the fund.',
      };
    }
  }
}
