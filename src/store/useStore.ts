import { create } from 'zustand';
import type { AppConfig, GoalId, GoalMode, PlanPreset } from '../config/types';
import { DEFAULT_CONFIG, PRESET_MODES, cloneConfig } from '../config/defaultConfig';
import {
  db,
  type WeekRecord,
  type GoalRecord,
  type EmergencyFundRecord,
  type BusinessLogRecord,
  type BusinessSpendRecord,
  type CheckpointRecord,
  type SettingsRecord,
  type IncomeEntry,
} from '../db/db';
import { deriveState, type DerivedState, type RawState } from './selectors';

const EMPTY_EMERGENCY: EmergencyFundRecord = { id: 'main', balance: 500, history: [] };

const DEFAULT_SETTINGS: Omit<SettingsRecord, 'config'> = {
  id: 'config',
  onboarded: false,
  darkMode: false,
  notificationsEnabled: false,
  reminderDay: 0, // Sunday
  reminderTime: '18:00',
};

function initialGoals(config: AppConfig, modes: Record<string, GoalMode>): GoalRecord[] {
  return config.goals.map((g) => ({
    id: g.id,
    name: g.name,
    target: g.target,
    saved: 0,
    mode: modes[g.id] ?? 'full',
    status: 'active',
    securedFlag: false,
    ledger: [],
  }));
}

export interface StoreState {
  loaded: boolean;
  onboarded: boolean;
  darkMode: boolean;
  notificationsEnabled: boolean;
  reminderDay: number;
  reminderTime: string;
  config: AppConfig;

  weeks: WeekRecord[];
  goals: GoalRecord[];
  emergencyFund: EmergencyFundRecord;
  businessLog: BusinessLogRecord[];
  businessSpend: BusinessSpendRecord[];
  checkpoints: CheckpointRecord[];

  // Actions
  init: () => Promise<void>;
  completeOnboarding: (opts: {
    config: AppConfig;
    preset: PlanPreset;
    emergencyStart: number;
  }) => Promise<void>;
  saveWeek: (week: WeekRecord) => Promise<void>;
  updateGoal: (id: GoalId, patch: Partial<GoalRecord>) => Promise<void>;
  contributeToGoal: (id: GoalId, amount: number, note?: string) => Promise<void>;
  adjustEmergency: (amount: number, note?: string) => Promise<void>;
  addBusinessLog: (entry: Omit<BusinessLogRecord, 'id'>) => Promise<void>;
  deleteBusinessLog: (id: number) => Promise<void>;
  addBusinessSpend: (entry: Omit<BusinessSpendRecord, 'id'>) => Promise<void>;
  deleteBusinessSpend: (id: number) => Promise<void>;
  setAttestation: (week: number, key: string, value: boolean) => Promise<void>;
  updateConfig: (patch: Partial<AppConfig>) => Promise<void>;
  setDarkMode: (v: boolean) => Promise<void>;
  setNotifications: (opts: { enabled?: boolean; day?: number; time?: string }) => Promise<void>;
  exportJSON: () => Promise<string>;
  importJSON: (json: string) => Promise<void>;
  resetAll: () => Promise<void>;

  derived: () => DerivedState;
}

function raw(state: StoreState): RawState {
  return {
    weeks: state.weeks,
    goals: state.goals,
    emergencyFund: state.emergencyFund,
    businessLog: state.businessLog,
    businessSpend: state.businessSpend,
    checkpoints: state.checkpoints,
    config: state.config,
  };
}

async function persistSettings(get: () => StoreState) {
  const s = get();
  const rec: SettingsRecord = {
    id: 'config',
    config: s.config,
    onboarded: s.onboarded,
    darkMode: s.darkMode,
    notificationsEnabled: s.notificationsEnabled,
    reminderDay: s.reminderDay,
    reminderTime: s.reminderTime,
  };
  await db.settings.put(rec);
}

export const useStore = create<StoreState>((set, get) => ({
  loaded: false,
  onboarded: false,
  darkMode: false,
  notificationsEnabled: false,
  reminderDay: 0,
  reminderTime: '18:00',
  config: cloneConfig(DEFAULT_CONFIG),
  weeks: [],
  goals: [],
  emergencyFund: EMPTY_EMERGENCY,
  businessLog: [],
  businessSpend: [],
  checkpoints: [],

  init: async () => {
    const [settings, weeks, goals, ef, log, spend, checkpoints] = await Promise.all([
      db.settings.get('config'),
      db.weeks.toArray(),
      db.goals.toArray(),
      db.emergencyFund.get('main'),
      db.businessLog.toArray(),
      db.businessSpend.toArray(),
      db.checkpoints.toArray(),
    ]);

    set({
      loaded: true,
      onboarded: settings?.onboarded ?? false,
      darkMode: settings?.darkMode ?? false,
      notificationsEnabled: settings?.notificationsEnabled ?? false,
      reminderDay: settings?.reminderDay ?? 0,
      reminderTime: settings?.reminderTime ?? '18:00',
      config: settings?.config ?? cloneConfig(DEFAULT_CONFIG),
      weeks: weeks.sort((a, b) => a.weekNo - b.weekNo),
      goals,
      emergencyFund: ef ?? EMPTY_EMERGENCY,
      businessLog: log,
      businessSpend: spend,
      checkpoints,
    });
  },

  completeOnboarding: async ({ config, preset, emergencyStart }) => {
    const cfg = cloneConfig(config);
    cfg.emergency.current = emergencyStart;
    const goals = initialGoals(cfg, PRESET_MODES[preset]);
    const ef: EmergencyFundRecord = { id: 'main', balance: emergencyStart, history: [] };

    await db.transaction('rw', db.settings, db.goals, db.emergencyFund, async () => {
      await db.goals.clear();
      await db.goals.bulkPut(goals);
      await db.emergencyFund.put(ef);
      await db.settings.put({
        ...DEFAULT_SETTINGS,
        config: cfg,
        onboarded: true,
        darkMode: get().darkMode,
      });
    });

    set({ config: cfg, goals, emergencyFund: ef, onboarded: true });
  },

  saveWeek: async (week) => {
    await db.weeks.put(week);
    const weeks = [...get().weeks.filter((w) => w.weekNo !== week.weekNo), week].sort(
      (a, b) => a.weekNo - b.weekNo,
    );
    set({ weeks });
  },

  updateGoal: async (id, patch) => {
    const goals = get().goals.map((g) => (g.id === id ? { ...g, ...patch } : g));
    const updated = goals.find((g) => g.id === id)!;
    await db.goals.put(updated);
    set({ goals });
  },

  contributeToGoal: async (id, amount, note) => {
    const goals = get().goals.map((g) =>
      g.id === id
        ? { ...g, ledger: [...g.ledger, { date: new Date().toISOString().slice(0, 10), amount, note }] }
        : g,
    );
    await db.goals.put(goals.find((g) => g.id === id)!);
    set({ goals });
  },

  adjustEmergency: async (amount, note) => {
    const ef = get().emergencyFund;
    const next: EmergencyFundRecord = {
      ...ef,
      history: [...ef.history, { date: new Date().toISOString().slice(0, 10), amount, note }],
    };
    await db.emergencyFund.put(next);
    set({ emergencyFund: next });
  },

  addBusinessLog: async (entry) => {
    const id = await db.businessLog.add(entry as BusinessLogRecord);
    set({ businessLog: [...get().businessLog, { ...entry, id: id as number }] });
  },

  deleteBusinessLog: async (id) => {
    await db.businessLog.delete(id);
    set({ businessLog: get().businessLog.filter((l) => l.id !== id) });
  },

  addBusinessSpend: async (entry) => {
    const id = await db.businessSpend.add(entry as BusinessSpendRecord);
    set({ businessSpend: [...get().businessSpend, { ...entry, id: id as number }] });
  },

  deleteBusinessSpend: async (id) => {
    await db.businessSpend.delete(id);
    set({ businessSpend: get().businessSpend.filter((l) => l.id !== id) });
  },

  setAttestation: async (week, key, value) => {
    const existing = get().checkpoints.find((c) => c.week === week);
    const rec: CheckpointRecord = existing
      ? { ...existing, attestations: { ...existing.attestations, [key]: value } }
      : { week, results: {}, attestations: { [key]: value } };
    await db.checkpoints.put(rec);
    const checkpoints = [...get().checkpoints.filter((c) => c.week !== week), rec];
    set({ checkpoints });
  },

  updateConfig: async (patch) => {
    const config = { ...get().config, ...patch };
    set({ config });
    await persistSettings(get);
  },

  setDarkMode: async (v) => {
    set({ darkMode: v });
    await persistSettings(get);
  },

  setNotifications: async ({ enabled, day, time }) => {
    set({
      notificationsEnabled: enabled ?? get().notificationsEnabled,
      reminderDay: day ?? get().reminderDay,
      reminderTime: time ?? get().reminderTime,
    });
    await persistSettings(get);
  },

  exportJSON: async () => {
    const s = get();
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: {
        onboarded: s.onboarded,
        darkMode: s.darkMode,
        notificationsEnabled: s.notificationsEnabled,
        reminderDay: s.reminderDay,
        reminderTime: s.reminderTime,
        config: s.config,
      },
      weeks: s.weeks,
      goals: s.goals,
      emergencyFund: s.emergencyFund,
      businessLog: s.businessLog,
      businessSpend: s.businessSpend,
      checkpoints: s.checkpoints,
    };
    return JSON.stringify(backup, null, 2);
  },

  importJSON: async (json) => {
    const data = JSON.parse(json);
    if (!data || typeof data !== 'object' || !data.settings?.config) {
      throw new Error('Not a valid Runway 21 backup file.');
    }
    await db.transaction(
      'rw',
      [db.settings, db.weeks, db.goals, db.emergencyFund, db.businessLog, db.businessSpend, db.checkpoints],
      async () => {
        await Promise.all([
          db.weeks.clear(),
          db.goals.clear(),
          db.emergencyFund.clear(),
          db.businessLog.clear(),
          db.businessSpend.clear(),
          db.checkpoints.clear(),
        ]);
        await db.settings.put({ id: 'config', ...data.settings });
        if (data.weeks?.length) await db.weeks.bulkPut(data.weeks);
        if (data.goals?.length) await db.goals.bulkPut(data.goals);
        if (data.emergencyFund) await db.emergencyFund.put(data.emergencyFund);
        if (data.businessLog?.length) await db.businessLog.bulkPut(data.businessLog);
        if (data.businessSpend?.length) await db.businessSpend.bulkPut(data.businessSpend);
        if (data.checkpoints?.length) await db.checkpoints.bulkPut(data.checkpoints);
      },
    );
    await get().init();
  },

  resetAll: async () => {
    await db.delete();
    await db.open();
    set({
      loaded: true,
      onboarded: false,
      darkMode: get().darkMode,
      config: cloneConfig(DEFAULT_CONFIG),
      weeks: [],
      goals: [],
      emergencyFund: EMPTY_EMERGENCY,
      businessLog: [],
      businessSpend: [],
      checkpoints: [],
    });
  },

  derived: () => deriveState(raw(get())),
}));

export type { IncomeEntry };
