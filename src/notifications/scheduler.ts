import * as Notifications from 'expo-notifications';

import type { AppSettings, DoseLogEntry, Occurrence, Person } from '../domain/types';
import {
  MAX_SCHEDULED_NOTIFICATIONS,
  logIndex,
  occurrenceKey,
  upcomingOccurrences,
} from '../domain/schedule';
import { addDaysToKey, dateKeyOf } from '../domain/time';
import { formLabel, formatTimeLabel, t } from '../i18n/strings';
import { listLogForRange, listMedications, listPeople } from '../db/db';
import { DOSE_CATEGORY_ID, DOSE_CHANNEL_ID } from './setup';

export interface PlannedNotification {
  occurrence: Occurrence;
  fireAt: Date;
  kind: 'dose' | 'snooze';
}

/**
 * Everything the app should have pending right now: doses with no recorded
 * action, plus doses whose snooze has not expired yet.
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

function notificationContent(args: {
  plan: PlannedNotification;
  person?: Person;
  settings: AppSettings;
}): Notifications.NotificationContentInput {
  const { plan, person, settings } = args;
  const { occurrence, fireAt, kind } = plan;
  const lang = settings.lang;
  const time = formatTimeLabel(occurrence.timeKey, lang);
  const personName = person?.name ?? '';

  const title =
    kind === 'snooze'
      ? t(lang, 'snoozeNotificationTitle', { med: occurrence.medName })
      : t(lang, 'notificationTitle', { person: personName, med: occurrence.medName });

  const doseText = occurrence.dose?.trim()
    ? occurrence.dose.trim()
    : formLabel(lang, occurrence.form);
  const body =
    kind === 'snooze'
      ? t(lang, 'notificationBody', { dose: doseText, time })
      : t(lang, 'notificationBody', { dose: doseText, time });

  return {
    title,
    body,
    sound: 'default',
    categoryIdentifier: DOSE_CATEGORY_ID,
    data: {
      kind,
      occurrenceKey: occurrence.key,
      personId: occurrence.personId,
      medicationId: occurrence.medicationId,
      medName: occurrence.medName,
      dose: occurrence.dose,
      form: occurrence.form,
      dateKey: occurrence.dateKey,
      timeKey: occurrence.timeKey,
      scheduledAt: occurrence.scheduledAt,
      fireAt: fireAt.toISOString(),
    },
  };
}

export async function scheduleFromPlan(args: {
  plan: readonly PlannedNotification[];
  people: readonly Person[];
  settings: AppSettings;
}): Promise<number> {
  const { plan, people, settings } = args;
  const byId = new Map(people.map((person) => [person.id, person]));
  let scheduled = 0;
  for (const item of plan) {
    if (item.fireAt.getTime() <= Date.now()) continue;
    try {
      await Notifications.scheduleNotificationAsync({
        content: notificationContent({ plan: item, person: byId.get(item.occurrence.personId), settings }),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.fireAt,
          channelId: DOSE_CHANNEL_ID,
        },
      });
      scheduled += 1;
    } catch {
      // One bad trigger must not stop the rest of the day's reminders.
    }
  }
  return scheduled;
}

/**
 * Rebuilds every pending reminder from the database. The dose log is the only
 * source of truth, so this is idempotent and safe to run on every foreground.
 */
export async function refreshScheduledNotifications(
  settings: AppSettings,
  now: Date = new Date(),
): Promise<number> {
  const [people, meds] = await Promise.all([listPeople(), listMedications()]);
  const todayKey = dateKeyOf(now);
  const log = await listLogForRange(todayKey, addDaysToKey(todayKey, settings.windowDays + 1));
  const occurrences = upcomingOccurrences(meds, now, settings.windowDays, MAX_SCHEDULED_NOTIFICATIONS);
  const plan = planNotifications({ occurrences, log, now });
  await Notifications.cancelAllScheduledNotificationsAsync();
  return scheduleFromPlan({ plan, people, settings });
}

export async function scheduleSnoozeReminder(args: {
  occurrence: Occurrence;
  person: Person | undefined;
  settings: AppSettings;
  fireAt: Date;
}): Promise<void> {
  const { occurrence, person, settings, fireAt } = args;
  if (fireAt.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    content: notificationContent({
      plan: { occurrence, fireAt, kind: 'snooze' },
      person,
      settings,
    }),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: DOSE_CHANNEL_ID,
    },
  });
}

export async function pendingNotificationCount(): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.length;
}

export async function sendTestNotification(lang: AppSettings['lang']): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: t(lang, 'testNotificationTitle'),
      body: t(lang, 'testNotificationBody'),
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: DOSE_CHANNEL_ID,
    },
  });
}

export function occurrenceFromNotificationData(
  data: Record<string, unknown>,
): Occurrence | null {
  const medicationId = typeof data.medicationId === 'string' ? data.medicationId : '';
  const personId = typeof data.personId === 'string' ? data.personId : '';
  const scheduledAt = typeof data.scheduledAt === 'string' ? data.scheduledAt : '';
  const dateKey = typeof data.dateKey === 'string' ? data.dateKey : '';
  const timeKey = typeof data.timeKey === 'string' ? data.timeKey : '';
  if (!medicationId || !personId || !scheduledAt) return null;
  return {
    key: occurrenceKey(medicationId, scheduledAt),
    medicationId,
    personId,
    medName: typeof data.medName === 'string' ? data.medName : '',
    dose: typeof data.dose === 'string' ? data.dose : '',
    form: (typeof data.form === 'string' ? data.form : 'tablet') as Occurrence['form'],
    dateKey,
    timeKey,
    scheduledAt,
  };
}
