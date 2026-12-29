import type { DayCounts, DoseLogEntry, Medication, Person } from './types';
import { buildDayPlan, emptyCounts } from './schedule';
import { addDaysToKey, dateKeyOf, parseTimeKey } from './time';

export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'night';

export const TIME_BUCKETS: readonly TimeBucket[] = ['morning', 'afternoon', 'evening', 'night'];

/** Morning 06–11, afternoon 12–16, evening 17–23, night 00–05. */
export function bucketForTime(timeKey: string): TimeBucket | null {
  const parsed = parseTimeKey(timeKey);
  if (!parsed) return null;
  if (parsed.hour < 6) return 'night';
  if (parsed.hour < 12) return 'morning';
  if (parsed.hour < 17) return 'afternoon';
  return 'evening';
}

export interface Stats {
  counts: DayCounts;
  /** taken / (taken + missed + skipped). 0 when nothing was expected. */
  adherence: number;
}

export function adherenceOf(counts: DayCounts): number {
  const expected = counts.taken + counts.missed + counts.skipped;
  return expected > 0 ? counts.taken / expected : 0;
}

function addCounts(total: DayCounts, next: DayCounts): DayCounts {
  return {
    total: total.total + next.total,
    taken: total.taken + next.taken,
    skipped: total.skipped + next.skipped,
    missed: total.missed + next.missed,
    remaining: total.remaining + next.remaining,
  };
}

export interface MissedDose {
  dateKey: string;
  timeKey: string;
  medName: string;
  personName: string;
  personColor: string;
}

export interface DayStats extends Stats {
  dateKey: string;
  missedDoses: MissedDose[];
}

export interface PersonStats extends Stats {
  person: Person;
  worstDay: { dateKey: string; missed: number } | null;
}

export interface BucketStats {
  bucket: TimeBucket;
  taken: number;
  missed: number;
  skipped: number;
  total: number;
  adherence: number;
}

/** Consecutive days with nothing missed, counting back from the most recent day. */
export function adherenceStreak(daily: readonly DayStats[]): number {
  let streak = 0;
  for (const day of daily) {
    if (day.counts.total === 0) continue;
    if (day.counts.missed > 0) break;
    streak += 1;
  }
  return streak;
}

export interface AnalyticsReport {
  days: number;
  today: Stats;
  last7: Stats;
  last30: Stats;
  daily: DayStats[];
  people: PersonStats[];
  buckets: BucketStats[];
  hasHistory: boolean;
}

export function buildAnalytics(args: {
  people: readonly Person[];
  meds: readonly Medication[];
  log: readonly DoseLogEntry[];
  now: Date;
  graceMinutes: number;
  days?: number;
}): AnalyticsReport {
  const { people, meds, log, now, graceMinutes } = args;
  const days = Math.max(1, args.days ?? 30);
  const todayKey = dateKeyOf(now);
  const oldestKey = addDaysToKey(todayKey, -(days - 1));
  // Days before the first recorded dose are not counted: the schedule alone
  // would score every day the app was never used as a total failure.
  const recorded = log
    .filter((entry) => entry.dateKey >= oldestKey && entry.dateKey <= todayKey)
    .map((entry) => entry.dateKey)
    .sort();
  const firstRecordedKey = recorded.length > 0 ? recorded[0] : null;

  const daily: DayStats[] = [];
  const bucketTotals: Record<TimeBucket, { taken: number; missed: number; skipped: number }> = {
    morning: { taken: 0, missed: 0, skipped: 0 },
    afternoon: { taken: 0, missed: 0, skipped: 0 },
    evening: { taken: 0, missed: 0, skipped: 0 },
    night: { taken: 0, missed: 0, skipped: 0 },
  };
  const personTotals = new Map<string, { counts: DayCounts; worstDay: { dateKey: string; missed: number } | null }>();

  for (const person of people) personTotals.set(person.id, { counts: emptyCounts(), worstDay: null });

  for (let offset = 0; offset < days; offset += 1) {
    const dateKey = addDaysToKey(todayKey, -offset);
    if (firstRecordedKey !== null && dateKey < firstRecordedKey) {
      daily.push({ dateKey, counts: emptyCounts(), adherence: 0, missedDoses: [] });
      continue;
    }
    const plan = buildDayPlan({ people, meds, log, dayKey: dateKey, now, graceMinutes });
    let counts = emptyCounts();
    const missedDoses: MissedDose[] = [];

    for (const personDay of plan) {
      counts = addCounts(counts, personDay.counts);
      let missedForPerson = 0;
      for (const dose of personDay.doses) {
        const bucket = bucketForTime(dose.occurrence.timeKey);
        if (bucket) {
          if (dose.status === 'taken') bucketTotals[bucket].taken += 1;
          else if (dose.status === 'missed') bucketTotals[bucket].missed += 1;
          else if (dose.status === 'skipped') bucketTotals[bucket].skipped += 1;
        }
        if (dose.status === 'missed') {
          missedForPerson += 1;
          missedDoses.push({
            dateKey,
            timeKey: dose.occurrence.timeKey,
            medName: dose.occurrence.medName,
            personName: personDay.person.name,
            personColor: personDay.person.color,
          });
        }
      }

      const totals = personTotals.get(personDay.person.id);
      if (totals) {
        totals.counts = addCounts(totals.counts, personDay.counts);
        if (missedForPerson > 0) {
          const worst = totals.worstDay;
          if (!worst || missedForPerson > worst.missed) {
            totals.worstDay = { dateKey, missed: missedForPerson };
          }
        }
      }
    }

    daily.push({ dateKey, counts, adherence: adherenceOf(counts), missedDoses });
  }

  const sumOf = (slice: DayStats[]): Stats => {
    const counts = slice.reduce<DayCounts>((total, day) => addCounts(total, day.counts), emptyCounts());
    return { counts, adherence: adherenceOf(counts) };
  };

  const buckets: BucketStats[] = TIME_BUCKETS.map((bucket) => {
    const values = bucketTotals[bucket];
    const total = values.taken + values.missed + values.skipped;
    return {
      bucket,
      ...values,
      total,
      adherence: total > 0 ? values.taken / total : 0,
    };
  });

  const personStats: PersonStats[] = people.map((person) => {
    const totals = personTotals.get(person.id) ?? { counts: emptyCounts(), worstDay: null };
    return {
      person,
      counts: totals.counts,
      adherence: adherenceOf(totals.counts),
      worstDay: totals.worstDay,
    };
  });

  // "History" means the user actually recorded something in the window. The
  // schedule alone produces misses for days nobody used the app, and showing
  // those as a 0% score before the first recorded dose would be misleading.
  const hasHistory = firstRecordedKey !== null;

  return {
    days,
    today: sumOf(daily.slice(0, 1)),
    last7: sumOf(daily.slice(0, 7)),
    last30: sumOf(daily.slice(0, 30)),
    daily,
    people: personStats,
    buckets,
    hasHistory,
  };
}
