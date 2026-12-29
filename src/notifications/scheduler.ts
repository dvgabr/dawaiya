import * as Notifications from 'expo-notifications';

import type { AppSettings, Occurrence, Person } from '../domain/types';
import { MAX_SCHEDULED_NOTIFICATIONS, occurrenceKey, upcomingOccurrences } from '../domain/schedule';
import { coverageEnd, planNotifications, type PlannedNotification } from '../domain/notifyPlan';
import { addDaysToKey, dateKeyOf } from '../domain/time';
import { foodTimingLabel, formLabel, formatTimeLabel, t } from '../i18n/strings';
import { listLogForRange, listMedications, listPeople } from '../db/db';
import { DOSE_CATEGORY_ID, DOSE_CHANNEL_ID } from './setup';

let foodByMed = new Map<string, string | null>();

export function setFoodTimingIndex(index: Map<string, string | null>): void {
  foodByMed = index;
}

function foodTimingFor(medicationId: string): string | null {
  return foodByMed.get(medicationId) ?? null;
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
  const food = foodTimingLabel(lang, foodTimingFor(occurrence.medicationId));
  const baseBody = t(lang, 'notificationBody', { dose: doseText, time });
  const body = food ? `${baseBody} · ${food}` : baseBody;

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
export interface RefreshResult {
  scheduled: number;
  coverage: Date | null;
}

export async function refreshScheduledNotifications(
  settings: AppSettings,
  now: Date = new Date(),
): Promise<RefreshResult> {
  const [people, meds] = await Promise.all([listPeople(), listMedications()]);
  const todayKey = dateKeyOf(now);
  const log = await listLogForRange(todayKey, addDaysToKey(todayKey, settings.windowDays + 1));
  setFoodTimingIndex(new Map(meds.map((med) => [med.id, med.foodTiming ?? null])));
  const occurrences = upcomingOccurrences(meds, now, settings.windowDays, MAX_SCHEDULED_NOTIFICATIONS);
  const plan = planNotifications({ occurrences, log, now });
  await Notifications.cancelAllScheduledNotificationsAsync();
  const scheduled = await scheduleFromPlan({ plan, people, settings });
  return { scheduled, coverage: coverageEnd(plan) };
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
