import {
  BACKUP_APP,
  BACKUP_FORMAT,
  backupFileName,
  countBackup,
  emptyData,
  parseBackup,
  type BackupFile,
} from './backup';

function makeFile(overrides: Partial<BackupFile> = {}): BackupFile {
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    schema: 7,
    exportedAt: '2026-12-30T09:55:00.000Z',
    photos: {},
    missingPhotos: 0,
    data: emptyData(),
    ...overrides,
  };
}

describe('backupFileName', () => {
  it('stamps the local day and time, in an order that sorts', () => {
    expect(backupFileName(new Date(2026, 11, 30, 9, 5))).toBe('dawaiya-backup-2026-12-30-0905.json');
    expect(backupFileName(new Date(2026, 0, 2, 23, 59))).toBe('dawaiya-backup-2026-01-02-2359.json');
  });
});

describe('countBackup', () => {
  it('counts every kind of thing the file carries', () => {
    const file = makeFile({
      data: {
        ...emptyData(),
        people: [{ id: 'p1' }, { id: 'p2' }],
        medications: [{ id: 'm1' }],
        doseLog: [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }],
        visits: [{ id: 'v1' }],
        labTests: [{ id: 't1' }],
        labValues: [{ id: 't1v1' }, { id: 't1v2' }],
        labPhotos: [{ id: 'lp1' }],
        visitPhotos: [{ id: 'vp1' }, { id: 'vp2' }],
      },
    });
    expect(countBackup(file)).toEqual({
      people: 2,
      medications: 1,
      doses: 3,
      visits: 1,
      labTests: 1,
      labValues: 2,
      photos: 3,
    });
  });
});

describe('parseBackup', () => {
  it('reads back what it wrote', () => {
    const file = makeFile({
      photos: { '1-a.jpg': 'AAAA' },
      missingPhotos: 2,
      data: { ...emptyData(), people: [{ id: 'p1', name: 'أحمد', color: '#123', sort_order: 0, created_at: 'x' }] },
    });
    const result = parseBackup(JSON.stringify(file), 7);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.data.people).toHaveLength(1);
    expect(result.file.data.people[0].name).toBe('أحمد');
    expect(result.file.photos['1-a.jpg']).toBe('AAAA');
    expect(result.file.missingPhotos).toBe(2);
  });

  it('fills in the tables a file does not mention', () => {
    const result = parseBackup(
      JSON.stringify({ app: BACKUP_APP, format: 1, schema: 7, data: { people: [{ id: 'p1' }] } }),
      7,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.data.labValues).toEqual([]);
    expect(result.file.data.settings).toEqual([]);
    expect(result.file.photos).toEqual({});
  });

  it('drops rows and photo entries that are not the shape it expects', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        format: 1,
        schema: 7,
        data: { people: [{ id: 'p1' }, 'nope', null, 5] },
        photos: { 'a.jpg': 'AAAA', 'b.jpg': '', 'c.jpg': 12 },
      }),
      7,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.data.people).toHaveLength(1);
    expect(Object.keys(result.file.photos)).toEqual(['a.jpg']);
  });

  it('says why it cannot read a file instead of half-reading it', () => {
    expect(parseBackup('   ', 7)).toEqual({ ok: false, reason: 'empty' });
    expect(parseBackup('not json at all', 7)).toEqual({ ok: false, reason: 'not-json' });
    expect(parseBackup(JSON.stringify({ app: 'other', format: 1, data: {} }), 7)).toEqual({
      ok: false,
      reason: 'not-ours',
    });
    expect(parseBackup(JSON.stringify({ app: BACKUP_APP, format: 99, data: {} }), 7)).toEqual({
      ok: false,
      reason: 'newer-format',
    });
    expect(
      parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1, schema: 8, data: {} }), 7),
    ).toEqual({ ok: false, reason: 'newer-app' });
    expect(parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1, schema: 7 }), 7)).toEqual({
      ok: false,
      reason: 'no-data',
    });
  });

  it('accepts a file written by an older schema', () => {
    const result = parseBackup(
      JSON.stringify({ app: BACKUP_APP, format: 1, schema: 5, data: { people: [] } }),
      7,
    );
    expect(result.ok).toBe(true);
  });
});
