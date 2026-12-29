import type { DoseLogEntry, Occurrence } from './types';
import { MAX_SCHEDULED_NOTIFICATIONS, logIndex } from './schedule';

export interface PlannedNotification {
  occurrence: Occurrence;
  fireAt: Date;
  kind: 'dose' | 'snooze' | 'followup';
}

/**
 * How long after a dose went unrecorded the app sends one more nudge. It is a
 * second notification, not a replacement: the reminder still arrives on time.
 */
export const FOLLOW_UP_MINUTES = 30;

/**
 * Everything the app should have pending right now: doses with no recorded
 * action, plus doses whose snooze has not expired yet, oldest first.
 */
export function planNotifications(args: {
  occurrences: readonly Occurrence[];
  log: readonly DoseLogEntry[];
  now: Date;
  limit?: number;
}): PlannedNotification[] {
  const { occurrences, log, now } = args;
  const limit = args.limit ?? MAX_SCHEDULED_NOTIFICATIONS;
  const index = logIndex(log);
  const planned: PlannedNotification[] = [];

  for (const occurrence of occurrences) {
    const entry = index.get(occurrence.key);
    const scheduled = new Date(occurrence.scheduledAt);
    if (!entry) {
      if (scheduled.getTime() > now.getTime()) {
        planned.push({ occurrence, fireAt: scheduled, kind: 'dose' });
      }
      // One nudge only: the plan is rebuilt from the log every time, and a
      // follow-up that already fired is in the past, so it is never repeated.
      const followUp = new Date(scheduled.getTime() + FOLLOW_UP_MINUTES * 60_000);
      if (followUp.getTime() > now.getTime()) {
        planned.push({ occurrence, fireAt: followUp, kind: 'followup' });
      }
      continue;
    }
    if (entry.status === 'snoozed' && entry.snoozeUntil) {
      const until = new Date(entry.snoozeUntil);
      if (until.getTime() > now.getTime() + 5_000) {
        planned.push({ occurrence, fireAt: until, kind: 'snooze' });
      }
    }
  }

  planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return planned.slice(0, Math.max(0, limit));
}

/** The last instant the current plan actually covers, or null when empty. */
export function coverageEnd(plan: readonly PlannedNotification[]): Date | null {
  if (plan.length === 0) return null;
  return plan.reduce<Date>(
    (latest, item) => (item.fireAt.getTime() > latest.getTime() ? item.fireAt : latest),
    plan[0].fireAt,
  );
}
