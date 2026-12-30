import * as FileSystem from 'expo-file-system/legacy';

import type { BackupData, BackupFile, BackupRow } from '../domain/backup';
import { BACKUP_APP, BACKUP_FORMAT, emptyData } from '../domain/backup';
import { getDatabase, SCHEMA_VERSION } from './db';

/** The folder the app keeps its photos in, relative to the document directory. */
const PHOTO_FOLDER = 'visits';

type TableSpec = { key: keyof BackupData; table: string; columns: string[] };

/**
 * Every table the app owns, with the columns that travel.
 *
 * The old `value`/`unit`/`reference_range` columns on `lab_tests` are left out
 * on purpose: the values moved to `lab_values`, and carrying both would bring
 * a second copy of the same result back on restore.
 */
const TABLES: TableSpec[] = [
  {
    key: 'people',
    table: 'people',
    columns: ['id', 'name', 'color', 'sort_order', 'created_at'],
  },
  {
    key: 'medications',
    table: 'medications',
    columns: [
      'id',
      'person_id',
      'name',
      'dose',
      'form',
      'times',
      'start_date',
      'duration_days',
      'doses_left',
      'refill_at',
      'notes',
      'food_timing',
      'created_at',
    ],
  },
  {
    key: 'doseLog',
    table: 'dose_log',
    columns: [
      'id',
      'person_id',
      'medication_id',
      'date_key',
      'time_key',
      'scheduled_at',
      'status',
      'action_at',
      'snooze_until',
      'source',
    ],
  },
  {
    key: 'visits',
    table: 'visits',
    columns: [
      'id',
      'person_id',
      'date_key',
      'time_key',
      'doctor',
      'specialty',
      'phone',
      'notes',
      'status',
      'created_at',
    ],
  },
  {
    key: 'visitPhotos',
    table: 'visit_photos',
    columns: ['id', 'visit_id', 'uri', 'created_at'],
  },
  {
    key: 'labTests',
    table: 'lab_tests',
    columns: ['id', 'person_id', 'name', 'date_key', 'place', 'notes', 'created_at'],
  },
  {
    key: 'labValues',
    table: 'lab_values',
    columns: ['id', 'test_id', 'position', 'name', 'value', 'unit', 'reference_range'],
  },
  {
    key: 'labPhotos',
    table: 'lab_photos',
    columns: ['id', 'test_id', 'uri', 'created_at'],
  },
  { key: 'settings', table: 'settings', columns: ['key', 'value'] },
];

function fileNameOf(uri: string): string {
  return uri.split('/').pop() ?? uri;
}

function isLocalPhoto(uri: string): boolean {
  const base = FileSystem.documentDirectory ?? '';
  return base.length > 0 && uri.startsWith(base);
}

/** Every row of every table, in the columns that travel. */
export async function readEverything(): Promise<BackupData> {
  const db = await getDatabase();
  const data = emptyData();
  for (const spec of TABLES) {
    const rows = await db.getAllAsync<Record<string, string | number | null>>(
      `SELECT * FROM ${spec.table}`,
    );
    data[spec.key] = rows.map((row) => {
      const kept: BackupRow = {};
      for (const column of spec.columns) kept[column] = row[column] ?? null;
      return kept;
    });
  }
  return data;
}

/**
 * Reads the photo files into the backup and rewrites their rows to the relative
 * name they will have after a restore. A row whose file is already gone is
 * dropped rather than carried as a broken thumbnail, and counted.
 */
async function packPhotos(
  data: BackupData,
): Promise<{ photos: Record<string, string>; missing: number }> {
  const photos: Record<string, string> = {};
  let missing = 0;
  for (const key of ['labPhotos', 'visitPhotos'] as const) {
    const kept: BackupRow[] = [];
    for (const row of data[key]) {
      const uri = typeof row.uri === 'string' ? row.uri : '';
      if (!uri || !isLocalPhoto(uri)) {
        missing += 1;
        continue;
      }
      try {
        const bytes = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        if (!bytes) {
          missing += 1;
          continue;
        }
        const name = fileNameOf(uri);
        photos[name] = bytes;
        kept.push({ ...row, uri: `${PHOTO_FOLDER}/${name}` });
      } catch {
        missing += 1;
      }
    }
    data[key] = kept;
  }
  return { photos, missing };
}

/** The whole app as one file's worth of text. */
export async function exportBackup(at: Date = new Date()): Promise<BackupFile> {
  const data = await readEverything();
  const packed = await packPhotos(data);
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    schema: SCHEMA_VERSION,
    exportedAt: at.toISOString(),
    data,
    photos: packed.photos,
    missingPhotos: packed.missing,
  };
}

/** Writes the photo bytes back into the app's own folder and returns the new uri. */
async function unpackPhotos(file: BackupFile): Promise<{ data: BackupData; missing: number }> {
  const directory = `${FileSystem.documentDirectory ?? ''}${PHOTO_FOLDER}`;
  const info = await FileSystem.getInfoAsync(directory);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }
  let missing = 0;
  const data = emptyData();
  for (const key of ['labPhotos', 'visitPhotos'] as const) {
    const kept: BackupRow[] = [];
    for (const row of file.data[key]) {
      const relative = typeof row.uri === 'string' ? row.uri : '';
      const name = fileNameOf(relative);
      const bytes = file.photos[name];
      if (!bytes) {
        // The row survives only with the picture it points at.
        missing += 1;
        continue;
      }
      const target = `${directory}/${name}`;
      try {
        await FileSystem.writeAsStringAsync(target, bytes, {
          encoding: FileSystem.EncodingType.Base64,
        });
      } catch {
        missing += 1;
        continue;
      }
      kept.push({ ...row, uri: target });
    }
    data[key] = kept;
  }
  return { data, missing };
}

export type RestoreResult = { rows: number; photos: number; missingPhotos: number };

/**
 * Replaces everything with what the file holds.
 *
 * A restore is "put my phone back the way it was", not "merge two lives": the
 * app has no screen for resolving two of the same person, and a silent merge
 * would leave duplicates the user then has to clean by hand. So the tables are
 * emptied and written again, inside one transaction, and the caller asks first.
 */
export async function restoreBackup(file: BackupFile): Promise<RestoreResult> {
  const unpacked = await unpackPhotos(file);
  const db = await getDatabase();
  let rows = 0;
  await db.withTransactionAsync(async () => {
    for (const spec of TABLES) {
      await db.runAsync(`DELETE FROM ${spec.table}`);
    }
    for (const spec of TABLES) {
      const list = unpacked.data[spec.key];
      for (const row of list) {
        const columns = spec.columns.filter((column) => column in row);
        if (columns.length === 0) continue;
        const placeholders = columns.map(() => '?').join(', ');
        await db.runAsync(
          `INSERT OR REPLACE INTO ${spec.table} (${columns.join(', ')}) VALUES (${placeholders})`,
          ...columns.map((column) => row[column] ?? null),
        );
        rows += 1;
      }
    }
  });
  const photos = unpacked.data.labPhotos.length + unpacked.data.visitPhotos.length;
  return { rows, photos, missingPhotos: unpacked.missing };
}

/* --------------------------------------------------- the file on the phone */

export type SaveOutcome =
  | { ok: true; name: string }
  | { ok: false; reason: 'cancelled' | 'failed' | 'unsupported' };

export type PickOutcome =
  | { ok: true; name: string; text: string }
  | { ok: false; reason: 'cancelled' | 'empty' | 'failed' | 'unsupported' };

const BACKUP_PREFIX = 'dawaiya-backup-';

/**
 * Asks for a folder and writes the file into it.
 *
 * Android's own folder picker is the only way out of the app's sandbox without
 * a sharing library, and it gives a real folder the user chose: he can see the
 * file in his file manager afterwards. iOS has no equivalent through this API,
 * so there the copy stays inside the app.
 */
export async function saveBackupFile(file: BackupFile, name: string): Promise<SaveOutcome> {
  const saf = FileSystem.StorageAccessFramework;
  if (!saf) return { ok: false, reason: 'unsupported' };
  try {
    const permission = await saf.requestDirectoryPermissionsAsync();
    if (!permission.granted) return { ok: false, reason: 'cancelled' };
    const target = await saf.createFileAsync(permission.directoryUri, name, 'application/json');
    await FileSystem.writeAsStringAsync(target, JSON.stringify(file));
    return { ok: true, name };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Asks for the same folder and reads the newest backup in it. */
export async function readNewestBackupFile(): Promise<PickOutcome> {
  const saf = FileSystem.StorageAccessFramework;
  if (!saf) return { ok: false, reason: 'unsupported' };
  try {
    const permission = await saf.requestDirectoryPermissionsAsync();
    if (!permission.granted) return { ok: false, reason: 'cancelled' };
    const entries = await saf.readDirectoryAsync(permission.directoryUri);
    const backups = entries
      .filter((uri) => decodeURIComponent(uri).includes(BACKUP_PREFIX))
      .sort()
      .reverse();
    if (backups.length === 0) return { ok: false, reason: 'empty' };
    const text = await FileSystem.readAsStringAsync(backups[0], {
      encoding: FileSystem.EncodingType.UTF8,
    });
    const decoded = decodeURIComponent(backups[0]);
    return { ok: true, name: decoded.split('/').pop() ?? decoded, text };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
