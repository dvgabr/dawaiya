import type { Visit } from './types';
import {
  allAppointmentReminders,
  appointmentReminderKey,
  appointmentReminders,
  isUpcoming,
  nextAppointment,
  sortVisits,
  splitVisits,
  upcomingVisitCount,
} from './visits';
import { combineDateTime } from './time';

function makeVisit(overrides: Partial<Visit> = {}): Visit {
  return {
    id: 'v1',
    personId: 'p1',
    dateKey: '2026-12-25',
    timeKey: '17:30',
    doctor: 'د. سامي',
    specialty: 'باطنة',
    phone: '',
    notes: '',
    status: 'planned',
    createdAt: '2026-12-01T06:00:00.000Z',
    photos: [],
    ...overrides,
  };
}

function at(dateKey: string, timeKey: string): Date {
  const value = combineDateTime(dateKey, timeKey);
  if (!value) throw new Error('bad date');
  return value;
}

describe('appointmentReminders', () => {
  const now = at('2026-12-20', '12:00');

  it('plans the evening before and the morning of', () => {
    const reminders = appointmentReminders(makeVisit(), now);
    expect(reminders.map((item) => item.kind)).toEqual(['day-before', 'day-of']);
    expect(reminders[0].at.getTime()).toBe(at('2026-12-24', '20:00').getTime());
    expect(reminders[1].at.getTime()).toBe(at('2026-12-25', '09:00').getTime());
  });

  it('drops the morning reminder once the appointment is confirmed', () => {
    const reminders = appointmentReminders(makeVisit({ status: 'confirmed' }), now);
    expect(reminders.map((item) => item.kind)).toEqual(['day-before']);
  });

  it('drops both for cancelled and finished visits', () => {
    expect(appointmentReminders(makeVisit({ status: 'cancelled' }), now)).toHaveLength(0);
    expect(appointmentReminders(makeVisit({ status: 'done' }), now)).toHaveLength(0);
  });

  it('never plans reminders for a visit without a time or in the past', () => {
    expect(appointmentReminders(makeVisit({ timeKey: null }), now)).toHaveLength(0);
    expect(appointmentReminders(makeVisit({ dateKey: '2026-12-10' }), now)).toHaveLength(0);
  });

  it('skips a reminder whose moment already passed', () => {
    const lateNow = at('2026-12-24', '21:00');
    const reminders = appointmentReminders(makeVisit(), lateNow);
    expect(reminders.map((item) => item.kind)).toEqual(['day-of']);
  });

  it('keeps a same-day appointment reminder only before it starts', () => {
    const morning = at('2026-12-25', '07:00');
    expect(appointmentReminders(makeVisit(), morning).map((item) => item.kind)).toEqual(['day-of']);
    const afterStart = at('2026-12-25', '18:00');
    expect(appointmentReminders(makeVisit(), afterStart)).toHaveLength(0);
  });

  it('builds a stable key per reminder', () => {
    const [first] = appointmentReminders(makeVisit(), now);
    expect(appointmentReminderKey(first)).toBe(`v1|day-before|${first.at.toISOString()}`);
  });
});

describe('upcoming appointments', () => {
  const now = at('2026-12-20', '12:00');

  it('picks the soonest open appointment', () => {
    const visits = [
      makeVisit({ id: 'late', dateKey: '2026-12-28', timeKey: '10:00' }),
      makeVisit({ id: 'soon', dateKey: '2026-12-21', timeKey: '08:00' }),
      makeVisit({ id: 'past', dateKey: '2026-12-10', timeKey: '08:00' }),
      makeVisit({ id: 'cancelled', dateKey: '2026-12-21', timeKey: '07:00', status: 'cancelled' }),
    ];
    expect(nextAppointment(visits, now)?.id).toBe('soon');
  });

  it('ignores records with no time', () => {
    expect(isUpcoming(makeVisit({ timeKey: null }), now)).toBe(false);
    expect(nextAppointment([makeVisit({ timeKey: null })], now)).toBeNull();
  });

  it('sorts visits newest first', () => {
    const visits = [
      makeVisit({ id: 'a', dateKey: '2026-11-01' }),
      makeVisit({ id: 'b', dateKey: '2026-12-30' }),
      makeVisit({ id: 'c', dateKey: '2026-12-01' }),
    ];
    expect(sortVisits(visits).map((visit) => visit.id)).toEqual(['b', 'c', 'a']);
  });

  it('collects every reminder in time order', () => {
    const visits = [
      makeVisit({ id: 'a', dateKey: '2026-12-25', timeKey: '17:30' }),
      makeVisit({ id: 'b', dateKey: '2026-12-22', timeKey: '09:00' }),
    ];
    const reminders = allAppointmentReminders(visits, now);
    // The 09:00 appointment starts at the day-of reminder hour, so only its
    // evening-before reminder is planned.
    expect(reminders).toHaveLength(3);
    expect(reminders[0].visitId).toBe('b');
    expect(reminders[0].at.getTime()).toBeLessThan(reminders[1].at.getTime());
  });
});

describe('splitVisits', () => {
  const now = at('2026-12-20', '12:00');

  it('puts open future appointments in upcoming, soonest first', () => {
    const later = makeVisit({ id: 'later', dateKey: '2026-12-28', timeKey: '10:00' });
    const sooner = makeVisit({ id: 'sooner', dateKey: '2026-12-22', timeKey: '09:00' });
    const groups = splitVisits([later, sooner], now);
    expect(groups.upcoming.map((visit) => visit.id)).toEqual(['sooner', 'later']);
    expect(groups.past).toHaveLength(0);
  });

  it('keeps history newest first', () => {
    const older = makeVisit({ id: 'older', dateKey: '2026-11-01', timeKey: '10:00' });
    const newer = makeVisit({ id: 'newer', dateKey: '2026-12-10', timeKey: '10:00' });
    const groups = splitVisits([older, newer], now);
    expect(groups.past.map((visit) => visit.id)).toEqual(['newer', 'older']);
  });

  it('treats a past appointment that was never closed as history', () => {
    const stale = makeVisit({ id: 'stale', dateKey: '2026-12-19', timeKey: '09:00' });
    expect(splitVisits([stale], now).past.map((visit) => visit.id)).toEqual(['stale']);
  });

  it('keeps cancelled and done appointments out of upcoming', () => {
    const cancelled = makeVisit({
      id: 'cancelled',
      dateKey: '2026-12-30',
      status: 'cancelled',
    });
    const done = makeVisit({ id: 'done', dateKey: '2026-12-30', status: 'done' });
    const groups = splitVisits([cancelled, done], now);
    expect(groups.upcoming).toHaveLength(0);
    expect(groups.past).toHaveLength(2);
  });

  it('counts only what is still ahead', () => {
    const visits = [
      makeVisit({ id: 'a', dateKey: '2026-12-22' }),
      makeVisit({ id: 'b', dateKey: '2026-12-23' }),
      makeVisit({ id: 'c', dateKey: '2026-12-01' }),
      makeVisit({ id: 'd', dateKey: '2026-12-30', status: 'cancelled' }),
    ];
    expect(upcomingVisitCount(visits, now)).toBe(2);
  });
});
