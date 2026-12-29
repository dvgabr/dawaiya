import type { Visit, VisitPhoto, VisitStatus } from '../domain/types';
import { getDatabase, newId } from './db';

interface VisitRow {
  id: string;
  person_id: string;
  date_key: string;
  time_key: string | null;
  doctor: string;
  specialty: string;
  phone: string;
  notes: string;
  status: string;
  created_at: string;
}

interface PhotoRow {
  id: string;
  visit_id: string;
  uri: string;
  created_at: string;
}

function toPhoto(row: PhotoRow): VisitPhoto {
  return { id: row.id, visitId: row.visit_id, uri: row.uri, createdAt: row.created_at };
}

function toVisit(row: VisitRow, photos: VisitPhoto[]): Visit {
  return {
    id: row.id,
    personId: row.person_id,
    dateKey: row.date_key,
    timeKey: row.time_key,
    doctor: row.doctor,
    specialty: row.specialty,
    phone: row.phone ?? '',
    notes: row.notes,
    status: row.status as VisitStatus,
    createdAt: row.created_at,
    photos,
  };
}

export async function listVisits(personId?: string): Promise<Visit[]> {
  const db = await getDatabase();
  const rows = personId
    ? await db.getAllAsync<VisitRow>(
        'SELECT * FROM visits WHERE person_id = ? ORDER BY date_key DESC, COALESCE(time_key, "") DESC',
        personId,
      )
    : await db.getAllAsync<VisitRow>(
        'SELECT * FROM visits ORDER BY date_key DESC, COALESCE(time_key, "") DESC',
      );
  const photos = await db.getAllAsync<PhotoRow>('SELECT * FROM visit_photos ORDER BY created_at ASC');
  const byVisit = new Map<string, VisitPhoto[]>();
  for (const photo of photos) {
    const list = byVisit.get(photo.visit_id) ?? [];
    list.push(toPhoto(photo));
    byVisit.set(photo.visit_id, list);
  }
  return rows.map((row) => toVisit(row, byVisit.get(row.id) ?? []));
}

export async function saveVisit(visit: Visit): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO visits (id, person_id, date_key, time_key, doctor, specialty, phone, notes, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       person_id = excluded.person_id,
       date_key = excluded.date_key,
       time_key = excluded.time_key,
       doctor = excluded.doctor,
       specialty = excluded.specialty,
       phone = excluded.phone,
       notes = excluded.notes,
       status = excluded.status`,
    visit.id,
    visit.personId,
    visit.dateKey,
    visit.timeKey,
    visit.doctor,
    visit.specialty,
    visit.phone,
    visit.notes,
    visit.status,
    visit.createdAt,
  );
}

export async function deleteVisit(visitId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM visit_photos WHERE visit_id = ?', visitId);
  await db.runAsync('DELETE FROM visits WHERE id = ?', visitId);
}

export async function addVisitPhoto(visitId: string, uri: string): Promise<VisitPhoto> {
  const db = await getDatabase();
  const photo: VisitPhoto = {
    id: newId('photo'),
    visitId,
    uri,
    createdAt: new Date().toISOString(),
  };
  await db.runAsync(
    'INSERT INTO visit_photos (id, visit_id, uri, created_at) VALUES (?, ?, ?, ?)',
    photo.id,
    photo.visitId,
    photo.uri,
    photo.createdAt,
  );
  return photo;
}

export async function deleteVisitPhoto(photoId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM visit_photos WHERE id = ?', photoId);
}

export async function setVisitStatus(visitId: string, status: VisitStatus): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE visits SET status = ? WHERE id = ?', status, visitId);
}
