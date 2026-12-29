import type { DoseLogEntry, Medication, Occurrence } from './types';
import { canActOnDose, occurrencesForDay } from './schedule';
import { coverageEnd, planNotifications } from './notifyPlan';
import { addDaysToKey, combineDateTime, dateKeyOf } from './time';

function makeMed(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'med-1',
    personId: 'p-1',
    name: 'كونكور',
    dose: '5 مجم',
    form: 'tablet',
    times: ['08:00', '20:00'],
    startDate: '2026-12-20',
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

function entryFor(occurrence: Occurrence, status: DoseLogEntry['status'], snoozeUntil?: Date): DoseLogEntry {
  return {
    id: `log-${occurrence.key}`,
    personId: occurrence.personId,
    medicationId: occurrence.medicationId,
    dateKey: occurrence.dateKey,
    timeKey: occurrence.timeKey,
    scheduledAt: occurrence.scheduledAt,
    status,
    actionAt: occurrence.scheduledAt,
    snoozeUntil: snoozeUntil ? snoozeUntil.toISOString() : null,
    source: 'app',
  };
}

describe('canActOnDose', () => {
  it('blocks a dose that has not arrived yet', () => {
    expect(canActOnDose('upcoming')).toBe(false);
  });

  it('allows every status that is due, late or already recorded', () => {
    for (const status of ['due', 'missed', 'snoozed', 'taken', 'skipped'] as const) {
      expect(canActOnDose(status)).toBe(true);
    }
  });
});

describe('planNotifications', () => {
  const now = at('2026-12-20', '12:00');
  const occurrences = occurrencesForDay([makeMed()], '2026-12-20');

  it('plans only the doses still ahead of now', () => {
    const plan = planNotifications({ occurrences, log: [], now });
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt.getTime()).toBe(at('2026-12-20', '20:00').getTime());
    expect(plan[0].kind).toBe('dose');
  });

  it('skips a dose that is already recorded', () => {
    const plan = planNotifications({
      occurrences,
      log: [entryFor(occurrences[1], 'taken')],
      now,
    });
    expect(plan).toHaveLength(0);
  });

  it('replaces a snoozed dose with its snooze alarm', () => {
    const until = at('2026-12-20', '12:15');
    const plan = planNotifications({
      occurrences,
      log: [entryFor(occurrences[0], 'snoozed', until), entryFor(occurrences[1], 'taken')],
      now,
    });
    expect(plan).toHaveLength(1);
    expect(plan[0].kind).toBe('snooze');
    expect(plan[0].fireAt.getTime()).toBe(until.getTime());
  });

  it('drops a snooze that has already expired', () => {
    const plan = planNotifications({
      occurrences,
      log: [entryFor(occurrences[0], 'snoozed', at('2026-12-20', '11:00'))],
      now,
    });
    expect(plan.map((item) => item.kind)).toEqual(['dose']);
  });

  it('fills exactly the notification budget the platform allows', () => {
    const med = makeMed({ times: ['08:00', '12:00', '16:00', '20:00'] });
    const many = Array.from({ length: 30 }, (_, day) =>
      occurrencesForDay([med], addDaysToKey('2026-12-20', day)),
    ).flat();
    const plan = planNotifications({ occurrences: many, log: [], now, limit: 64 });
    expect(plan).toHaveLength(64);
    expect(plan[0].fireAt.getTime()).toBeLessThanOrEqual(plan[63].fireAt.getTime());
  });

  it('reports how far ahead the plan actually reaches', () => {
    const plan = planNotifications({ occurrences, log: [], now });
    expect(coverageEnd(plan)?.getTime()).toBe(at('2026-12-20', '20:00').getTime());
    expect(coverageEnd([])).toBeNull();
  });

  it('keeps a full month of twice-daily doses inside the budget', () => {
    const med = makeMed({ times: ['08:00', '20:00'] });
    const days = Array.from({ length: 40 }, (_, index) => {
      const date = new Date(2026, 11, 20 + index, 12, 0, 0, 0);
      return dateKeyOf(date);
    });
    const many = days.map((key) => occurrencesForDay([med], key)).flat();
    const plan = planNotifications({ occurrences: many, log: [], now });
    expect(plan).toHaveLength(64);
    // 64 slots of a twice-daily schedule covers 32 days, far past the old 7.
    expect(coverageEnd(plan)!.getTime()).toBeGreaterThan(at('2027-01-15', '00:00').getTime());
  });
});
