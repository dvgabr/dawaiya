/**
 * Reading a pasted lab sheet into rows.
 *
 * Sheets come in many shapes: a colon between the name and the value, columns
 * held apart by spaces or tabs, a reference printed in a right-hand column, a
 * reference printed as a sentence, Arabic names with Latin units, or a whole
 * page in one language. The text arrives from the phone's own text selection
 * (Live Text on iOS, Lens on Android) or from an on-device scanner, so the job
 * is to be forgiving about the shapes and strict about the numbers.
 *
 * Two rules run through the whole file:
 * - Nothing here decides anything: every row is a suggestion the user confirms.
 * - A row with no name or no value is dropped. A missing row costs the user a
 *   few seconds; a wrong number costs him his trust in the feature.
 */

export type LabFlag = 'high' | 'low';

export type ParsedLabRow = {
  /** The test name as printed, with header noise trimmed off. */
  name: string;
  /** The value as printed: "11.2", "<5", "3 - 5", "Absent". */
  value: string;
  unit: string;
  /** The reference as printed, e.g. "12 - 16", "More than 20 million/ml". */
  referenceRange: string;
  flag: LabFlag | null;
  /** The line it came from, so the user can see where a row was read. */
  source: string;
};

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EXTENDED_INDIC = '۰۱۲۳۴۵۶۷۸۹';

/** Common lab units, symbols and words. Longest first so "mg/dL" beats "mg". */
const PLAIN_UNITS = [
  'million/ejaculate',
  'million/mL',
  'million/ml',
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
  'million',
  'mm/h',
  'mm3',
  'days',
  'day',
  'hours',
  'hour',
  'minutes',
  'mins',
  'min',
  'sec',
  'ratio',
  'index',
  'log10',
  'dL',
  'mL',
  'ml',
  'fL',
  'pg',
  'ng',
  'mg',
  'mcg',
  'µg',
  'ug',
  'cm',
  'mm',
  'bpm',
  '‰',
  '%',
];

/** Units with a power or a leading slash that a plain list cannot spell. */
const SHAPED_UNITS: RegExp[] = [
  /^(?:x\s*)?10\s*\^?\s*\d+\s*\/\s*(?:µL|uL|mm3|L)/i,
  /^(?:x\s*)?10\s*\^?\s*\d+/i,
  /^\/\s*(?:hpf|HPF|field|µL|uL|L)/i,
  /^HPF\b/i,
];

const FLAGS: { pattern: RegExp; flag: LabFlag }[] = [
  { pattern: /^(?:H|HIGH)\b/i, flag: 'high' },
  { pattern: /^(?:L|LOW)\b/i, flag: 'low' },
  { pattern: /^(?:عالي|مرتفع)\b/, flag: 'high' },
  { pattern: /^(?:منخفض|واطي)\b/, flag: 'low' },
];

/** Results that are words rather than numbers. Only the "nothing found" kind. */
const WORD_VALUES =
  /^(absent|negative|none|nil|not detected|no growth|clear|سلبي|لا يوجد|غير موجود)\b/i;

/** Column headers and patient fields: never a test name, never a result. */
const HEADER_KEYS = [
  /^(patient\s*name|name|patient\s*id\.?|id|barcode)$/i,
  /^(age|sex|age\s*\/\s*sex|gender)$/i,
  /^(request\s*date|printed\s*in|referred\s*by|date|time|doctor|lab|lab\s*name)$/i,
  /^(اسم المريض|اسم|رقم المريض|رقم|العمر|السن|النوع|الجنس|التاريخ|الوقت|الطبيب|المعمل)$/,
  /^(test|test\s*name|result|unit|reference|ref\.?\s*value.*|ref\.?\s*range|range|value)$/i,
  /^(التحليل|النتيجة|الوحدة|المعدل|المعدل الطبيعي|القيمة)$/,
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
  'ref. value according to who',
  'ref. value',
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

/**
 * Folds the differences between printouts into one shape: Arabic-Indic digits
 * to Latin, a decimal comma to a point, en dashes and minus signs to a hyphen,
 * bidi marks and diacritics dropped, tabs to spaces, spaces collapsed.
 */
export function normalizeLabText(raw: string): string {
  let text = raw.normalize('NFKC');
  text = text.replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '');
  text = text.replace(/[\u064b-\u0652\u0670\u0640]/g, '');
  text = text.replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC.indexOf(digit)));
  text = text.replace(/[۰-۹]/g, (digit) => String(EXTENDED_INDIC.indexOf(digit)));
  text = text.replace(/٫/g, '.');
  // NFKC turns the micro sign into a Greek mu; keep the sign labs print.
  text = text.replace(/\u03bc/g, '\u00b5');
  text = text.replace(/[–—−‒]/g, '-');
  text = text.replace(/\u00a0/g, ' ');
  // A comma between digits with one or two digits after it is a decimal comma.
  text = text.replace(/(\d),(?=\d{1,2}(?!\d))/g, '$1.');
  text = text.replace(/\t/g, '   ');
  text = text.replace(/[ \t]{2,}/g, '  ');
  return text
    .split('\n')
    .map((line) => line.replace(/^[\s•·|]+/, '').replace(/[\s|]+$/, ''))
    .filter((line) => line.length > 0)
    .join('\n');
}

/* --------------------------------------------------------------- guards */

/** Lines that are page furniture rather than results. */
function isFurniture(line: string): boolean {
  if (line.length > 120) return true;
  if (/\d{7,}/.test(line)) return true;
  if (/^(page|صفحة)\b/i.test(line) && /\b(from|of|من)\b/i.test(line)) return true;
  if (/(whatsapp|phone|tel[:\s]|mobile|تليفون|موبايل|واتس|هاتف)/i.test(line)) return true;
  if (/(للتواصل|للاستعلام|العنوان|عنوان|address)/i.test(line)) return true;
  // A zero-prefixed run like "088" is a dialling code, not a result.
  if (/(?:^|\s)0\d{2,}(?:\s|$)/.test(line)) return true;
  return false;
}

/** The first cell of a line, however the columns are held apart. */
function leadingKey(line: string): string {
  const cut = line.split(/\s*[|:]\s*|\s{2,}/)[0] ?? '';
  return cut.trim();
}

function isHeaderKey(rawName: string): boolean {
  const name = rawName.replace(/[\s.]+$/g, '').trim();
  if (!name) return false;
  return HEADER_KEYS.some((pattern) => pattern.test(name));
}

/* ---------------------------------------------------------- separators */

/**
 * Splits on colons, except a colon between two digits: "Time of collection :
 * 02:05 PM" has one separator and one clock.
 */
export function splitOnColons(line: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === ':' || char === '：') {
      const before = line[index - 1] ?? '';
      const after = line[index + 1] ?? '';
      if (/\d/.test(before) && /\d/.test(after)) {
        current += char;
        continue;
      }
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current.trim());
  while (parts.length > 0 && parts[parts.length - 1] === '') parts.pop();
  return parts;
}

/* ------------------------------------------------------------- pieces */

/** The unit at the start of the text, as printed, or an empty string. */
function matchUnit(text: string): string {
  for (const unit of PLAIN_UNITS) {
    if (text.toLowerCase().startsWith(unit.toLowerCase())) {
      const next = text.charAt(unit.length);
      if (!next || !/[a-zµ0-9]/i.test(next)) return text.slice(0, unit.length);
    }
  }
  for (const shaped of SHAPED_UNITS) {
    const match = text.match(shaped);
    if (match) return match[0].trim();
  }
  return '';
}

function matchFlag(text: string): LabFlag | null {
  for (const entry of FLAGS) {
    if (entry.pattern.test(text)) return entry.flag;
  }
  return null;
}

/**
 * The reference as printed, or an empty string when the text is not one.
 *
 * A range is cut at its own end so a second column on the same line does not
 * get swallowed; a sentence is kept whole because that is how the sheet prints
 * it, and a sentence can never produce an out-of-range verdict - only a plain
 * "a - b" pair can (see isOutOfRange).
 */
export function cleanReference(text: string): string {
  const trimmed = text
    .replace(/^[\s:|\-–—]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!trimmed || trimmed.length > 48) return '';
  const range = trimmed.match(new RegExp(`^${NUMBER}\\s*-\\s*${NUMBER}`));
  if (range) {
    const rest = trimmed.slice(range[0].length).trim();
    const unit = rest ? matchUnit(rest) : '';
    if (unit) return `${range[0]} ${unit}`.trim();
    return range[0].trim();
  }
  const threshold = trimmed.match(
    /^[<>≤≥]\s*\d+(?:[.,]\d+)?\s*[A-Za-zµ%][\w%/*^.]{0,14}(?:\s+[A-Za-z][\w%/*^.]{0,10})?/,
  );
  if (threshold) return threshold[0].trim();
  if (/^[<>≤≥]?\d+(?:[.,]\d+)?\s*(?:million|thousand)\b/i.test(trimmed)) {
    const words = trimmed.match(/^[<>≤≥]?\d+(?:[.,]\d+)?\s*(?:million|thousand)\s*\/?\s*\w*/i);
    if (words) return words[0].trim();
  }
  const prose = trimmed.match(
    /^(?:more than|less than|equal or less than|equal to|greater than|up to|at least|not more than|not less than|normal|negative|absent|few|none|nil|not detected|no growth|within|below|above)\b.{0,40}$/i,
  );
  if (prose) return prose[0].trim();
  const arabicProse = trimmed.match(
    /^(?:أقل من|أكثر من|لا يوجد|سلبي|طبيعي|ضمن|حتى)\b.{0,40}$/,
  );
  if (arabicProse) return arabicProse[0].trim();
  return '';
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
  if (name.length > 42) return '';
  // A chart axis ("1st 2nd 3rd 4th") is not a test name.
  const withoutOrdinals = name.replace(/\b\d+(?:st|nd|rd|th)\b/gi, ' ');
  const letters = withoutOrdinals.match(/\p{L}/gu);
  if (!letters || letters.length < 2) return '';
  return name;
}

type ParsedValue = {
  value: string;
  unit: string;
  referenceRange: string;
  rest: string;
};

/** A value slot holding only a clock time is not a result. */
function isTimeOnly(text: string): boolean {
  return /^\d{1,2}:\d{2}\s*(?:am|pm)?\.?$/i.test(text.trim());
}

/**
 * Reads "value, unit, reference" out of one cell, in any of the shapes a sheet
 * prints them: a number then a unit then a range, a range that is the value
 * itself, a word, a threshold, a sentence.
 */
export function parseValueSlot(slot: string, referenceSlot = ''): ParsedValue | null {
  const text = slot.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const explicitReference = cleanReference(referenceSlot);

  // A range can be the value itself: "Pus Cells : 3 - 5".
  const leadingRange = text.match(new RegExp(`^${NUMBER}\\s*-\\s*${NUMBER}`));
  if (leadingRange) {
    const afterRange = text.slice(leadingRange[0].length).trim();
    const rangeIsValue = !matchUnit(afterRange) && (afterRange === '' || cleanReference(afterRange) !== '');
    if (rangeIsValue) {
      const low = (leadingRange[0].split('-')[0] ?? '').replace(/[<>≤≥\s]/g, '');
      const high = (leadingRange[0].split('-')[1] ?? '').trim();
      return {
        value: `${low} - ${high}`,
        unit: '',
        referenceRange: explicitReference || cleanReference(afterRange),
        rest: explicitReference ? afterRange : '',
      };
    }
  }

  // A word result: "Epithelial Cells : Absent".
  const word = text.match(WORD_VALUES);
  if (word && word.index === 0) {
    const after = text.slice(word[0].length).trim();
    return {
      value: word[0],
      unit: '',
      referenceRange: explicitReference || cleanReference(after),
      rest: '',
    };
  }

  const number = text.match(new RegExp(`^${NUMBER}`));
  if (!number) return null;
  const value = number[0].replace(/\s+/g, '').replace(/,/g, '.');
  let after = text.slice(number[0].length).trim();
  let unit = matchUnit(after);
  if (unit) after = after.slice(unit.length).trim();
  if (!unit) {
    // An Arabic unit ("جم/دسل") is not in the list: take the short word that
    // sits between the value and the range as the unit.
    const rangeInRest = after.match(
      new RegExp(`${NUMBER}\\s*-\\s*${NUMBER}(?:\\s*[A-Za-zµ%][\\w%/*^.]{0,12})?`),
    );
    if (rangeInRest && rangeInRest.index !== undefined && rangeInRest.index > 0) {
      const between = after.slice(0, rangeInRest.index).trim();
      if (between.length > 0 && between.length <= 16 && /\p{L}/u.test(between)) {
        unit = between;
        after = after.slice(rangeInRest.index).trim();
      }
    }
  }
  const flag = matchFlag(after);
  if (flag) after = after.slice(1).trim();
  const referenceRange = explicitReference || cleanReference(after);
  const rest = explicitReference || referenceRange ? after.slice(referenceRange.length).trim() : after;
  return { value, unit, referenceRange, rest };
}

/* --------------------------------------------------------------- rows */

/**
 * A line with a colon: the parts are name, value, and usually a reference.
 * A third colon part is the reference column, however far right it was
 * printed.
 */
function takeColonRow(line: string): ParsedLabRow | null {
  const parts = splitOnColons(line);
  if (parts.length < 2) return null;
  const name = cleanName(parts[0]);
  if (!name) return null;
  const valueSlot = parts[1] ?? '';
  if (isTimeOnly(valueSlot)) return null;
  const referenceSlot = parts.length > 2 ? parts.slice(2).join(' ') : '';
  const parsed = parseValueSlot(valueSlot, referenceSlot);
  if (!parsed) return null;
  return {
    name,
    value: parsed.value,
    unit: parsed.unit,
    referenceRange: parsed.referenceRange,
    flag: matchFlag(valueSlot) ?? matchFlag(parts[2] ?? ''),
    source: line,
  };
}

/**
 * A line without a colon: columns held apart by spaces, tabs or nothing at
 * all. The first number is the value, everything before it is the name, and
 * whatever follows it is read by the same value rules.
 */
function takeSpaceRow(line: string): { row: ParsedLabRow; rest: string } | null {
  const valuePattern = /\d+(?:[.,]\d+)?/g;
  const starts: { index: number; column: boolean }[] = [];
  let found: RegExpExecArray | null;
  while ((found = valuePattern.exec(line))) {
    const gap = line.slice(Math.max(0, found.index - 2), found.index);
    starts.push({ index: found.index, column: gap === '  ' });
  }
  // A number that begins a column (two spaces before it) is the value; a
  // number inside a name ("Vitamin B12", "After 30 min") is not.
  const ordered = [...starts.filter((item) => item.column), ...starts.filter((item) => !item.column)];
  for (const candidate of ordered) {
    const start = candidate.index;
    const before = line.slice(0, start);
    const name = cleanName(before);
    if (!name) continue;
    const parsed = parseValueSlot(line.slice(start));
    if (!parsed) continue;
    return {
      row: {
        name,
        value: parsed.value,
        unit: parsed.unit,
        referenceRange: parsed.referenceRange,
        flag: matchFlag(parsed.rest),
        source: line,
      },
      rest: parsed.rest,
    };
  }
  return null;
}

/**
 * Rows from one line. A line can hold more than one result when the text was
 * copied out of two columns at once, so it keeps reading the remainder.
 */
export function parseLabLine(line: string): ParsedLabRow[] {
  const rows: ParsedLabRow[] = [];
  let rest = line.trim();
  for (let step = 0; step < 4; step += 1) {
    if (!rest || isFurniture(rest)) break;
    if (isHeaderKey(leadingKey(rest))) break;
    const parts = splitOnColons(rest);
    if (parts.length >= 2) {
      // A patient field or a column header is never a result, and it must not
      // fall through to the space reader either.
      if (isHeaderKey(parts[0] ?? '')) break;
      const row = takeColonRow(rest);
      if (!row) break;
      rows.push(row);
      break;
    }
    const taken = takeSpaceRow(rest);
    if (!taken) break;
    rows.push(taken.row);
    if (!taken.rest || taken.rest.length >= rest.length) break;
    rest = taken.rest;
  }
  return rows;
}

/** "Unit: g/dL" printed once above a column of results. */
function headerUnitOf(line: string): string {
  if (/\d/.test(line)) return '';
  const match = line.match(/(?:unit|units|الوحدة)\s*:?\s*(\S+)/i);
  return match ? match[1] : '';
}

/** Every row the sheet gives up, in the order it appears. */
export function parseLabSheet(raw: string): ParsedLabRow[] {
  const rows: ParsedLabRow[] = [];
  const seen = new Set<string>();
  let sectionUnit = '';
  for (const line of normalizeLabText(raw).split('\n')) {
    const printedUnit = headerUnitOf(line);
    if (printedUnit) {
      sectionUnit = printedUnit;
      continue;
    }
    if (!/\d/.test(line)) sectionUnit = '';
    for (const row of parseLabLine(line)) {
      const withUnit = row.unit || !/^[<>≤≥]?\d/.test(row.value) ? row : { ...row, unit: sectionUnit };
      const key = `${withUnit.name}|${withUnit.value}|${withUnit.unit}|${withUnit.referenceRange}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(withUnit);
    }
  }
  return rows;
}

/* ------------------------------------------------------------- the name */

/** A lab's own name on the letterhead, never the name of the test. */
const LAB_NAME =
  /(معمل|معامل|مختبر|مركز تحاليل|مستشفى|عيادة|laborator|\blabs?\b|diagnostic|hospital|clinic)/i;

/** A letterhead line: Latin capitals, a few words, no Arabic. */
function isLetterhead(line: string): boolean {
  if (/[\u0600-\u06ff]/.test(line)) return false;
  if (line !== line.toUpperCase()) return false;
  return line.split(/\s+/).length <= 3;
}

/** A line that belongs to the letterhead, the patient block, or a column header. */
function isSheetHeaderLine(line: string): boolean {
  if (isFurniture(line)) return true;
  if (isHeaderKey(leadingKey(line))) return true;
  return LAB_NAME.test(line);
}

/**
 * The name to offer for the sheet: the first line under the letterhead and the
 * patient block that reads like a heading ("SEMEN ANALYSIS", "صورة دم كاملة").
 *
 * A line with a number is a result, a line with a colon or a column gap is a
 * field or a header row, and the lab's own name is skipped: none of them name
 * the test. When nothing qualifies the answer is an empty string, and the user
 * types the name himself rather than getting a wrong one filled in.
 */
export function guessSheetTitle(raw: string): string {
  const lines = normalizeLabText(raw)
    .split('\n')
    .map((line) => line.trim())
    .slice(0, 15);
  let index = 0;
  while (index < lines.length && isSheetHeaderLine(lines[index])) index += 1;
  for (; index < lines.length; index += 1) {
    const line = lines[index];
    if (isSheetHeaderLine(line)) continue;
    if (index < 2 && isLetterhead(line)) continue;
    if (/\d/.test(line)) continue;
    if (/[|:]/.test(line)) continue;
    if (/\s{2,}/.test(line)) continue;
    if (line.length < 4 || line.length > 42) continue;
    if (line.split(/\s+/).length > 6) continue;
    return line;
  }
  return '';
}
