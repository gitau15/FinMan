import Dexie, { type Table } from 'dexie';
import type { AppConfig, GoalId, GoalMode, GoalStatus } from '../config/types';

// ---------------------------------------------------------------------------
// Dexie (IndexedDB) persistence — §6. Everything lives on-device; there is no
// backend. The schema is versioned so future migrations are non-destructive.
// ---------------------------------------------------------------------------

export interface IncomeEntry {
  id: string;
  amount: number;
  source?: string;
}

export interface WeekRecord {
  weekNo: number; // primary key
  startDate: string; // ISO yyyy-MM-dd
  incomeEntries: IncomeEntry[];
  actualAllocation: {
    living: number;
    emergency: number;
    priority: number;
    buffer: number;
  };
  /** Which goal the priority allocation was applied to. */
  priorityGoalId: GoalId | null;
  notes: string;
  /** True once the user has confirmed the check-in for this week. */
  confirmed: boolean;
}

export interface GoalRecord {
  id: GoalId; // primary key
  name: string;
  target: number;
  saved: number;
  mode: GoalMode;
  status: GoalStatus;
  securedFlag: boolean;
  /** Manual contribution ledger, most-recent first appended. */
  ledger: { date: string; amount: number; note?: string }[];
}

export interface EmergencyFundRecord {
  id: 'main'; // singleton
  balance: number;
  history: { date: string; amount: number; note?: string }[];
}

export interface BusinessLogRecord {
  id?: number;
  date: string;
  cupsMade: number;
  cupsSold: number;
  revenue: number;
  costs: number;
  notes?: string;
}

export interface BusinessSpendRecord {
  id?: number;
  date: string;
  item: string;
  amount: number;
}

export interface CheckpointRecord {
  week: number; // primary key
  results: Record<string, boolean>;
  attestations: Record<string, boolean>;
}

export interface SettingsRecord {
  id: 'config'; // singleton
  config: AppConfig;
  /** Whether onboarding has been completed. */
  onboarded: boolean;
  /** UI prefs kept alongside the plan config. */
  darkMode: boolean;
  notificationsEnabled: boolean;
  reminderDay: number; // 0-6 (Sun-Sat)
  reminderTime: string; // "HH:mm"
}

export class RunwayDatabase extends Dexie {
  weeks!: Table<WeekRecord, number>;
  goals!: Table<GoalRecord, string>;
  emergencyFund!: Table<EmergencyFundRecord, string>;
  businessLog!: Table<BusinessLogRecord, number>;
  businessSpend!: Table<BusinessSpendRecord, number>;
  checkpoints!: Table<CheckpointRecord, number>;
  settings!: Table<SettingsRecord, string>;

  constructor() {
    super('Runway21DB');
    this.version(1).stores({
      weeks: 'weekNo, startDate',
      goals: 'id, status',
      emergencyFund: 'id',
      businessLog: '++id, date',
      businessSpend: '++id, date',
      checkpoints: 'week',
      settings: 'id',
    });
  }
}

export const db = new RunwayDatabase();
