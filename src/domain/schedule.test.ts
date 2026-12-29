import type { DoseLogEntry, Medication, Occurrence, Person } from './types';
import {
  buildDayPlan,
  buildPersonDay,
  countDoses,
  dosesForMedOnDay,
  isLowStock,
  isMedActiveOn,
  medEndDateKey,
  nextDose,
  normalizeTimes,
  occurrenceFrom,
  occurrenceKey,
  occurrencesBetween,
  occurrencesForDay,
  plannedDosesTotal,
  snoozeUntilFrom,
  statusFor,
  upcomingOccurrences,
} from './schedule';
import { addDaysToKey, combineDateTime, dateKeyOf, diffInDays, timeKeyOf } from './time';

function makeMed(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'med-1',
    personId: 'p-1',
    name: 'كونكور',
    dose: '5 مجم',
    form: 'tablet',
    times: ['08:00', '20:00'],
    startDate: '2026-12-01',
    durationDays: null,
    dosesLeft: null,
    notes: '',
    createdAt: '2026-12-01T06:00:00.000Z',
    ...overrides,
  };
}

function makePerson(id: string, name: string, sortOrder = 0): Person {
  return { id, name, color: '#2F6F62', sortOrder, createdAt: '2026-12-01T06:00:00.000Z' };
}

function at(dateKey: string, timeKey: string): Date {
  const value = combineDateTime(dateKey, timeKey);
  if (!value) throw new Error(`bad date ${dateKey} ${timeKey}`);
  return value;
}

function logEntry(
  occurrence: Occurrence,
  status: DoseLogEntry['status'],
  options: { snoozeUntil?: Date | null; actionAt?: Date } = {},
): DoseLogEntry {
  const actionAt = options.actionAt ?? new Date(occurrence.scheduledAt);
  return {
    id: `log-${occurrence.key}`,
    personId: occurrence.personId,
    medicationId: occurrence.medicationId,
    dateKey: occurrence.dateKey,
    timeKey: occurrence.timeKey,
    scheduledAt: occurrence.scheduledAt,
    status,
    actionAt: actionAt.toISOString(),
    snoozeUntil: options.snoozeUntil ? options.snoozeUntil.toISOString() : null,
    source: 'app',
  };
}

describe('normalizeTimes', () => {
  it('sorts, dedupes and drops invalid entries', () => {
    expect(normalizeTimes(['20:00', '08:00', '8:00', '25:00', 'x', '08:00'])).toEqual([
      '08:00',
      '20:00',
    ]);
  });

  it('accepts single digit hours and pads them', () => {
    expect(normalizeTimes(['9:05'])).toEqual(['09:05']);
  });

  it('returns an empty list when nothing is valid', () => {
    expect(normalizeTimes(['', 'abc'])).toEqual([]);
  });
});

describe('time-of-day generation', () => {
  it('builds one local Date per configured time, in order', () => {
    const med = makeMed({ times: ['20:00', '08:00', '14:30'] });
    const doses = dosesForMedOnDay(med, '2026-12-20');
    expect(doses.map((d) => `${d.getHours()}:${d.getMinutes()}`)).toEqual(['8:0', '14:30', '20:0']);
    expect(doses.map(dateKeyOf)).toEqual(['2026-12-20', '2026-12-20', '2026-12-20']);
  });

  it('produces nothing before the start date', () => {
    const med = makeMed({ startDate: '2026-12-10' });
    expect(dosesForMedOnDay(med, '2026-12-09')).toHaveLength(0);
    expect(dosesForMedOnDay(med, '2026-12-10')).toHaveLength(2);
  });

  it('stops after a finite course ends', () => {
    const med = makeMed({ startDate: '2026-12-01', durationDays: 3 });
    expect(medEndDateKey(med)).toBe('2026-12-03');
    expect(dosesForMedOnDay(med, '2026-12-03')).toHaveLength(2);
    expect(dosesForMedOnDay(med, '2026-12-04')).toHaveLength(0);
    expect(isMedActiveOn(med, '2026-12-04')).toBe(false);
  });

  it('keeps going for an ongoing medication', () => {
    const med = makeMed({ durationDays: null });
    expect(medEndDateKey(med)).toBeNull();
    expect(dosesForMedOnDay(med, '2027-06-30')).toHaveLength(2);
  });

  it('counts planned doses for a course', () => {
    expect(plannedDosesTotal(makeMed({ durationDays: 5, times: ['08:00', '20:00'] }))).toBe(10);
    expect(plannedDosesTotal(makeMed({ durationDays: null }))).toBeNull();
  });

  it('treats a one day course as exactly one day', () => {
    const med = makeMed({ startDate: '2026-12-01', durationDays: 1 });
    expect(dosesForMedOnDay(med, '2026-12-01')).toHaveLength(2);
    expect(dosesForMedOnDay(med, '2026-12-02')).toHaveLength(0);
  });

  it('handles a DST change without shifting the wall clock time', () => {
    // Egypt starts DST at midnight on the last Friday of April.
    const med = makeMed({ startDate: '2026-04-01', times: ['08:00', '20:00'] });
    const doses = dosesForMedOnDay(med, '2026-04-24');
    expect(doses.map(timeKeyOf)).toEqual(['08:00', '20:00']);
    const autumn = dosesForMedOnDay(med, '2026-10-29');
    expect(autumn.map(timeKeyOf)).toEqual(['08:00', '20:00']);
  });

  it('skips a medication with no valid times', () => {
    expect(dosesForMedOnDay(makeMed({ times: ['nope'] }), '2026-12-20')).toHaveLength(0);
  });
});

describe('occurrence expansion', () => {
  it('keys an occurrence by medication and exact scheduled instant', () => {
    const med = makeMed();
    const [first] = dosesForMedOnDay(med, '2026-12-20');
    const occurrence = occurrenceFrom(med, first);
    expect(occurrence.key).toBe(occurrenceKey(med.id, first.toISOString()));
    expect(occurrence.dateKey).toBe('2026-12-20');
    expect(occurrence.timeKey).toBe('08:00');
  });

  it('expands a multi-day range inclusive on both ends', () => {
    const med = makeMed();
    const occurrences = occurrencesBetween([med], '2026-12-20', '2026-12-22');
    expect(occurrences).toHaveLength(6);
    expect(occurrences[0].dateKey).toBe('2026-12-20');
    expect(occurrences[5].dateKey).toBe('2026-12-22');
    expect(occurrences.map((o) => o.scheduledAt)).toEqual(
      [...occurrences.map((o) => o.scheduledAt)].sort(),
    );
  });

  it('crosses a year boundary without losing a day', () => {
    const med = makeMed();
    const occurrences = occurrencesForDay([med], '2026-12-31');
    expect(occurrences).toHaveLength(2);
    const next = occurrencesBetween([med], '2027-01-01', '2027-01-01');
    expect(next).toHaveLength(2);
    expect(next[0].dateKey).toBe('2027-01-01');
  });

  it('only returns doses still ahead of now, inside the window', () => {
    const med = makeMed();
    const now = at('2026-12-20', '09:00');
    const upcoming = upcomingOccurrences([med], now, 3, 56);
    // 20:00 today + 2 doses on the 21st + 2 on the 22nd
    expect(upcoming).toHaveLength(5);
    expect(upcoming[0].timeKey).toBe('20:00');
    expect(upcoming[0].dateKey).toBe('2026-12-20');
  });

  it('caps the number of scheduled notifications', () => {
    const med = makeMed();
    const now = at('2026-12-20', '07:00');
    expect(upcomingOccurrences([med], now, 7, 10)).toHaveLength(10);
  });
});

describe('day rollover', () => {
  it('moves the day key at local midnight, not at UTC midnight', () => {
    const justBefore = at('2026-12-20', '23:59');
    const justAfter = new Date(at('2026-12-20', '23:59').getTime() + 2 * 60_000);
    expect(dateKeyOf(justBefore)).toBe('2026-12-20');
    expect(dateKeyOf(justAfter)).toBe('2026-12-21');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDaysToKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDaysToKey('2026-12-20', 30)).toBe('2027-01-19');
  });

  it('counts whole days between keys across a DST change', () => {
    expect(diffInDays('2026-12-20', '2026-12-27')).toBe(7);
    expect(diffInDays('2026-04-23', '2026-04-25')).toBe(2);
    expect(diffInDays('2026-10-28', '2026-10-30')).toBe(2);
  });

  it('does not drift a daily dose across a DST change', () => {
    const med = makeMed({ startDate: '2026-04-20', times: ['08:00'] });
    const keys = ['2026-04-23', '2026-04-24', '2026-04-25'].map((key) => {
      const doses = dosesForMedOnDay(med, key);
      return `${dateKeyOf(doses[0])} ${timeKeyOf(doses[0])}`;
    });
    expect(keys).toEqual(['2026-04-23 08:00', '2026-04-24 08:00', '2026-04-25 08:00']);
  });
});

describe('missed dose detection', () => {
  const med = makeMed();
  const occurrence = occurrenceFrom(med, at('2026-12-20', '08:00'));

  it('is upcoming before the dose time', () => {
    expect(statusFor(occurrence, null, at('2026-12-20', '07:59'), 60)).toBe('upcoming');
  });

  it('is due at the dose time', () => {
    expect(statusFor(occurrence, null, at('2026-12-20', '08:00'), 60)).toBe('due');
  });

  it('stays due inside the grace window', () => {
    expect(statusFor(occurrence, null, at('2026-12-20', '08:59'), 60)).toBe('due');
  });

  it('becomes missed after the grace window', () => {
    expect(statusFor(occurrence, null, at('2026-12-20', '09:01'), 60)).toBe('missed');
    expect(statusFor(occurrence, null, at('2026-12-21', '09:00'), 60)).toBe('missed');
  });

  it('respects a custom grace window', () => {
    expect(statusFor(occurrence, null, at('2026-12-20', '10:30'), 180)).toBe('due');
    expect(statusFor(occurrence, null, at('2026-12-20', '11:30'), 180)).toBe('missed');
  });

  it('keeps recorded actions whatever the clock says', () => {
    expect(statusFor(occurrence, logEntry(occurrence, 'taken'), at('2026-12-25', '12:00'), 60)).toBe(
      'taken',
    );
    expect(
      statusFor(occurrence, logEntry(occurrence, 'skipped'), at('2026-12-25', '12:00'), 60),
    ).toBe('skipped');
  });
});

describe('snooze', () => {
  const med = makeMed();
  const occurrence = occurrenceFrom(med, at('2026-12-20', '08:00'));

  it('moves the deadline forward by the snooze minutes', () => {
    const until = snoozeUntilFrom(at('2026-12-20', '08:05'), 15);
    expect(until.getTime() - at('2026-12-20', '08:05').getTime()).toBe(15 * 60_000);
    expect(until.getHours()).toBe(8);
    expect(until.getMinutes()).toBe(20);
  });

  it('rolls a late night snooze into the next day', () => {
    const until = snoozeUntilFrom(at('2026-12-20', '23:50'), 15);
    expect(dateKeyOf(until)).toBe('2026-12-21');
    expect(timeKeyOf(until)).toBe('00:05');
  });

  it('reads as snoozed while the snooze is still running', () => {
    const entry = logEntry(occurrence, 'snoozed', { snoozeUntil: at('2026-12-20', '08:20') });
    expect(statusFor(occurrence, entry, at('2026-12-20', '08:15'), 60)).toBe('snoozed');
  });

  it('becomes due again once the snooze expires, within grace', () => {
    const entry = logEntry(occurrence, 'snoozed', { snoozeUntil: at('2026-12-20', '08:20') });
    expect(statusFor(occurrence, entry, at('2026-12-20', '08:21'), 60)).toBe('due');
  });

  it('becomes missed after the snooze plus grace', () => {
    const entry = logEntry(occurrence, 'snoozed', { snoozeUntil: at('2026-12-20', '08:20') });
    expect(statusFor(occurrence, entry, at('2026-12-20', '09:21'), 60)).toBe('missed');
  });

  it('counts a snoozed dose as remaining, not as done', () => {
    const day = buildPersonDay({
      person: makePerson('p-1', 'أحمد'),
      meds: [med],
      log: [logEntry(occurrence, 'snoozed', { snoozeUntil: at('2026-12-20', '08:20') })],
      dayKey: '2026-12-20',
      now: at('2026-12-20', '08:10'),
      graceMinutes: 60,
    });
    expect(day.counts).toEqual({ total: 2, taken: 0, skipped: 0, missed: 0, remaining: 2 });
  });
});

describe('day plan', () => {
  const people = [makePerson('p-2', 'منى', 1), makePerson('p-1', 'أحمد', 0)];
  const meds = [
    makeMed({ id: 'med-1', personId: 'p-1', times: ['08:00', '20:00'] }),
    makeMed({ id: 'med-2', personId: 'p-2', times: ['09:00'], name: 'بنادول' }),
  ];
  const now = at('2026-12-20', '12:00');

  it('groups doses by person and keeps the configured order', () => {
    const plan = buildDayPlan({ people, meds, log: [], dayKey: '2026-12-20', now, graceMinutes: 60 });
    expect(plan.map((day) => day.person.id)).toEqual(['p-1', 'p-2']);
    expect(plan[0].doses.map((d) => d.status)).toEqual(['missed', 'upcoming']);
    expect(plan[1].doses.map((d) => d.status)).toEqual(['missed']);
  });

  it('counts taken, skipped, missed and remaining', () => {
    const occurrence8 = occurrenceFrom(meds[0], at('2026-12-20', '08:00'));
    const log = [logEntry(occurrence8, 'taken', { actionAt: at('2026-12-20', '08:10') })];
    const plan = buildDayPlan({ people, meds, log, dayKey: '2026-12-20', now, graceMinutes: 60 });
    expect(plan[0].counts).toEqual({ total: 2, taken: 1, skipped: 0, missed: 0, remaining: 1 });
    expect(plan[1].counts).toEqual({ total: 1, taken: 0, skipped: 0, missed: 1, remaining: 0 });
  });

  it('keeps one person’s action away from another person’s dose', () => {
    const ahmedDose = occurrenceFrom(meds[0], at('2026-12-20', '08:00'));
    const log = [logEntry(ahmedDose, 'taken')];
    const plan = buildDayPlan({ people, meds, log, dayKey: '2026-12-20', now, graceMinutes: 60 });
    expect(plan[1].doses[0].status).toBe('missed');
    expect(plan[1].doses[0].entry).toBeNull();
  });

  it('summarises counts without a person in the plan', () => {
    expect(countDoses([])).toEqual({ total: 0, taken: 0, skipped: 0, missed: 0, remaining: 0 });
  });

  it('shows nothing for a day nobody has a dose on', () => {
    const plan = buildDayPlan({
      people,
      meds: [makeMed({ startDate: '2027-01-01' })],
      log: [],
      dayKey: '2026-12-20',
      now,
    });
    expect(plan.every((day) => day.doses.length === 0)).toBe(true);
    expect(plan[0].counts.total).toBe(0);
  });
});

describe('next dose', () => {
  const people = [makePerson('p-1', 'أحمد')];
  const meds = [makeMed({ times: ['08:00', '20:00'] })];
  const now = at('2026-12-20', '12:00');

  it('picks the closest upcoming dose', () => {
    const plan = buildDayPlan({ people, meds, log: [], dayKey: '2026-12-20', now });
    const next = nextDose(plan, now);
    expect(next?.occurrence.timeKey).toBe('20:00');
  });

  it('prefers a live snooze over the next scheduled dose', () => {
    const occurrence = occurrenceFrom(meds[0], at('2026-12-20', '08:00'));
    const log = [logEntry(occurrence, 'snoozed', { snoozeUntil: at('2026-12-20', '12:10') })];
    const plan = buildDayPlan({ people, meds, log, dayKey: '2026-12-20', now });
    const next = nextDose(plan, now);
    expect(next?.occurrence.timeKey).toBe('08:00');
    expect(next?.status).toBe('snoozed');
  });

  it('returns null when the day is finished', () => {
    const plan = buildDayPlan({
      people,
      meds: [makeMed({ times: ['08:00'] })],
      log: [logEntry(occurrenceFrom(meds[0], at('2026-12-20', '08:00')), 'taken')],
      dayKey: '2026-12-20',
      now: at('2026-12-20', '09:00'),
    });
    expect(nextDose(plan, at('2026-12-20', '09:00'))).toBeNull();
  });
});

describe('stock', () => {
  it('flags a low supply but not an untracked one', () => {
    expect(isLowStock(makeMed({ dosesLeft: 3 }))).toBe(true);
    expect(isLowStock(makeMed({ dosesLeft: 40 }))).toBe(false);
    expect(isLowStock(makeMed({ dosesLeft: null }))).toBe(false);
  });
});
