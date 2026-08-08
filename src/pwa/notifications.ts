import type { AppConfig } from '../config/types';
import { checkpointDates } from '../engine';

// ---------------------------------------------------------------------------
// Local notifications (§8). Uses the Notification API where supported; degrades
// gracefully where it isn't (notably iOS Safari outside an installed PWA).
// Everything here is local — there are no push servers.
// ---------------------------------------------------------------------------

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

function show(title: string, body: string) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' });
  } catch {
    /* no-op — some platforms require the ServiceWorkerRegistration API */
  }
}

const LAST_REMINDER_KEY = 'runway21:lastReminder';
const LAST_CHECKPOINT_KEY = 'runway21:lastCheckpointAlert';

/**
 * Lightweight in-app scheduler. Because we can't run background timers offline,
 * we check on each app open whether a reminder or checkpoint alert is due today
 * and fire it at most once per day. This keeps everything local and reliable.
 */
export function runLocalReminderCheck(
  config: AppConfig,
  opts: { enabled: boolean; reminderDay: number },
) {
  if (!opts.enabled || !notificationsSupported() || Notification.permission !== 'granted') return;
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);

  // Weekly check-in reminder on the configured weekday.
  if (now.getDay() === opts.reminderDay && localStorage.getItem(LAST_REMINDER_KEY) !== todayKey) {
    show('Runway 21 · Weekly check-in', "Log this week's income and confirm your plan — it takes under a minute.");
    localStorage.setItem(LAST_REMINDER_KEY, todayKey);
  }

  // Checkpoint-date alerts.
  const dueCheckpoint = checkpointDates(config).find(
    (c) => c.date.toISOString().slice(0, 10) === todayKey,
  );
  if (dueCheckpoint && localStorage.getItem(LAST_CHECKPOINT_KEY) !== todayKey) {
    show(`Runway 21 · Week ${dueCheckpoint.week} checkpoint`, 'A plan checkpoint is due today. Review your progress.');
    localStorage.setItem(LAST_CHECKPOINT_KEY, todayKey);
  }
}
