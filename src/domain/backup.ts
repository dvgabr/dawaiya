/**
 * The shape of a backup file.
 *
 * Everything the app holds is one JSON document: the rows of every table as
 * they are, plus the photo files themselves as base64 under the same names.
 * One file, because that is what a person can keep: a folder of pieces cannot
 * be handed off a phone without a zip tool, and a backup nobody can move is
 * not a backup.
 *
 * The file carries its own format number and the schema it was written from.
 * Reading it back is strict about the first and forgiving about the second: a
 * backup written by a newer app is refused rather than half-understood.
 */

export const BACKUP_APP = 'dawaiya';
export const BACKUP_FORMAT = 1;

/** One row of one table, as stored. */
export type BackupRow = Record<string, string | number | null>;

export type BackupData = {
  people: BackupRow[];
  medications: BackupRow[];
  doseLog: BackupRow[];
  visits: BackupRow[];
  visitPhotos: BackupRow[];
  labTests: BackupRow[];
  labValues: BackupRow[];
  labPhotos: BackupRow[];
  settings: BackupRow[];
};

export type BackupFile = {
  app: string;
  format: number;
  schema: number;
  exportedAt: string;
  data: BackupData;
  /** File name inside the photos folder, to base64 bytes. */
  photos: Record<string, string>;
  /** Photos whose file was already gone when the copy was made. */
  missingPhotos: number;
};

export type BackupCounts = {
  people: number;
  medications: number;
  doses: number;
  visits: number;
  labTests: number;
  labValues: number;
  photos: number;
};

export function emptyData(): BackupData {
  return {
    people: [],
    medications: [],
    doseLog: [],
    visits: [],
    visitPhotos: [],
    labTests: [],
    labValues: [],
    labPhotos: [],
    settings: [],
  };
}

/** "dawaiya-backup-2026-12-30-0955.json", in local time. */
export function backupFileName(at: Date): string {
  const pad = (value: number) => (value < 10 ? `0${value}` : String(value));
  const day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  const clock = `${pad(at.getHours())}${pad(at.getMinutes())}`;
  return `dawaiya-backup-${day}-${clock}.json`;
}

export function countBackup(file: BackupFile): BackupCounts {
  const data = file.data;
  return {
    people: data.people.length,
    medications: data.medications.length,
    doses: data.doseLog.length,
    visits: data.visits.length,
    labTests: data.labTests.length,
    labValues: data.labValues.length,
    photos: data.labPhotos.length + data.visitPhotos.length,
  };
}

export type ParseFailure =
  | 'empty'
  | 'not-json'
  | 'not-ours'
  | 'newer-format'
  | 'newer-app'
  | 'no-data';

export type ParseResult =
  | { ok: true; file: BackupFile }
  | { ok: false; reason: ParseFailure };

function rows(value: unknown): BackupRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is BackupRow => typeof row === 'object' && row !== null);
}

function photoMap(value: unknown): Record<string, string> {
  const map: Record<string, string> = {};
  if (typeof value !== 'object' || value === null) return map;
  for (const [key, bytes] of Object.entries(value as Record<string, unknown>)) {
    if (typeof bytes === 'string' && bytes.length > 0) map[key] = bytes;
  }
  return map;
}

/**
 * Reads a backup file back. `currentSchema` is the schema this build runs, so a
 * file written by a newer app is refused instead of being half-restored into a
 * database that has since changed shape.
 */
export function parseBackup(text: string, currentSchema: number): ParseResult {
  if (!text.trim()) return { ok: false, reason: 'empty' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not-json' };
  }
  if (typeof raw !== 'object' || raw === null) return { ok: false, reason: 'not-ours' };
  const file = raw as Partial<BackupFile>;
  if (file.app !== BACKUP_APP) return { ok: false, reason: 'not-ours' };
  const format = typeof file.format === 'number' ? file.format : 0;
  if (format < 1 || format > BACKUP_FORMAT) return { ok: false, reason: 'newer-format' };
  const schema = typeof file.schema === 'number' ? file.schema : 0;
  if (schema > currentSchema) return { ok: false, reason: 'newer-app' };
  if (typeof file.data !== 'object' || file.data === null) return { ok: false, reason: 'no-data' };

  const data = file.data as Partial<BackupData>;
  return {
    ok: true,
    file: {
      app: BACKUP_APP,
      format,
      schema,
      exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : '',
      photos: photoMap(file.photos),
      missingPhotos: typeof file.missingPhotos === 'number' ? file.missingPhotos : 0,
      data: {
        people: rows(data.people),
        medications: rows(data.medications),
        doseLog: rows(data.doseLog),
        visits: rows(data.visits),
        visitPhotos: rows(data.visitPhotos),
        labTests: rows(data.labTests),
        labValues: rows(data.labValues),
        labPhotos: rows(data.labPhotos),
        settings: rows(data.settings),
      },
    },
  };
}
