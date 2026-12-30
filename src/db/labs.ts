import type { LabPhoto, LabTest, LabValue } from '../domain/types';
import { getDatabase, newId } from './db';

interface LabRow {
  id: string;
  person_id: string;
  name: string;
  date_key: string;
  place: string;
  notes: string;
  created_at: string;
}

interface LabValueRow {
  id: string;
  test_id: string;
  position: number;
  name: string;
  value: string;
  unit: string;
  reference_range: string;
}

interface LabPhotoRow {
  id: string;
  test_id: string;
  uri: string;
  created_at: string;
}

function toPhoto(row: LabPhotoRow): LabPhoto {
  return { id: row.id, testId: row.test_id, uri: row.uri, createdAt: row.created_at };
}

function toValue(row: LabValueRow): LabValue {
  return {
    id: row.id,
    name: row.name,
    value: row.value,
    unit: row.unit,
    referenceRange: row.reference_range,
  };
}

function toTest(row: LabRow, values: LabValue[], photos: LabPhoto[]): LabTest {
  return {
    id: row.id,
    personId: row.person_id,
    name: row.name,
    dateKey: row.date_key,
    place: row.place,
    values,
    notes: row.notes,
    createdAt: row.created_at,
    photos,
  };
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const list = groups.get(key(row)) ?? [];
    list.push(row);
    groups.set(key(row), list);
  }
  return groups;
}

export async function listLabTests(personId?: string): Promise<LabTest[]> {
  const db = await getDatabase();
  const rows = personId
    ? await db.getAllAsync<LabRow>(
        'SELECT * FROM lab_tests WHERE person_id = ? ORDER BY date_key DESC, created_at DESC',
        personId,
      )
    : await db.getAllAsync<LabRow>(
        'SELECT * FROM lab_tests ORDER BY date_key DESC, created_at DESC',
      );
  const photos = await db.getAllAsync<LabPhotoRow>(
    'SELECT * FROM lab_photos ORDER BY created_at ASC',
  );
  const values = await db.getAllAsync<LabValueRow>(
    'SELECT * FROM lab_values ORDER BY test_id ASC, position ASC',
  );
  const photosByTest = groupBy(photos, (photo) => photo.test_id);
  const valuesByTest = groupBy(values, (value) => value.test_id);
  return rows.map((row) =>
    toTest(
      row,
      (valuesByTest.get(row.id) ?? []).map(toValue),
      (photosByTest.get(row.id) ?? []).map(toPhoto),
    ),
  );
}

/**
 * Writes the test and replaces its values in one go: the values are a list the
 * user edited on screen, so the saved list is the whole truth for that test.
 */
export async function saveLabTest(test: LabTest): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO lab_tests (id, person_id, name, date_key, place, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       person_id = excluded.person_id,
       name = excluded.name,
       date_key = excluded.date_key,
       place = excluded.place,
       notes = excluded.notes`,
    test.id,
    test.personId,
    test.name,
    test.dateKey,
    test.place,
    test.notes,
    test.createdAt,
  );
  await db.runAsync('DELETE FROM lab_values WHERE test_id = ?', test.id);
  for (const [position, value] of test.values.entries()) {
    await db.runAsync(
      `INSERT INTO lab_values (id, test_id, position, name, value, unit, reference_range)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      value.id,
      test.id,
      position,
      value.name,
      value.value,
      value.unit,
      value.referenceRange,
    );
  }
}

export async function deleteLabTest(testId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM lab_values WHERE test_id = ?', testId);
  await db.runAsync('DELETE FROM lab_photos WHERE test_id = ?', testId);
  await db.runAsync('DELETE FROM lab_tests WHERE id = ?', testId);
}

export async function addLabPhoto(testId: string, uri: string): Promise<LabPhoto> {
  const db = await getDatabase();
  const photo: LabPhoto = {
    id: newId('labphoto'),
    testId,
    uri,
    createdAt: new Date().toISOString(),
  };
  await db.runAsync(
    'INSERT INTO lab_photos (id, test_id, uri, created_at) VALUES (?, ?, ?, ?)',
    photo.id,
    photo.testId,
    photo.uri,
    photo.createdAt,
  );
  return photo;
}

export async function deleteLabPhoto(photoId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM lab_photos WHERE id = ?', photoId);
}
