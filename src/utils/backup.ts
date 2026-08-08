import type { WeekRecord } from '../db/db';
import { weekIncomeTotal } from '../engine';

/** Trigger a client-side file download (no server involved). */
export function downloadFile(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Read a File as text (for JSON import). */
export function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

/** Build a CSV of weekly income and allocations. */
export function weeksToCSV(weeks: WeekRecord[]): string {
  const header = ['week', 'startDate', 'income', 'living', 'emergency', 'priority', 'priorityGoal', 'buffer', 'notes'];
  const rows = [...weeks]
    .sort((a, b) => a.weekNo - b.weekNo)
    .map((w) => [
      w.weekNo,
      w.startDate,
      weekIncomeTotal(w.incomeEntries),
      w.actualAllocation.living,
      w.actualAllocation.emergency,
      w.actualAllocation.priority,
      w.priorityGoalId ?? '',
      w.actualAllocation.buffer,
      `"${(w.notes ?? '').replace(/"/g, '""')}"`,
    ].join(','));
  return [header.join(','), ...rows].join('\n');
}

/** Best-effort on-device storage estimate (bytes used, quota). */
export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
