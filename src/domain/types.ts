export type Lang = 'ar' | 'en';

export type MedForm =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'drops'
  | 'injection'
  | 'inhaler'
  | 'sachet'
  | 'cream'
  | 'other';

export const MED_FORMS: readonly MedForm[] = [
  'tablet',
  'capsule',
  'syrup',
  'drops',
  'injection',
  'inhaler',
  'sachet',
  'cream',
  'other',
];

export type FoodTiming = 'before' | 'after' | 'with' | 'any';

export const FOOD_TIMINGS: readonly FoodTiming[] = ['before', 'after', 'with', 'any'];

export interface Person {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
  createdAt: string;
}

export interface Medication {
  id: string;
  personId: string;
  name: string;
  /** Free text, e.g. "قرص" or "5 مل". */
  dose: string;
  form: MedForm;
  /** Sorted, deduped "HH:mm" strings. */
  times: string[];
  /** Local calendar day "YYYY-MM-DD". */
  startDate: string;
  /** null means ongoing (no end date). */
  durationDays: number | null;
  /** null means "not tracked". */
  dosesLeft: number | null;
  /** Warn when the stock reaches this many doses. null/undefined means the default. */
  refillAt?: number | null;
  /** When to take it relative to food. null/undefined means "not set". */
  foodTiming?: FoodTiming | null;
  notes: string;
  createdAt: string;
}

export type DoseStatus = 'taken' | 'skipped' | 'snoozed';

export type DoseSource = 'notification' | 'app';

/** One row per recorded action. Absence of a row means "nothing happened yet". */
export interface DoseLogEntry {
  id: string;
  personId: string;
  medicationId: string;
  dateKey: string;
  timeKey: string;
  /** ISO timestamp of the scheduled dose. Identity of the dose, with medicationId. */
  scheduledAt: string;
  status: DoseStatus;
  actionAt: string;
  snoozeUntil: string | null;
  source: DoseSource;
}

/** A single scheduled dose of one medication, expanded from its times. */
export interface Occurrence {
  key: string;
  medicationId: string;
  personId: string;
  medName: string;
  dose: string;
  form: MedForm;
  dateKey: string;
  timeKey: string;
  scheduledAt: string;
}

export type DisplayStatus = 'taken' | 'skipped' | 'snoozed' | 'missed' | 'due' | 'upcoming';

export interface DoseItem {
  occurrence: Occurrence;
  status: DisplayStatus;
  entry: DoseLogEntry | null;
}

export interface DayCounts {
  total: number;
  taken: number;
  skipped: number;
  missed: number;
  remaining: number;
}

export interface PersonDay {
  person: Person;
  doses: DoseItem[];
  counts: DayCounts;
}

export interface AppSettings {
  lang: Lang;
  snoozeMinutes: number;
  graceMinutes: number;
  windowDays: number;
}

export type VisitStatus = 'planned' | 'confirmed' | 'done' | 'cancelled';

export const VISIT_STATUSES: readonly VisitStatus[] = ['planned', 'confirmed', 'done', 'cancelled'];

export interface VisitPhoto {
  id: string;
  visitId: string;
  /** Local file:// path inside the app's document directory. */
  uri: string;
  createdAt: string;
}

export interface LabPhoto {
  id: string;
  testId: string;
  /** Local file:// path inside the app's document directory. */
  uri: string;
  createdAt: string;
}

/** One value on a sheet: what was measured, what it read, and the range printed next to it. */
export interface LabValue {
  id: string;
  /** This value's name, e.g. "Hemoglobin". Empty when the test name already says it. */
  name: string;
  /** The result as written on the sheet, e.g. "12.5". May be empty. */
  value: string;
  /** Unit, e.g. "mg/dL". */
  unit: string;
  /** Reference range as printed, e.g. "10 - 15". */
  referenceRange: string;
}

/** One lab test: the sheet-level thing (a blood count, kidney function), its values, and the sheet. */
export interface LabTest {
  id: string;
  personId: string;
  /** Test name, e.g. "صورة دم كاملة" or "Vitamin D". */
  name: string;
  /** Local calendar day "YYYY-MM-DD". */
  dateKey: string;
  /** Lab or doctor where it was done. Free text, may be empty. */
  place: string;
  /** The values under this test, in the order they appear on the sheet. May be empty. */
  values: LabValue[];
  notes: string;
  createdAt: string;
  photos: LabPhoto[];
}

export interface Visit {
  id: string;
  personId: string;
  /** Local calendar day "YYYY-MM-DD". */
  dateKey: string;
  /** "HH:mm" for an appointment, null for a past record. */
  timeKey: string | null;
  doctor: string;
  specialty: string;
  /** Clinic or doctor phone, empty when unknown. Shown as a tap-to-call line. */
  phone: string;
  notes: string;
  status: VisitStatus;
  createdAt: string;
  photos: VisitPhoto[];
}
