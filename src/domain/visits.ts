import type { Visit, VisitStatus } from './types';
import { addDaysToKey, combineDateTime, parseTimeKey } from './time';

export const DEFAULT_DAY_BEFORE_HOUR = 20;
export const DEFAULT_DAY_OF_HOUR = 9;

export type AppointmentReminderKind = 'day-before' | 'day-of';

export interface AppointmentReminder {
  visitId: string;
  personId: string;
  kind: AppointmentReminderKind;
  at: Date;
}

export function isClosed(visit: Visit): boolean {
  return visit.status === 'cancelled' || visit.status === 'done';
}

/** An appointment is upcoming while it has a time, is open, and has not started. */
export function isUpcoming(visit: Visit, now: Date): boolean {
  if (!visit.timeKey || isClosed(visit)) return false;
  const at = combineDateTime(visit.dateKey, visit.timeKey);
  return at !== null && at.getTime() > now.getTime();
}

export function sortVisits(visits: readonly Visit[]): Visit[] {
  return [...visits].sort((a, b) => {
    const left = `${a.dateKey} ${a.timeKey ?? '00:00'}`;
    const right = `${b.dateKey} ${b.timeKey ?? '00:00'}`;
    return left < right ? 1 : left > right ? -1 : 0;
  });
}

export function nextAppointment(visits: readonly Visit[], now: Date): Visit | null {
  const upcoming = visits.filter((visit) => isUpcoming(visit, now));
  if (upcoming.length === 0) return null;
  return [...upcoming].sort((a, b) => {
    const left = combineDateTime(a.dateKey, a.timeKey ?? '00:00')?.getTime() ?? 0;
    const right = combineDateTime(b.dateKey, b.timeKey ?? '00:00')?.getTime() ?? 0;
    return left - right;
  })[0];
}

/**
 * Two reminders per appointment: the evening before, and the morning of.
 * The morning one is skipped once the appointment is confirmed or closed.
 */
export function appointmentReminders(
  visit: Visit,
  now: Date,
  options: { dayBeforeHour?: number; dayOfHour?: number } = {},
): AppointmentReminder[] {
  if (!visit.timeKey || isClosed(visit)) return [];
  const startsAt = combineDateTime(visit.dateKey, visit.timeKey);
  if (!startsAt || startsAt.getTime() <= now.getTime()) return [];

  const dayBeforeHour = options.dayBeforeHour ?? DEFAULT_DAY_BEFORE_HOUR;
  const dayOfHour = options.dayOfHour ?? DEFAULT_DAY_OF_HOUR;
  const hourKey = (hour: number) => `${hour < 10 ? `0${hour}` : hour}:00`;

  const reminders: AppointmentReminder[] = [];
  const dayBefore = combineDateTime(addDaysToKey(visit.dateKey, -1), hourKey(dayBeforeHour));
  if (dayBefore && dayBefore.getTime() > now.getTime() && dayBefore.getTime() < startsAt.getTime()) {
    reminders.push({
      visitId: visit.id,
      personId: visit.personId,
      kind: 'day-before',
      at: dayBefore,
    });
  }

  const dayOf = combineDateTime(visit.dateKey, hourKey(dayOfHour));
  const dayOfAllowed = visit.status !== 'confirmed';
  if (
    dayOfAllowed &&
    dayOf &&
    dayOf.getTime() > now.getTime() &&
    dayOf.getTime() < startsAt.getTime()
  ) {
    reminders.push({ visitId: visit.id, personId: visit.personId, kind: 'day-of', at: dayOf });
  }

  return reminders;
}

export function appointmentReminderKey(reminder: AppointmentReminder): string {
  return `${reminder.visitId}|${reminder.kind}|${reminder.at.toISOString()}`;
}

export function allAppointmentReminders(
  visits: readonly Visit[],
  now: Date,
  limit = 40,
): AppointmentReminder[] {
  const reminders = visits.flatMap((visit) => appointmentReminders(visit, now));
  reminders.sort((a, b) => a.at.getTime() - b.at.getTime());
  return reminders.slice(0, Math.max(0, limit));
}

export function appointmentTimeKey(visit: Visit): string | null {
  if (!visit.timeKey) return null;
  return parseTimeKey(visit.timeKey) ? visit.timeKey : null;
}

export const VISIT_STATUS_LABEL_KEYS: Record<VisitStatus, string> = {
  planned: 'visitPlanned',
  confirmed: 'visitConfirmed',
  done: 'visitDone',
  cancelled: 'visitCancelled',
};

export interface VisitGroups {
  /** Open appointments that have not started yet, soonest first. */
  upcoming: Visit[];
  /** Everything else, newest first. */
  past: Visit[];
}

/**
 * Splits a visit list into the two groups the log screen shows. A visit is
 * upcoming while it still has a time, is not cancelled or done, and has not
 * started; everything else reads as history, including a planned visit whose
 * day has passed without being closed.
 */
export function splitVisits(visits: readonly Visit[], now: Date): VisitGroups {
  const upcoming: Visit[] = [];
  const past: Visit[] = [];
  for (const visit of visits) {
    if (isUpcoming(visit, now)) upcoming.push(visit);
    else past.push(visit);
  }
  upcoming.sort((a, b) => {
    const left = combineDateTime(a.dateKey, a.timeKey ?? '00:00')?.getTime() ?? 0;
    const right = combineDateTime(b.dateKey, b.timeKey ?? '00:00')?.getTime() ?? 0;
    return left - right;
  });
  return { upcoming, past: sortVisits(past) };
}

/** How many visits are still ahead, for a badge on the entry point. */
export function upcomingVisitCount(visits: readonly Visit[], now: Date): number {
  return visits.reduce((count, visit) => count + (isUpcoming(visit, now) ? 1 : 0), 0);
}
