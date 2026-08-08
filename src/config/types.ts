// ---------------------------------------------------------------------------
// RUNWAY 21 — Domain & configuration types
//
// Everything the financial engine needs is described here. The engine is a
// pure, framework-free module driven entirely by an `AppConfig` object, so
// there are no magic numbers in the UI: change a rule by changing the config.
// ---------------------------------------------------------------------------

export type GoalId = 'apartment' | 'business' | 'car';

/** Which variant of a goal the user is committing to. */
export type GoalMode = 'full' | 'lean' | 'alt';

/** Lifecycle of a savings goal. */
export type GoalStatus = 'active' | 'funded' | 'secured' | 'skipped';

/** Income classification driving the weekly waterfall. */
export type IncomeTier = 'defensive' | 'normal' | 'windfall';

/** A single allocation split per the weekly waterfall. */
export interface Allocation {
  living: number;
  emergency: number;
  priority: number;
  buffer: number;
}

export interface EmergencyConfig {
  /** Starting balance for a brand-new plan. */
  current: number;
  /** First safety milestone. */
  starter: number;
  /** Main emergency-fund target. */
  target: number;
  /** Ideal cushion to have before buying a car. */
  idealBeforeCar: number;
}

export interface GoalConfig {
  id: GoalId;
  /** Human label (filled from defaults, editable in Settings). */
  name: string;
  /** Full-plan target. */
  target: number;
  /** Reduced "lean" target (apartment). */
  leanTarget?: number;
  /** Alternative, cheaper target (car). */
  altTarget?: number;
  /** Hard stop-loss cap on spend (business). */
  stopLossCap?: number;
  /** Validation window in weeks (business). */
  validationWeeks?: number;
}

export interface TierConfig {
  /** Income strictly below this is DEFENSIVE. */
  defensiveMax: number;
  /** Income strictly above this is WINDFALL. */
  windfallMin: number;
}

export interface WaterfallRule {
  living: number;
  emergency: number;
  /** Only meaningful for the windfall tier. */
  priorityCap?: number;
}

export interface WaterfallConfig {
  defensive: WaterfallRule;
  normal: WaterfallRule;
  windfall: WaterfallRule;
}

export interface CarGateConfig {
  minEmergency: number;
  carBuffer: number;
  minAvgIncome: number;
  avgWindowWeeks: number;
}

export interface BusinessDefaults {
  pricePerCup: number;
  variableCostPerCup: number;
  targetCupsPerDay: number;
  daysPerWeek: number;
  campusPopulation: number;
}

/** The single source of truth for every rule and default in the app. */
export interface AppConfig {
  currencySymbol: string;
  /** ISO date (yyyy-MM-dd) the plan begins. */
  planStartDate: string;
  planWeeks: number;
  weeklyLivingBudget: number;
  emergency: EmergencyConfig;
  goals: GoalConfig[];
  tiers: TierConfig;
  waterfall: WaterfallConfig;
  carGate: CarGateConfig;
  businessDefaults: BusinessDefaults;
}

/** Presets offered during onboarding; each tweaks goal targets. */
export type PlanPreset = 'aggressive' | 'balanced' | 'defensive';
