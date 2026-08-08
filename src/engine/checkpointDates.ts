import { addWeeks, parseISO, format } from 'date-fns';
import type { AppConfig } from '../config/types';
import { CHECKPOINT_WEEKS, type CheckpointWeek } from './checkpointEvaluator';

/**
 * The calendar date a given plan week begins on. Week 1 starts on the plan
 * start date; week N starts (N−1) weeks later.
 */
export function weekStartDate(weekNo: number, config: AppConfig): Date {
  return addWeeks(parseISO(config.planStartDate), weekNo - 1);
}

/** Formatted checkpoint dates for the UI, e.g. "Week 4 · 5 Sep 2026". */
export function checkpointDates(config: AppConfig): { week: CheckpointWeek; date: Date; label: string }[] {
  return CHECKPOINT_WEEKS.map((week) => {
    const date = weekStartDate(week, config);
    return { week, date, label: format(date, 'd MMM yyyy') };
  });
}

/**
 * Which plan week a date falls in (1-based). Returns 1 before the plan starts
 * and is clamped to planWeeks at the end.
 */
export function currentWeekNo(config: AppConfig, now: Date = new Date()): number {
  const start = parseISO(config.planStartDate);
  const ms = now.getTime() - start.getTime();
  const week = Math.floor(ms / (7 * 24 * 60 * 60 * 1000)) + 1;
  if (week < 1) return 1;
  if (week > config.planWeeks) return config.planWeeks;
  return week;
}

/** The next checkpoint at or after the current week, if any. */
export function nextCheckpoint(config: AppConfig, now: Date = new Date()) {
  const wk = currentWeekNo(config, now);
  const upcoming = checkpointDates(config).find((c) => c.week >= wk);
  return upcoming ?? null;
}

/** Runway in weeks = liquid cash ÷ weekly living budget. */
export function runwayWeeks(liquidCash: number, config: AppConfig): number {
  if (config.weeklyLivingBudget <= 0) return 0;
  return Math.round((liquidCash / config.weeklyLivingBudget) * 10) / 10;
}
