/**
 * Reading a pasted lab sheet into rows.
 *
 * Lab sheets in Egypt are usually a printout with a column of test names, a
 * column of values, a unit, and a reference range, often with Arabic headers
 * and Latin units, sometimes with Arabic-Indic digits or a comma as the
 * decimal separator. The text here comes from the phone's own text selection
 * (Live Text on iOS, Lens on Android) or from a scanner, so the job is to be
 * forgiving about the small differences and strict about the numbers.
 *
 * Nothing in here decides what is saved: every row it produces is a suggestion
 * the user confirms in the import screen, and a row without a name or without
 * a value is dropped instead of guessed.
 */

export type LabFlag = 'high' | 'low';

export type ParsedLabRow = {
  /** The test name as printed, with header noise trimmed off. */
  name: string;
  /** The value as printed, keeping a "<" or ">" qualifier when there is one. */
  value: string;
  unit: string;
  /** A plain "low - high" range, or empty when the sheet has none. */
  referenceRange: string;
  flag: LabFlag | null;
  /** The line it came from, so the user can see where a row was read. */
  source: string;
};

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EXTENDED_INDIC = '۰۱۲۳۴۵۶۷۸۹';

/** Common lab units. Longest first so "mg/dL" wins over "mg" and "g". */
const PLAIN_UNITS = [
  'cells/µL',
  'cells/uL',
  'g/100mL',
  'mmol/mol',
  'mOsm/kg',
  'mIU/mL',
  'µIU/mL',
  'uIU/mL',
  'mmol/L',
  'µmol/L',
  'umol/L',
  'nmol/L',
  'pmol/L',
  'mcg/dL',
  'µg/dL',
  'ug/dL',
  'mg/dL',
  'ng/mL',
  'pg/mL',
  'mg/mL',
  'mEq/L',
  'mIU/L',
  'µIU/L',
  'uIU/L',
  'IU/mL',
  'IU/L',
  'U/mL',
  'ng/dL',
  'pg/dL',
  'µg/L',
  'ug/L',
  'mg/L',
  'mg/g',
  'g/dL',
  'g/L',
  'mm/hr',
  'copies/mL',
  'kg/m2',
  'mm/h',
  'mm3',
  'sec',
  'ratio',
  'index',
  'log10',
  'dL',
  'mL',
  'fL',
  'pg',
  'ng',
  'mg',
  'mcg',
  'µg',
  'ug',
  'bpm',
  '‰',
  '%',
];

/** Units with a power or a slash that a plain list cannot spell. */
const SHAPED_UNITS: RegExp[] = [
  /^(?:x\s*)?10\s*\^?\s*\d+\s*\/\s*(?:µL|uL|mm3|L)/i,
  /^(?:x\s*)?10\s*\^?\s*\d+/i,
  /^\/\s*(?:hpf|HPF|field|µL|uL)/i,
];

const FLAGS: { pattern: RegExp; flag: LabFlag }[] = [
  { pattern: /^(?:H|HIGH)\b/i, flag: 'high' },
  { pattern: /^(?:L|LOW)\b/i, flag: 'low' },
  { pattern: /^(?:عالي|مرتفع)\b/, flag: 'high' },
  { pattern: /^(?:منخفض|واطي)\b/, flag: 'low' },
];

/** Words a sheet uses as column headers; they never make a test name. */
const NOISE = [
  'النتيجة',
  'النتائج',
  'المعدل الطبيعي',
  'المعدل',
  'الطبيعي',
  'الوحدة',
  'الوحدات',
  'القيمة',
  'اسم التحليل',
  'التحليل',
  'التحاليل',
  'result',
  'results',
  'reference range',
  'reference',
  'range',
  'normal range',
  'normal',
  'unit',
  'units',
  'value',
  'test name',
  'test',
  'name',
  'patient',
  'date',
  'التاريخ',
  'السن',
  'النوع',
  'المعمل',
  'الطبيب',
  'اسم',
];

const NUMBER = '[<>≤≥]?\\s*-?\\d+(?:[.,]\\d+)?';
const VALUE_RE = new RegExp(NUMBER, 'g');
const RANGE_RE = new RegExp(
  `^(?:من\\s*)?(${NUMBER})\\s*(?:-|to|إلى|الى)\\s*(${NUMBER})`,
);

/**
 * Folds the differences between printouts into one shape: Arabic-Indic digits
 * to Latin, a decimal comma to a point, en dashes and minus signs to a hyphen,
 * bidi marks and diacritics dropped, spaces collapsed.
 */
export function normalizeLabText(raw: string): string {
  let text = raw.normalize('NFKC');
  text = text.replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '');
  text = text.replace(/[\u064b-\u0652\u0670\u0640]/g, '');
  text = text.replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC.indexOf(digit)));
  text = text.replace(/[۰-۹]/g, (digit) => String(EXTENDED_INDIC.indexOf(digit)));
  text = text.replace(/٫/g, '.');
  text = text.replace(/[–—−‒]/g, '-');
  text = text.replace(/\u00a0/g, ' ');
  // A comma between digits with one or two digits after it is a decimal comma.
  text = text.replace(/(\d),(?=\d{1,2}(?!\d))/g, '$1.');
  text = text.replace(/[ \t]+/g, ' ');
  return text
    .split('\n')
    .map((line) => line.replace(/^[\s•·|]+/, '').replace(/[\s|]+$/, ''))
    .filter((line) => line.length > 0)
    .join('\n');
}

function skipSpace(text: string, from: number): number {
  let index = from;
  while (index < text.length && /[\s:|=•·()[\]]/.test(text[index])) index += 1;
  return index;
}

function matchUnit(text: string, from: number): string {
  const slice = text.slice(from);
  for (const unit of PLAIN_UNITS) {
    if (slice.toLowerCase().startsWith(unit.toLowerCase())) {
      const next = slice.charAt(unit.length);
      if (!next || !/[a-zµ0-9]/i.test(next)) return unit;
    }
  }
  for (const shaped of SHAPED_UNITS) {
    const match = slice.match(shaped);
    if (match) return match[0].trim();
  }
  return '';
}

function matchFlag(text: string, from: number): LabFlag | null {
  const slice = text.slice(from);
  for (const entry of FLAGS) {
    if (entry.pattern.test(slice)) return entry.flag;
  }
  return null;
}

type Tail = {
  unit: string;
  flag: LabFlag | null;
  referenceRange: string;
  /** Where the range was found, or -1 when the sheet has none. */
  rangeStart: number;
  /** Where the tail stops, so the next row can start from there. */
  consumed: number;
};

/**
 * Reads a unit, an H/L flag and a reference range in whatever order the sheet
 * printed them, starting right after a value.
 */
function readTail(text: string, from: number): Tail {
  let unit = '';
  let flag: LabFlag | null = null;
  let referenceRange = '';
  let rangeStart = -1;
  let index = from;

  for (let step = 0; step < 4; step += 1) {
    const start = skipSpace(text, index);
    const slice = text.slice(start);
    const range = slice.match(RANGE_RE);
    if (range) {
      const low = range[1].replace(/[<>≤≥\s]/g, '');
      const high = range[2].replace(/[<>≤≥\s]/g, '');
      referenceRange = `${low} - ${high}`;
      rangeStart = start;
      index = start + range[0].length;
      continue;
    }
    const nextUnit = matchUnit(text, start);
    if (nextUnit && !unit) {
      unit = nextUnit;
      index = start + nextUnit.length;
      continue;
    }
    const nextFlag = matchFlag(text, start);
    if (nextFlag && !flag) {
      flag = nextFlag;
      index = start + 1;
      continue;
    }
    break;
  }

  // An Arabic sheet often prints its unit in Arabic ("جم/دسل"), which is not a
  // unit we know, so the range does not sit right after the value. Look a short
  // way ahead for it and take the word in between as the unit.
  if (!referenceRange) {
    const ahead = text.slice(from, from + 40);
    const found = ahead.match(
      new RegExp(`(?:من\\s*)?(${NUMBER})\\s*(?:-|to|إلى|الى)\\s*(${NUMBER})`),
    );
    if (found && found.index !== undefined) {
      const between = ahead.slice(0, found.index).trim();
      if (between.length > 0 && between.length <= 16 && /\p{L}/u.test(between)) {
        const low = found[1].replace(/[<>≤≥\s]/g, '');
        const high = found[2].replace(/[<>≤≥\s]/g, '');
        unit = between.replace(/[\s:|=•·]+/g, ' ').trim();
        referenceRange = `${low} - ${high}`;
        rangeStart = from + found.index;
        index = rangeStart + found[0].length;
      }
    }
  }

  if (!unit && referenceRange && rangeStart > from) {
    const between = text.slice(from, rangeStart);
    const words = between.replace(/[0-9]/g, '').trim();
    if (words.length > 0 && words.length <= 16 && /\p{L}/u.test(words)) {
      unit = words.replace(/[\s:|=•·]+/g, ' ').trim();
    }
  }

  return { unit, flag, referenceRange, rangeStart, consumed: index };
}

/** Strips column headers, punctuation and stray flags off a name candidate. */
function cleanName(raw: string): string {
  let name = raw.replace(/\s+/g, ' ').trim();
  for (const word of NOISE) {
    name = name.replace(
      new RegExp(`(^|[\\s:|=•·(])${word}(?=[\\s:|=•·)]|$)`, 'gi'),
      ' ',
    );
  }
  name = name
    .replace(/[\s:|=•·,;/-]+$/g, '')
    .replace(/^[\s:|=•·,;/-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const letters = name.match(/\p{L}/gu);
  if (!letters || letters.length < 2) return '';
  return name;
}

/** A date or a clock time is not a result value. */
function looksLikeDateOrTime(text: string, index: number): boolean {
  const after = text.slice(index, index + 14);
  if (/^\d{1,2}:\d{2}/.test(after)) return true;
  // 20/12/2026, 2026-12-20, 20.12.2026
  if (/^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/.test(after)) return true;
  // 20/12 without a year
  if (/^\d{1,2}\/\d{1,2}(?![/.-]\d)/.test(after)) return true;
  return false;
}

function takeRow(input: string): { row: ParsedLabRow; rest: string } | null {
  const text = input.trim();
  if (!text) return null;
  VALUE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = VALUE_RE.exec(text))) {
    const raw = match[0].trim();
    const start = match.index + (match[0].length - match[0].trimStart().length);
    const end = start + raw.length;
    if (looksLikeDateOrTime(text, start)) continue;
    const value = raw.replace(/\s+/g, '').replace(/\*+$/, '');
    const before = text.slice(0, start);
    const tail = readTail(text, end);
    const afterTail = text.slice(tail.consumed);
    const name = cleanName(before) || cleanName(afterTail);
    if (!name) continue;
    const rest = cleanName(before) ? afterTail : '';
    return {
      row: {
        name,
        value,
        unit: tail.unit,
        referenceRange: tail.referenceRange,
        flag: tail.flag,
        source: text,
      },
      rest,
    };
  }
  return null;
}

/**
 * Rows from one line. A line can hold more than one result when the text was
 * copied out of two columns at once, so it keeps reading the remainder until
 * nothing else looks like a result.
 */
export function parseLabLine(line: string): ParsedLabRow[] {
  const rows: ParsedLabRow[] = [];
  let rest = line;
  for (let step = 0; step < 4; step += 1) {
    const taken = takeRow(rest);
    if (!taken) break;
    rows.push(taken.row);
    if (!taken.rest || taken.rest.length >= rest.length) break;
    rest = taken.rest;
  }
  return rows;
}

/** Every row the sheet gives up, in the order it appears. */
export function parseLabSheet(raw: string): ParsedLabRow[] {
  const rows: ParsedLabRow[] = [];
  const seen = new Set<string>();
  for (const line of normalizeLabText(raw).split('\n')) {
    for (const row of parseLabLine(line)) {
      const key = `${row.name}|${row.value}|${row.unit}|${row.referenceRange}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(row);
    }
  }
  return rows;
}
