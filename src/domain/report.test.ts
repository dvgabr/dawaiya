import type { DoseLogEntry, Medication, Person, Visit } from './types';
import { buildDoctorReport } from './report';
import { addDaysToKey, dateKeyOf } from './time';

const now = new Date(2026, 11, 29, 21, 0, 0, 0);
const today = dateKeyOf(now);

const person: Person = {
  id: 'p1',
  name: 'أحمد',
  color: '#1F6F5C',
  sortOrder: 0,
  createdAt: '2026-12-01T06:00:00.000Z',
};

const med: Medication = {
  id: 'm1',
  personId: 'p1',
  name: 'Carnivita Forte',
  dose: '20 مجم',
  form: 'capsule',
  times: ['08:00', '20:00'],
  startDate: addDaysToKey(today, -30),
  durationDays: null,
  dosesLeft: 4,
  foodTiming: 'after',
  notes: '',
  createdAt: '2026-12-01T06:00:00.000Z',
};

function entry(dateKey: string, timeKey: string, status: DoseLogEntry['status']): DoseLogEntry {
  const at = new Date(`${dateKey}T${timeKey}:00`);
  return {
    id: `log-${dateKey}-${timeKey}`,
    personId: 'p1',
    medicationId: 'm1',
    dateKey,
    timeKey,
    scheduledAt: at.toISOString(),
    status,
    actionAt: new Date(at.getTime() + 5 * 60_000).toISOString(),
    snoozeUntil: null,
    source: 'app',
  };
}

const insideVisit: Visit = {
  id: 'v1',
  personId: 'p1',
  dateKey: addDaysToKey(today, -3),
  timeKey: '11:00',
  doctor: 'د. هالة',
  specialty: 'عيون',
  phone: '',
  notes: '',
  status: 'planned',
  createdAt: '2026-12-01T06:00:00.000Z',
  photos: [],
};

const oldVisit: Visit = { ...insideVisit, id: 'v2', dateKey: addDaysToKey(today, -200) };

// A missed dose is the absence of a row: the plan marks it once the grace
// window has passed, so yesterday's 20:00 dose stays unrecorded on purpose.
const log: DoseLogEntry[] = [
  entry(today, '08:00', 'taken'),
  entry(addDaysToKey(today, -1), '08:00', 'taken'),
  entry(addDaysToKey(today, -2), '08:00', 'skipped'),
];

function build(lang: 'ar' | 'en', days = 7, visits: Visit[] = [insideVisit, oldVisit]) {
  return buildDoctorReport({
    lang,
    days,
    now,
    people: [person],
    meds: [med],
    log,
    visits,
    graceMinutes: 60,
  });
}

describe('buildDoctorReport', () => {
  it('names the person and the period in Arabic', () => {
    const text = build('ar');
    expect(text).toContain('تقرير دوائي');
    expect(text).toContain('أحمد');
    expect(text).toContain('آخر 7 أيام');
  });

  it('reports the same adherence the analytics screen shows', () => {
    const text = build('ar');
    // 2 taken of 5 expected inside the window.
    expect(text).toContain('الالتزام: 40%');
    expect(text).toContain('اتاخد: 2');
    expect(text).toContain('فات: 2');
    expect(text).toContain('اتخطى: 1');
  });

  it('lists the medicine with its dose, times, stock and food timing', () => {
    const text = build('ar');
    expect(text).toContain('Carnivita Forte');
    expect(text).toContain('20 مجم');
    expect(text).toContain('08:00');
    expect(text).toContain('بعد الأكل');
    expect(text).toContain('جرعات');
  });

  it('lists the visits inside the period and drops the older ones', () => {
    const text = build('ar');
    expect(text).toContain('د. هالة');
    expect(text).toContain('عيون');
    expect(text).not.toContain('200');
  });

  it('says so when there is nothing to list', () => {
    const text = buildDoctorReport({
      lang: 'ar',
      days: 7,
      now,
      people: [person],
      meds: [],
      log: [],
      visits: [],
      graceMinutes: 60,
    });
    expect(text).toContain('مفيش أدوية');
    expect(text).toContain('مفيش كشوفات');
  });

  it('writes the report in English when the app is in English', () => {
    const text = build('en');
    expect(text).toContain('Medicine report');
    expect(text).toContain('Adherence');
    expect(text).toContain('Taken');
    expect(text).toContain('Last 7 days');
    expect(text).toContain('From the Dawaiya app');
  });

  it('follows the chosen period', () => {
    const short = build('ar', 7);
    const long = build('ar', 90);
    expect(short).toContain('آخر 7 أيام');
    expect(long).toContain('آخر 90 يوم');
  });
});
