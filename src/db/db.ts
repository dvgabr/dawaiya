import * as SQLite from 'expo-sqlite';

import type {
  AppSettings,
  DoseLogEntry,
  DoseSource,
  DoseStatus,
  Lang,
  MedForm,
  Medication,
  Occurrence,
  Person,
} from '../domain/types';
import { DEFAULT_GRACE_MINUTES, DEFAULT_SNOOZE_MINUTES, DEFAULT_WINDOW_DAYS } from '../domain/schedule';

const DB_NAME = 'dawaiya.db';
export const SCHEMA_VERSION = 7;

let database: SQLite.SQLiteDatabase | null = null;

export const DEFAULT_SETTINGS: AppSettings = {
  lang: 'ar',
  snoozeMinutes: DEFAULT_SNOOZE_MINUTES,
  graceMinutes: DEFAULT_GRACE_MINUTES,
  windowDays: DEFAULT_WINDOW_DAYS,
};

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (database) return database;
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrate(db);
  database = db;
  return db;
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  if (current < 1) {
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS medications (
      id TEXT PRIMARY KEY NOT NULL,
      person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      dose TEXT NOT NULL DEFAULT '',
      form TEXT NOT NULL DEFAULT 'tablet',
      times TEXT NOT NULL DEFAULT '[]',
      start_date TEXT NOT NULL,
      duration_days INTEGER,
      doses_left INTEGER,
      notes TEXT NOT NULL DEFAULT '',
      food_timing TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_medications_person ON medications(person_id);

    CREATE TABLE IF NOT EXISTS dose_log (
      id TEXT PRIMARY KEY NOT NULL,
      person_id TEXT NOT NULL,
      medication_id TEXT NOT NULL,
      date_key TEXT NOT NULL,
      time_key TEXT NOT NULL,
      scheduled_at TEXT NOT NULL,
      status TEXT NOT NULL,
      action_at TEXT NOT NULL,
      snooze_until TEXT,
      source TEXT NOT NULL,
      UNIQUE (medication_id, scheduled_at)
    );

    CREATE INDEX IF NOT EXISTS idx_dose_log_date ON dose_log(date_key);
    CREATE INDEX IF NOT EXISTS idx_dose_log_med ON dose_log(medication_id, scheduled_at);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  }

  if (current < 3) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS visits (
        id TEXT PRIMARY KEY NOT NULL,
        person_id TEXT NOT NULL,
        date_key TEXT NOT NULL,
        time_key TEXT,
        doctor TEXT NOT NULL DEFAULT '',
        specialty TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'planned',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_visits_person ON visits(person_id);
      CREATE TABLE IF NOT EXISTS visit_photos (
        id TEXT PRIMARY KEY NOT NULL,
        visit_id TEXT NOT NULL,
        uri TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_visit_photos_visit ON visit_photos(visit_id);
    `);
  }

  if (current < 2) {
    // Existing installs get the new column; fresh ones already have it.
    try {
      await db.execAsync('ALTER TABLE medications ADD COLUMN food_timing TEXT');
    } catch {
      // Column already there.
    }
  }

  if (current < 4) {
    // Visit records gained a clinic/doctor phone number.
    try {
      await db.execAsync("ALTER TABLE visits ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
    } catch {
      // Column already there.
    }
  }

  if (current < 5) {
    // Stock tracking gained a "warn me at" level.
    try {
      await db.execAsync('ALTER TABLE medications ADD COLUMN refill_at INTEGER');
    } catch {
      // Column already there.
    }
  }

  if (current < 6) {
    // Lab tests: a new log with its own photos.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS lab_tests (
        id TEXT PRIMARY KEY NOT NULL,
        person_id TEXT NOT NULL,
        name TEXT NOT NULL,
        date_key TEXT NOT NULL,
        place TEXT NOT NULL DEFAULT '',
        value TEXT NOT NULL DEFAULT '',
        unit TEXT NOT NULL DEFAULT '',
        reference_range TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lab_tests_person ON lab_tests(person_id);
      CREATE INDEX IF NOT EXISTS idx_lab_tests_date ON lab_tests(date_key);
      CREATE TABLE IF NOT EXISTS lab_photos (
        id TEXT PRIMARY KEY NOT NULL,
        test_id TEXT NOT NULL,
        uri TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lab_photos_test ON lab_photos(test_id);
    `);
  }

  if (current < 7) {
    // A lab test became the sheet-level thing, holding one value per measured
    // result. Every row that already had a result keeps it as its one value,
    // so nothing is lost and nothing has to be typed again.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS lab_values (
        id TEXT PRIMARY KEY NOT NULL,
        test_id TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL DEFAULT '',
        value TEXT NOT NULL DEFAULT '',
        unit TEXT NOT NULL DEFAULT '',
        reference_range TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS idx_lab_values_test ON lab_values(test_id);
    `);
    await db.execAsync(`
      INSERT OR IGNORE INTO lab_values (id, test_id, position, name, value, unit, reference_range)
      SELECT id || ':v0', id, 0, '', value, unit, reference_range
        FROM lab_tests
       WHERE TRIM(value) <> '' OR TRIM(unit) <> '' OR TRIM(reference_range) <> '';
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

export function newId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

/* ------------------------------------------------------------------ people */

interface PersonRow {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
}

function toPerson(row: PersonRow): Person {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export async function listPeople(): Promise<Person[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PersonRow>(
    'SELECT * FROM people ORDER BY sort_order ASC, created_at ASC',
  );
  return rows.map(toPerson);
}

export async function getPerson(id: string): Promise<Person | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PersonRow>('SELECT * FROM people WHERE id = ?', id);
  return row ? toPerson(row) : null;
}

export async function savePerson(person: Person): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO people (id, name, color, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color, sort_order = excluded.sort_order`,
    person.id,
    person.name,
    person.color,
    person.sortOrder,
    person.createdAt,
  );
}

export async function deletePerson(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM medications WHERE person_id = ?', id);
  await db.runAsync('DELETE FROM dose_log WHERE person_id = ?', id);
  await db.runAsync('DELETE FROM people WHERE id = ?', id);
}

export async function nextPersonSortOrder(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ max_order: number | null }>(
    'SELECT MAX(sort_order) AS max_order FROM people',
  );
  return (row?.max_order ?? -1) + 1;
}

/* ------------------------------------------------------------- medications */

interface MedicationRow {
  id: string;
  person_id: string;
  name: string;
  dose: string;
  form: string;
  times: string;
  start_date: string;
  duration_days: number | null;
  doses_left: number | null;
  refill_at: number | null;
  notes: string;
  food_timing: string | null;
  created_at: string;
}

function toMedication(row: MedicationRow): Medication {
  let times: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.times);
    if (Array.isArray(parsed)) times = parsed.filter((value): value is string => typeof value === 'string');
  } catch {
    times = [];
  }
  return {
    id: row.id,
    personId: row.person_id,
    name: row.name,
    dose: row.dose,
    form: row.form as MedForm,
    times,
    startDate: row.start_date,
    durationDays: row.duration_days,
    dosesLeft: row.doses_left,
    refillAt: row.refill_at ?? null,
    notes: row.notes,
    foodTiming: (row.food_timing as Medication['foodTiming']) ?? null,
    createdAt: row.created_at,
  };
}

export async function listMedications(personId?: string): Promise<Medication[]> {
  const db = await getDatabase();
  const rows = personId
    ? await db.getAllAsync<MedicationRow>(
        'SELECT * FROM medications WHERE person_id = ? ORDER BY created_at ASC',
        personId,
      )
    : await db.getAllAsync<MedicationRow>('SELECT * FROM medications ORDER BY created_at ASC');
  return rows.map(toMedication);
}

export async function getMedication(id: string): Promise<Medication | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<MedicationRow>('SELECT * FROM medications WHERE id = ?', id);
  return row ? toMedication(row) : null;
}

export async function saveMedication(med: Medication): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO medications
       (id, person_id, name, dose, form, times, start_date, duration_days, doses_left, refill_at, notes, food_timing, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       person_id = excluded.person_id,
       name = excluded.name,
       dose = excluded.dose,
       form = excluded.form,
       times = excluded.times,
       start_date = excluded.start_date,
       duration_days = excluded.duration_days,
       doses_left = excluded.doses_left,
       refill_at = excluded.refill_at,
       notes = excluded.notes,
       food_timing = excluded.food_timing`,
    med.id,
    med.personId,
    med.name,
    med.dose,
    med.form,
    JSON.stringify(med.times),
    med.startDate,
    med.durationDays,
    med.dosesLeft,
    med.refillAt ?? null,
    med.notes,
    med.foodTiming ?? null,
    med.createdAt,
  );
}

export async function deleteMedication(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM dose_log WHERE medication_id = ?', id);
  await db.runAsync('DELETE FROM medications WHERE id = ?', id);
}

/* ------------------------------------------------------------------- log */

interface LogRow {
  id: string;
  person_id: string;
  medication_id: string;
  date_key: string;
  time_key: string;
  scheduled_at: string;
  status: string;
  action_at: string;
  snooze_until: string | null;
  source: string;
}

function toLogEntry(row: LogRow): DoseLogEntry {
  return {
    id: row.id,
    personId: row.person_id,
    medicationId: row.medication_id,
    dateKey: row.date_key,
    timeKey: row.time_key,
    scheduledAt: row.scheduled_at,
    status: row.status as DoseStatus,
    actionAt: row.action_at,
    snoozeUntil: row.snooze_until,
    source: row.source as DoseSource,
  };
}

export async function listLogForRange(fromKey: string, toKey: string): Promise<DoseLogEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LogRow>(
    'SELECT * FROM dose_log WHERE date_key >= ? AND date_key <= ? ORDER BY scheduled_at ASC',
    fromKey,
    toKey,
  );
  return rows.map(toLogEntry);
}

export async function getLogEntry(
  medicationId: string,
  scheduledAt: string,
): Promise<DoseLogEntry | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<LogRow>(
    'SELECT * FROM dose_log WHERE medication_id = ? AND scheduled_at = ?',
    medicationId,
    scheduledAt,
  );
  return row ? toLogEntry(row) : null;
}

export interface RecordActionInput {
  occurrence: Occurrence;
  status: DoseStatus;
  source: DoseSource;
  now: Date;
  snoozeUntil?: Date | null;
}

export interface RecordActionResult {
  /** Stock before and after the write, null when the medication is not tracked. */
  stockBefore: number | null;
  stockAfter: number | null;
}

/**
 * Writes the action for exactly one scheduled dose. The unique key
 * (medication_id, scheduled_at) makes this safe to run twice from a
 * notification action and a screen tap at the same moment.
 */
export async function recordDoseAction(input: RecordActionInput): Promise<RecordActionResult> {
  const { occurrence, status, source, now } = input;
  const db = await getDatabase();
  const existing = await getLogEntry(occurrence.medicationId, occurrence.scheduledAt);
  const id = existing?.id ?? newId('log');
  const snoozeUntil = status === 'snoozed' ? (input.snoozeUntil?.toISOString() ?? null) : null;
  const stockRow = await db.getFirstAsync<{ doses_left: number | null }>(
    'SELECT doses_left FROM medications WHERE id = ?',
    occurrence.medicationId,
  );
  const stockBefore = stockRow?.doses_left ?? null;
  let stockAfter = stockBefore;

  await db.runAsync(
    `INSERT INTO dose_log
       (id, person_id, medication_id, date_key, time_key, scheduled_at, status, action_at, snooze_until, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(medication_id, scheduled_at) DO UPDATE SET
       status = excluded.status,
       action_at = excluded.action_at,
       snooze_until = excluded.snooze_until,
       source = excluded.source`,
    id,
    occurrence.personId,
    occurrence.medicationId,
    occurrence.dateKey,
    occurrence.timeKey,
    occurrence.scheduledAt,
    status,
    now.toISOString(),
    snoozeUntil,
    source,
  );

  if (status === 'taken' && existing?.status !== 'taken') {
    await db.runAsync(
      `UPDATE medications
          SET doses_left = CASE WHEN doses_left > 0 THEN doses_left - 1 ELSE 0 END
        WHERE id = ? AND doses_left IS NOT NULL`,
      occurrence.medicationId,
    );
    if (stockBefore !== null) stockAfter = Math.max(0, stockBefore - 1);
  }

  return { stockBefore, stockAfter };
}

/** Removes the recorded action so the dose reads as pending again. */
export async function clearDoseAction(occurrence: Occurrence): Promise<void> {
  const db = await getDatabase();
  const existing = await getLogEntry(occurrence.medicationId, occurrence.scheduledAt);
  if (!existing) return;
  await db.runAsync('DELETE FROM dose_log WHERE id = ?', existing.id);
  if (existing.status === 'taken') {
    await db.runAsync(
      'UPDATE medications SET doses_left = doses_left + 1 WHERE id = ? AND doses_left IS NOT NULL',
      occurrence.medicationId,
    );
  }
}

/** Every log row inside the rolling window, for the Today screen. */
export async function listLogAround(dateKey: string, days: number): Promise<DoseLogEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LogRow>(
    'SELECT * FROM dose_log WHERE date_key >= ? AND date_key <= ? ORDER BY scheduled_at ASC',
    dateKey,
    addDaysKey(dateKey, Math.max(0, days)),
  );
  return rows.map(toLogEntry);
}

function addDaysKey(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day + days, 12, 0, 0, 0);
  const pad = (value: number) => (value < 10 ? `0${value}` : String(value));
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/* -------------------------------------------------------------- settings */

export async function getSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT * FROM settings');
  const stored: Record<string, string> = {};
  for (const row of rows) stored[row.key] = row.value;

  const lang: Lang = stored.lang === 'en' ? 'en' : 'ar';
  const snooze = Number(stored.snoozeMinutes);
  const grace = Number(stored.graceMinutes);
  const windowDays = Number(stored.windowDays);
  return {
    lang,
    snoozeMinutes: Number.isFinite(snooze) && snooze > 0 ? snooze : DEFAULT_SETTINGS.snoozeMinutes,
    graceMinutes: Number.isFinite(grace) && grace >= 0 ? grace : DEFAULT_SETTINGS.graceMinutes,
    windowDays: Number.isFinite(windowDays) && windowDays > 0 ? windowDays : DEFAULT_SETTINGS.windowDays,
  };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDatabase();
  const entries: [string, string][] = [
    ['lang', settings.lang],
    ['snoozeMinutes', String(settings.snoozeMinutes)],
    ['graceMinutes', String(settings.graceMinutes)],
    ['windowDays', String(settings.windowDays)],
  ];
  for (const [key, value] of entries) {
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value,
    );
  }
}
