import type { LabPhoto, LabTest } from '../domain/types';
import { getDatabase, newId } from './db';

interface LabRow {
  id: string;
  person_id: string;
  name: string;
  date_key: string;
  place: string;
  value: string;
  unit: string;
  reference_range: string;
  notes: string;
  created_at: string;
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

function toTest(row: LabRow, photos: LabPhoto[]): LabTest {
  return {
    id: row.id,
    personId: row.person_id,
    name: row.name,
    dateKey: row.date_key,
    place: row.place,
    value: row.value,
    unit: row.unit,
    referenceRange: row.reference_range,
    notes: row.notes,
    createdAt: row.created_at,
    photos,
  };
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
  const byTest = new Map<string, LabPhoto[]>();
  for (const photo of photos) {
    const list = byTest.get(photo.test_id) ?? [];
    list.push(toPhoto(photo));
    byTest.set(photo.test_id, list);
  }
  return rows.map((row) => toTest(row, byTest.get(row.id) ?? []));
}

export async function saveLabTest(test: LabTest): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO lab_tests
       (id, person_id, name, date_key, place, value, unit, reference_range, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       person_id = excluded.person_id,
       name = excluded.name,
       date_key = excluded.date_key,
       place = excluded.place,
       value = excluded.value,
       unit = excluded.unit,
       reference_range = excluded.reference_range,
       notes = excluded.notes`,
    test.id,
    test.personId,
    test.name,
    test.dateKey,
    test.place,
    test.value,
    test.unit,
    test.referenceRange,
    test.notes,
    test.createdAt,
  );
}

export async function deleteLabTest(testId: string): Promise<void> {
  const db = await getDatabase();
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
