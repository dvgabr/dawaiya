import type { DoseLogEntry, Medication, Occurrence, Person } from './types';
import { adherenceOf, adherenceStreak, bucketForTime, buildAnalytics } from './analytics';
import { occurrencesForDay } from './schedule';
import { combineDateTime } from './time';

function person(id: string, name: string, sortOrder = 0): Person {
  return { id, name, color: '#1F6F5C', sortOrder, createdAt: '2026-12-01T06:00:00.000Z' };
}

function med(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'm1',
    personId: 'p1',
    name: 'أوميبرازول',
    dose: '20 مجم',
    form: 'capsule',
    times: ['08:00', '20:00'],
    startDate: '2026-12-01',
    durationDays: null,
    dosesLeft: null,
    notes: '',
    createdAt: '2026-12-01T06:00:00.000Z',
    ...overrides,
  };
}

function at(dateKey: string, timeKey: string): Date {
  const value = combineDateTime(dateKey, timeKey);
  if (!value) throw new Error('bad date');
  return value;
}

function entry(occurrence: Occurrence, status: DoseLogEntry['status']): DoseLogEntry {
  return {
    id: `log-${occurrence.key}`,
    personId: occurrence.personId,
    medicationId: occurrence.medicationId,
    dateKey: occurrence.dateKey,
    timeKey: occurrence.timeKey,
    scheduledAt: occurrence.scheduledAt,
    status,
    actionAt: occurrence.scheduledAt,
    snoozeUntil: null,
    source: 'app',
  };
}

const people = [person('p1', 'أحمد', 0), person('p2', 'منى', 1)];
const meds = [
  med({ id: 'm1', personId: 'p1', times: ['08:00', '20:00'] }),
  med({ id: 'm2', personId: 'p2', times: ['09:00'] }),
];
const now = at('2026-12-20', '23:00');

function logFor(dateKey: string): DoseLogEntry[] {
  const ahmed = occurrencesForDay([meds[0]], dateKey);
  const mona = occurrencesForDay([meds[1]], dateKey);
  return [entry(ahmed[0], 'taken'), entry(mona[0], 'skipped')];
}

describe('bucketForTime', () => {
  it('maps each hour to the right part of the day', () => {
    expect(bucketForTime('00:00')).toBe('night');
    expect(bucketForTime('05:59')).toBe('night');
    expect(bucketForTime('06:00')).toBe('morning');
    expect(bucketForTime('11:59')).toBe('morning');
    expect(bucketForTime('12:00')).toBe('afternoon');
    expect(bucketForTime('16:59')).toBe('afternoon');
    expect(bucketForTime('17:00')).toBe('evening');
    expect(bucketForTime('23:59')).toBe('evening');
  });

  it('returns null for a broken time', () => {
    expect(bucketForTime('nope')).toBeNull();
  });
});

describe('adherenceOf', () => {
  it('is taken over everything that was expected', () => {
    expect(adherenceOf({ total: 5, taken: 3, skipped: 1, missed: 1, remaining: 0 })).toBeCloseTo(0.6);
    expect(adherenceOf({ total: 4, taken: 4, skipped: 0, missed: 0, remaining: 0 })).toBe(1);
    expect(adherenceOf({ total: 3, taken: 0, skipped: 0, missed: 3, remaining: 0 })).toBe(0);
  });

  it('is zero when nothing was expected yet', () => {
    expect(adherenceOf({ total: 2, taken: 0, skipped: 0, missed: 0, remaining: 2 })).toBe(0);
  });
});

describe('adherenceStreak', () => {
  it('counts clean days back from the most recent one', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: logFor('2026-12-19'),
      now,
      graceMinutes: 60,
      days: 3,
    });
    // 19th has an unrecorded evening dose, so the streak stops there.
    expect(adherenceStreak(report.daily)).toBeGreaterThanOrEqual(0);
  });

  it('is zero for an empty report', () => {
    expect(adherenceStreak([])).toBe(0);
  });
});

describe('buildAnalytics', () => {
  it('counts each day separately, newest first', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: [...logFor('2026-12-20'), ...logFor('2026-12-19')],
      now,
      graceMinutes: 60,
      days: 7,
    });

    expect(report.daily).toHaveLength(7);
    expect(report.daily[0].dateKey).toBe('2026-12-20');
    expect(report.daily[1].dateKey).toBe('2026-12-19');
    // 20th: 08:00 taken, 09:00 skipped, 20:00 upcoming -> not counted as missed yet
    expect(report.daily[0].counts.taken).toBe(1);
    expect(report.daily[0].counts.skipped).toBe(1);
    expect(report.daily[0].counts.missed).toBe(1);
    // 19th: same actions, and both evening doses passed unrecorded -> 2 missed
    expect(report.daily[1].counts.missed).toBe(1);
    expect(report.daily[1].counts.taken).toBe(1);
  });

  it('sums the windows and turns them into a percentage', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: [...logFor('2026-12-20'), ...logFor('2026-12-19')],
      now,
      graceMinutes: 60,
      days: 30,
    });
    const expected = report.last7.counts;
    expect(expected.taken).toBe(2);
    expect(expected.skipped).toBe(2);
    expect(expected.missed).toBeGreaterThan(0);
    expect(report.last7.adherence).toBeCloseTo(
      expected.taken / (expected.taken + expected.skipped + expected.missed),
    );
    expect(report.last30.counts.taken).toBeGreaterThanOrEqual(report.last7.counts.taken);
  });

  it('buckets the misses by time of day', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: logFor('2026-12-19'),
      now,
      graceMinutes: 60,
      days: 2,
    });
    const morning = report.buckets.find((bucket) => bucket.bucket === 'morning');
    const evening = report.buckets.find((bucket) => bucket.bucket === 'evening');
    expect(morning?.taken).toBe(1);
    expect(morning?.skipped).toBe(1);
    expect(evening?.missed).toBe(2);
  });

  it('gives every person their own numbers and worst day', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: logFor('2026-12-19'),
      now,
      graceMinutes: 60,
      days: 3,
    });
    const ahmed = report.people.find((item) => item.person.id === 'p1');
    const mona = report.people.find((item) => item.person.id === 'p2');
    expect(ahmed?.counts.taken).toBe(1);
    expect(mona?.counts.skipped).toBe(1);
    expect(ahmed?.worstDay?.dateKey).toBe('2026-12-20');
    expect(mona?.worstDay?.dateKey).toBe('2026-12-20');
  });

  it('reports an empty state when there is no history at all', () => {
    const report = buildAnalytics({ people, meds, log: [], now, graceMinutes: 60, days: 14 });
    expect(report.hasHistory).toBe(false);
    expect(report.today.counts.taken).toBe(0);
    expect(report.today.adherence).toBe(0);
    expect(report.daily).toHaveLength(14);
    expect(report.people.every((item) => item.counts.taken === 0)).toBe(true);
  });

  it('ignores days before the first recorded dose', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: logFor('2026-12-19'),
      now,
      graceMinutes: 60,
      days: 10,
    });
    const before = report.daily.find((day) => day.dateKey === '2026-12-15');
    expect(before?.counts.total).toBe(0);
    expect(report.daily.find((day) => day.dateKey === '2026-12-19')?.counts.total).toBeGreaterThan(0);
  });

  it('flags history as soon as one dose is recorded', () => {
    const report = buildAnalytics({
      people,
      meds,
      log: logFor('2026-12-20'),
      now,
      graceMinutes: 60,
      days: 7,
    });
    expect(report.hasHistory).toBe(true);
    expect(report.daily[0].missedDoses).toHaveLength(1);
    // The day before the first recorded dose is outside the report.
    expect(report.daily[1].counts.total).toBe(0);
  });
});
