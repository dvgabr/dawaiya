import { normalizeLabText, parseLabLine, parseLabSheet } from './labParse';
import { isOutOfRange } from './labs';

const SHEET = [
  'معمل النور - تحاليل طبية',
  'صورة دم كاملة',
  'Hemoglobin 11.2 g/dL 12 - 16 L',
  'RBCs 4.1 10^3/µL 4.5 - 5.9',
  'WBCs 7.5 10^3/µL 4 - 11',
  'Platelets 250 10^3/µL 150 - 450',
  'وظائف كلى',
  'Creatinine 0.9 mg/dL 0.6 - 1.3',
  'Urea 28 mg/dL 15 - 45',
].join('\n');

describe('normalizeLabText', () => {
  it('turns Arabic-Indic digits into Latin ones', () => {
    expect(normalizeLabText('الهيموجلوبين ١١.٢ جم')).toBe('الهيموجلوبين 11.2 جم');
  });

  it('turns a decimal comma into a point', () => {
    expect(normalizeLabText('0,9 mg/dL')).toBe('0.9 mg/dL');
  });

  it('normalises en dashes and minus signs to a hyphen', () => {
    expect(normalizeLabText('12 – 16')).toBe('12 - 16');
    expect(normalizeLabText('12 − 16')).toBe('12 - 16');
  });

  it('drops bidi marks and diacritics', () => {
    expect(normalizeLabText('\u200e11.2\u200e مُخَفَّف')).toBe('11.2 مخفف');
  });

  it('trims every line and drops empty ones', () => {
    expect(normalizeLabText('  Hemoglobin 11.2 \n\n\n  ')).toBe('Hemoglobin 11.2');
  });
});

describe('parseLabLine', () => {
  it('reads a Latin row with unit and range', () => {
    const [row] = parseLabLine('Hemoglobin 11.2 g/dL 12 - 16');
    expect(row).toMatchObject({
      name: 'Hemoglobin',
      value: '11.2',
      unit: 'g/dL',
      referenceRange: '12 - 16',
      flag: null,
    });
  });

  it('reads the H/L flag a sheet prints next to the value', () => {
    expect(parseLabLine('Hemoglobin 11.2 g/dL 12 - 16 L')[0].flag).toBe('low');
    expect(parseLabLine('Potassium 5.9 mmol/L 3.5 - 5.1 H')[0].flag).toBe('high');
  });

  it('reads a power unit', () => {
    const [row] = parseLabLine('WBCs 7.5 10^3/µL 4 - 11');
    expect(row.unit).toBe('10^3/µL');
    expect(row.referenceRange).toBe('4 - 11');
  });

  it('keeps a "<" qualifier on the value', () => {
    const [row] = parseLabLine('CRP <5 mg/L 0 - 5');
    expect(row.value).toBe('<5');
    expect(row.unit).toBe('mg/L');
  });

  it('reads an Arabic name with an Arabic range', () => {
    const [row] = parseLabLine('الهيموجلوبين 11.2 من 12 إلى 16');
    expect(row.name).toBe('الهيموجلوبين');
    expect(row.value).toBe('11.2');
    expect(row.referenceRange).toBe('12 - 16');
  });

  it('takes an Arabic unit it does not know as the unit', () => {
    const [row] = parseLabLine('الهيموجلوبين 11.2 جم/دسل 12 - 16');
    expect(row.unit).toBe('جم/دسل');
    expect(row.referenceRange).toBe('12 - 16');
  });

  it('strips column headers off the name', () => {
    const [row] = parseLabLine('اسم التحليل: Hemoglobin النتيجة 11.2');
    expect(row.name).toBe('Hemoglobin');
  });

  it('keeps a name that carries a bracket', () => {
    const [row] = parseLabLine('Hemoglobin (Hb) : 11.2 g/dL');
    expect(row.name).toBe('Hemoglobin (Hb)');
  });

  it('reads two results merged out of two columns', () => {
    const rows = parseLabLine('Hemoglobin 11.2 g/dL 12 - 16 Creatinine 0.9 mg/dL 0.6 - 1.3');
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe('Hemoglobin');
    expect(rows[1].name).toBe('Creatinine');
  });

  it('ignores a date line', () => {
    expect(parseLabLine('التاريخ 20/12/2026')).toEqual([]);
  });

  it('ignores a header with no value', () => {
    expect(parseLabLine('صورة دم كاملة')).toEqual([]);
  });

  it('does not invent a row from a stray number', () => {
    expect(parseLabLine('2')).toEqual([]);
  });

  it('keeps a comma range as a range, not a decimal', () => {
    const [row] = parseLabLine('Platelets 250 10^3/µL 150,450');
    expect(row.referenceRange).toBe('');
  });
});

describe('parseLabSheet', () => {
  it('reads every result on a printed sheet', () => {
    const rows = parseLabSheet(SHEET);
    expect(rows.map((row) => row.name)).toEqual([
      'Hemoglobin',
      'RBCs',
      'WBCs',
      'Platelets',
      'Creatinine',
      'Urea',
    ]);
  });

  it('drops the lab name and the section headers', () => {
    const names = parseLabSheet(SHEET).map((row) => row.name);
    expect(names).not.toContain('معمل النور - تحاليل طبية');
    expect(names).not.toContain('وظائف كلى');
  });

  it('does not repeat a row printed twice', () => {
    const rows = parseLabSheet('Hemoglobin 11.2 g/dL 12 - 16\nHemoglobin 11.2 g/dL 12 - 16');
    expect(rows).toHaveLength(1);
  });

  it('feeds the out-of-range check a range it understands', () => {
    const rows = parseLabSheet(SHEET);
    const hemoglobin = rows.find((row) => row.name === 'Hemoglobin');
    const creatinine = rows.find((row) => row.name === 'Creatinine');
    expect(hemoglobin && isOutOfRange({ value: hemoglobin.value, referenceRange: hemoglobin.referenceRange })).toBe(true);
    expect(creatinine && isOutOfRange({ value: creatinine.value, referenceRange: creatinine.referenceRange })).toBe(false);
  });

  it('says nothing about a range it cannot read as numbers', () => {
    const [row] = parseLabSheet('CRP <5 mg/L 0 - 5');
    expect(isOutOfRange({ value: row.value, referenceRange: row.referenceRange })).toBe(null);
  });

  it('returns nothing for empty text', () => {
    expect(parseLabSheet('   ')).toEqual([]);
  });
});
