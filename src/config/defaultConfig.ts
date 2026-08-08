import type { AppConfig, GoalMode, PlanPreset } from './types';

/**
 * Default configuration — §4 of the brief. All values are editable in Settings;
 * the engine reads only from a config object, never from hard-coded constants.
 */
export const DEFAULT_CONFIG: AppConfig = {
  currencySymbol: 'u',
  // Sensible default; onboarding overwrites this with the user's chosen date.
  planStartDate: new Date().toISOString().slice(0, 10),
  planWeeks: 21,
  weeklyLivingBudget: 75,
  emergency: { current: 500, starter: 1000, target: 2000, idealBeforeCar: 2500 },
  goals: [
    { id: 'apartment', name: 'Apartment', target: 1260, leanTarget: 760 },
    { id: 'business', name: 'Business', target: 2000, stopLossCap: 2000, validationWeeks: 8 },
    { id: 'car', name: 'Car', target: 11000, altTarget: 8000 },
  ],
  tiers: { defensiveMax: 600, windfallMin: 900 },
  waterfall: {
    defensive: { living: 75, emergency: 35 },
    normal: { living: 75, emergency: 75 },
    windfall: { living: 75, emergency: 100, priorityCap: 700 },
  },
  carGate: { minEmergency: 2000, carBuffer: 1000, minAvgIncome: 750, avgWindowWeeks: 4 },
  businessDefaults: {
    pricePerCup: 2.0,
    variableCostPerCup: 0.8,
    targetCupsPerDay: 50,
    daysPerWeek: 5,
    campusPopulation: 15000,
  },
};

/**
 * The default goal mode a preset assigns to each goal. Presets adjust which
 * variant of each goal the user commits to (full vs. lean/alt targets).
 */
export const PRESET_MODES: Record<PlanPreset, Record<string, GoalMode>> = {
  // Everything at full target — the most ambitious plan.
  aggressive: { apartment: 'full', business: 'full', car: 'full' },
  // Recommended: full apartment + business, cheaper car target.
  balanced: { apartment: 'full', business: 'full', car: 'alt' },
  // Lean apartment, cheaper car — lowest weekly requirement.
  defensive: { apartment: 'lean', business: 'full', car: 'alt' },
};

export const PRESET_LABELS: Record<PlanPreset, { title: string; blurb: string }> = {
  aggressive: {
    title: 'Aggressive',
    blurb: 'Full apartment, full business budget, full car target. Needs the highest weekly income.',
  },
  balanced: {
    title: 'Balanced',
    blurb: 'Full apartment and business, cheaper car target. The recommended middle path.',
  },
  defensive: {
    title: 'Defensive',
    blurb: 'Lean apartment and cheaper car — the lowest weekly requirement, most forgiving.',
  },
};

/** Deep clone a config so callers never mutate the shared default. */
export function cloneConfig(config: AppConfig): AppConfig {
  return JSON.parse(JSON.stringify(config)) as AppConfig;
}

/** Return the active target for a goal given its selected mode. */
export function goalTargetForMode(
  goal: AppConfig['goals'][number],
  mode: GoalMode,
): number {
  if (mode === 'lean' && goal.leanTarget != null) return goal.leanTarget;
  if (mode === 'alt' && goal.altTarget != null) return goal.altTarget;
  return goal.target;
}
