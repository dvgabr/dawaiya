import * as Notifications from 'expo-notifications';

import type { AppSettings, DoseSource, DoseStatus, Occurrence } from '../domain/types';
import { snoozeUntilFrom } from '../domain/schedule';
import { clearDoseAction, listPeople, recordDoseAction } from '../db/db';
import {
  ACTION_SKIP,
  ACTION_SNOOZE,
  ACTION_TAKEN,
} from './setup';
import {
  occurrenceFromNotificationData,
  refreshScheduledNotifications,
  scheduleSnoozeReminder,
} from './scheduler';
import { notifyStockChange } from './stock';

/**
 * Takes every notification for one dose out of the tray: the one that was
 * answered plus any earlier reminder or follow-up still sitting there for the
 * same occurrence. Matching on the dose data (not just the tapped identifier)
 * also covers the case where the press arrives without a notification id.
 */
export async function dismissNotificationsForOccurrence(
  occurrence: Occurrence,
  identifier?: string,
): Promise<void> {
  const ids = new Set<string>();
  if (identifier) ids.add(identifier);
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const notification of presented) {
      const data = notification.request.content.data as Record<string, unknown> | undefined;
      const shown = data ? occurrenceFromNotificationData(data) : null;
      if (shown?.key === occurrence.key) ids.add(notification.request.identifier);
    }
  } catch {
    // Fall back to the identifier from the press when the tray cannot be read.
  }
  for (const id of ids) {
    try {
      await Notifications.dismissNotificationAsync(id);
    } catch {
      // The action is recorded either way; a tray that refuses to clear is not
      // a reason to fail the press.
    }
  }
}

export interface ActionOutcome {
  handled: boolean;
  status?: DoseStatus;
  occurrence?: Occurrence;
  scheduled?: number;
}

export function actionToStatus(actionIdentifier: string): DoseStatus | null {
  if (actionIdentifier === ACTION_TAKEN) return 'taken';
  if (actionIdentifier === ACTION_SKIP) return 'skipped';
  if (actionIdentifier === ACTION_SNOOZE) return 'snoozed';
  return null;
}

/**
 * Applies a notification button press. Used both by the live response listener
 * and by the cold-start path, so a press that launched the app is recorded too.
 */
export async function applyDoseAction(args: {
  actionIdentifier: string;
  data: Record<string, unknown> | null | undefined;
  /** The identifier of the notification that was pressed, from the response. */
  notificationId?: string;
  settings: AppSettings;
  source?: DoseSource;
  now?: Date;
}): Promise<ActionOutcome> {
  const { actionIdentifier, data, settings } = args;
  const status = actionToStatus(actionIdentifier);
  if (!status || !data) return { handled: false };
  const occurrence = occurrenceFromNotificationData(data);
  if (!occurrence) return { handled: false };

  const now = args.now ?? new Date();
  const source: DoseSource = args.source ?? 'notification';
  const snoozeUntil = status === 'snoozed' ? snoozeUntilFrom(now, settings.snoozeMinutes) : null;

  const result = await recordDoseAction({ occurrence, status, source, now, snoozeUntil });
  if (status === 'taken') {
    // The dose is already recorded; the reminder about the stock rides along.
    await notifyStockChange({
      medicationId: occurrence.medicationId,
      stockBefore: result.stockBefore,
      stockAfter: result.stockAfter,
      lang: settings.lang,
    });
  }

  // The press has to be visible on the notification itself, and at once: every
  // reminder for the answered dose leaves the tray before anything is
  // re-planned. A snooze still leaves the new reminder at the new time, because
  // that one is built from the log by the refresh below, so there is never a
  // moment with two notifications for the same dose.
  await dismissNotificationsForOccurrence(occurrence, args.notificationId);

  const refreshed = await refreshScheduledNotifications(settings, now);

  if (status === 'snoozed' && snoozeUntil) {
    // refreshScheduledNotifications already re-creates the snooze alarm from the
    // log; scheduling here as well would double it, so it is intentionally not done.
    void scheduleSnoozeReminder;
  }

  return { handled: true, status, occurrence, scheduled: refreshed.scheduled };
}

/** Undo from the app: removes the row and re-plans the reminders. */
export async function undoDoseAction(args: {
  occurrence: Occurrence;
  settings: AppSettings;
  now?: Date;
}): Promise<number> {
  const now = args.now ?? new Date();
  await clearDoseAction(args.occurrence);
  const refreshed = await refreshScheduledNotifications(args.settings, now);
  return refreshed.scheduled;
}

export async function personForOccurrence(personId: string) {
  const people = await listPeople();
  return people.find((person) => person.id === personId);
}
