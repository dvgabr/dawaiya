import type {
  DayCounts,
  DisplayStatus,
  DoseItem,
  DoseLogEntry,
  Medication,
  Occurrence,
  Person,
  PersonDay,
} from './types';
import { addDaysToKey, combineDateTime, dateKeyOf, makeTimeKey, parseTimeKey } from './time';

export const DEFAULT_GRACE_MINUTES = 60;
export const DEFAULT_SNOOZE_MINUTES = 15;
export const DEFAULT_WINDOW_DAYS = 30;
/** iOS keeps at most 64 pending local notifications, so we fill that budget. */
export const MAX_SCHEDULED_NOTIFICATIONS = 64;
/** Tolerated drift so a dose that is due "right now" is still scheduled. */
const PAST_TOLERANCE_MS = 30_000;

export function normalizeTimes(times: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const raw of times) {
    const parsed = parseTimeKey(String(raw ?? ''));
    if (!parsed) continue;
    seen.add(makeTimeKey(parsed.hour, parsed.minute));
  }
  return [...seen].sort();
}

/** Last active calendar day, or null when the medication is ongoing. */
export function medEndDateKey(med: Medication): string | null {
  if (med.durationDays === null || med.durationDays === undefined) return null;
  const days = Math.floor(med.durationDays);
  if (!Number.isFinite(days) || days <= 1) return med.startDate;
  return addDaysToKey(med.startDate, days - 1);
}

export function isMedActiveOn(med: Medication, dateKey: string): boolean {
  if (!med.startDate || dateKey < med.startDate) return false;
  const end = medEndDateKey(med);
  if (end !== null && dateKey > end) return false;
  return normalizeTimes(med.times).length > 0;
}

export function occurrenceKey(medicationId: string, scheduledAt: string): string {
  return `${medicationId}|${scheduledAt}`;
}

/** The concrete Date objects for one medication on one calendar day. */
export function dosesForMedOnDay(med: Medication, dateKey: string): Date[] {
  if (!isMedActiveOn(med, dateKey)) return [];
  const out: Date[] = [];
  for (const timeKey of normalizeTimes(med.times)) {
    const when = combineDateTime(dateKey, timeKey);
    if (when) out.push(when);
  }
  out.sort((a, b) => a.getTime() - b.getTime());
  return out;
}

export function occurrenceFrom(med: Medication, when: Date): Occurrence {
  const scheduledAt = when.toISOString();
  return {
    key: occurrenceKey(med.id, scheduledAt),
    medicationId: med.id,
    personId: med.personId,
    medName: med.name,
    dose: med.dose,
    form: med.form,
    dateKey: dateKeyOf(when),
    timeKey: makeTimeKey(when.getHours(), when.getMinutes()),
    scheduledAt,
  };
}

export function occurrencesForDay(meds: readonly Medication[], dateKey: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const med of meds) {
    for (const when of dosesForMedOnDay(med, dateKey)) out.push(occurrenceFrom(med, when));
  }
  return out.sort(
    (a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.medName.localeCompare(b.medName),
  );
}

/** Inclusive on both ends. Guarded so a bad range cannot loop forever. */
export function occurrencesBetween(
  meds: readonly Medication[],
  fromKey: string,
  toKey: string,
): Occurrence[] {
  const out: Occurrence[] = [];
  let key = fromKey;
  let guard = 0;
  while (key <= toKey && guard < 400) {
    out.push(...occurrencesForDay(meds, key));
    key = addDaysToKey(key, 1);
    guard += 1;
  }
  return out.sort(
    (a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.medName.localeCompare(b.medName),
  );
}

/** Doses still ahead of `now`, inside the rolling scheduling window. */
export function upcomingOccurrences(
  meds: readonly Medication[],
  now: Date,
  windowDays: number = DEFAULT_WINDOW_DAYS,
  limit: number = MAX_SCHEDULED_NOTIFICATIONS,
): Occurrence[] {
  const fromKey = dateKeyOf(now);
  const toKey = addDaysToKey(fromKey, Math.max(1, Math.floor(windowDays)) - 1);
  const threshold = now.getTime() - PAST_TOLERANCE_MS;
  return occurrencesBetween(meds, fromKey, toKey)
    .filter((occ) => new Date(occ.scheduledAt).getTime() > threshold)
    .slice(0, Math.max(0, limit));
}

export function statusFor(
  occurrence: Occurrence,
  entry: DoseLogEntry | null | undefined,
  now: Date,
  graceMinutes: number = DEFAULT_GRACE_MINUTES,
): DisplayStatus {
  const nowMs = now.getTime();
  const graceMs = Math.max(0, graceMinutes) * 60_000;

  if (entry) {
    if (entry.status === 'taken') return 'taken';
    if (entry.status === 'skipped') return 'skipped';
    const untilMs = entry.snoozeUntil ? new Date(entry.snoozeUntil).getTime() : Number.NaN;
    if (Number.isFinite(untilMs) && untilMs > nowMs) return 'snoozed';
    const reference = Number.isFinite(untilMs) ? untilMs : new Date(occurrence.scheduledAt).getTime();
    return nowMs > reference + graceMs ? 'missed' : 'due';
  }

  const scheduledMs = new Date(occurrence.scheduledAt).getTime();
  if (nowMs < scheduledMs) return 'upcoming';
  return nowMs > scheduledMs + graceMs ? 'missed' : 'due';
}

export function snoozeUntilFrom(now: Date, minutes: number): Date {
  const safeMinutes = Number.isFinite(minutes) ? Math.max(1, Math.round(minutes)) : DEFAULT_SNOOZE_MINUTES;
  return new Date(now.getTime() + safeMinutes * 60_000);
}

export function logIndex(log: readonly DoseLogEntry[]): Map<string, DoseLogEntry> {
  const index = new Map<string, DoseLogEntry>();
  for (const entry of log) index.set(occurrenceKey(entry.medicationId, entry.scheduledAt), entry);
  return index;
}

export function emptyCounts(): DayCounts {
  return { total: 0, taken: 0, skipped: 0, missed: 0, remaining: 0 };
}

export function countDoses(doses: readonly DoseItem[]): DayCounts {
  const counts = emptyCounts();
  for (const dose of doses) {
    counts.total += 1;
    if (dose.status === 'taken') counts.taken += 1;
    else if (dose.status === 'skipped') counts.skipped += 1;
    else if (dose.status === 'missed') counts.missed += 1;
    else counts.remaining += 1;
  }
  return counts;
}

export function buildPersonDay(args: {
  person: Person;
  meds: readonly Medication[];
  log: readonly DoseLogEntry[];
  dayKey: string;
  now: Date;
  graceMinutes?: number;
}): PersonDay {
  const { person, meds, log, dayKey, now } = args;
  const graceMinutes = args.graceMinutes ?? DEFAULT_GRACE_MINUTES;
  const personMeds = meds.filter((med) => med.personId === person.id);
  const index = logIndex(log);
  const doses: DoseItem[] = occurrencesForDay(personMeds, dayKey).map((occurrence) => {
    const entry = index.get(occurrence.key) ?? null;
    return { occurrence, entry, status: statusFor(occurrence, entry, now, graceMinutes) };
  });
  return { person, doses, counts: countDoses(doses) };
}

export function buildDayPlan(args: {
  people: readonly Person[];
  meds: readonly Medication[];
  log: readonly DoseLogEntry[];
  dayKey: string;
  now: Date;
  graceMinutes?: number;
}): PersonDay[] {
  const { people, meds, log, dayKey, now } = args;
  const graceMinutes = args.graceMinutes ?? DEFAULT_GRACE_MINUTES;
  return [...people]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((person) => buildPersonDay({ person, meds, log, dayKey, now, graceMinutes }));
}

/** The next dose worth showing at the top of the Today screen. */
export function nextDose(plan: readonly PersonDay[], now: Date): DoseItem | null {
  let best: DoseItem | null = null;
  for (const personDay of plan) {
    for (const dose of personDay.doses) {
      if (dose.status !== 'due' && dose.status !== 'upcoming' && dose.status !== 'snoozed') continue;
      const when = dose.status === 'snoozed' && dose.entry?.snoozeUntil
        ? new Date(dose.entry.snoozeUntil).getTime()
        : new Date(dose.occurrence.scheduledAt).getTime();
      if (when < now.getTime() - 60 * 60_000) continue;
      if (!best) {
        best = dose;
        continue;
      }
      const bestWhen = best.status === 'snoozed' && best.entry?.snoozeUntil
        ? new Date(best.entry.snoozeUntil).getTime()
        : new Date(best.occurrence.scheduledAt).getTime();
      if (when < bestWhen) best = dose;
    }
  }
  return best;
}

/** A dose in the future cannot be acted on yet (it would spend stock early). */
export function canActOnDose(status: DisplayStatus): boolean {
  return status !== 'upcoming';
}

export function isLowStock(med: Medication, threshold: number = 5): boolean {
  return med.dosesLeft !== null && med.dosesLeft !== undefined && med.dosesLeft <= threshold;
}

/** How many doses a medication still needs, when it has an end date. */
export function plannedDosesTotal(med: Medication): number | null {
  const end = medEndDateKey(med);
  if (end === null) return null;
  const perDay = normalizeTimes(med.times).length;
  if (perDay === 0) return 0;
  const days = Math.max(1, daysInclusive(med.startDate, end));
  return days * perDay;
}

function daysInclusive(fromKey: string, toKey: string): number {
  const from = combineDateTime(fromKey, '00:00');
  const to = combineDateTime(toKey, '00:00');
  if (!from || !to) return 1;
  return Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
}
