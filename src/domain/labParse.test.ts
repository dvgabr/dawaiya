import {
  cleanReference,
  guessSheetTitle,
  normalizeLabText,
  parseLabLine,
  parseLabSheet,
} from './labParse';
import { isOutOfRange } from './labs';

/**
 * The two pages of one real report, laid out the way the text comes out of a
 * scanner: letterhead, patient block, section headings, a name, a value and a
 * right-hand reference column, notes under a value, chart numbers, footer.
 */
const REPORT_PAGE_1 = [
  'معامل الرسالة للتحاليل الطبية وامراض الدم',
  'AL RESALA',
  'Patient Name | احمد جبر فرغلي مصطفي',
  'Patient ID. | 026080810413',
  'Age / Sex | 35 Years / Male',
  'Request Date | 08/08/2026 02:05 PM',
  'Referred By | أ.د/ احمد محمد مصطفي',
  'Printed In | 08/08/2026 06:25 PM',
  'SEMEN ANALYSIS',
  'Collection:',
  'Method of Collection : Masturbation',
  'Abstinence period : 3 Days 3 - 6 Days',
  'Time of collection : 02:05 PM',
  'Macroscopic Examination:',
  'Volume : 2.6 mL 2 - 6 mL',
  'Color : Grayish white',
  'Consistency : Normal < 2 cm threading',
  'Liquefaction time : 30 min Normal < 30 min',
  'Reaction : Alkaline',
  'Viscosity : Normal',
  'Microscopic Examination:',
  'Concentration : 27.0 million/ml More than 20 million/ml',
  'Total spermatic count : 70.2 million/Ejaculate More than 40 million/Ejaculate',
  'Pus Cells : 3 - 5 Less than 1 * 10^6/mL',
  'R.B.Cs : 1 - 2 0 - 5 / HPF',
  'Epithelial Cells : Absent Few / HPF',
  'Sperm agglutination : 5 % Equal or less than 10%',
  'Spermatogenic Cells : 0 - 1 Less than 1 * 10^6/mL',
  'Sperm Vitality:',
  'Motility After 30 min : 55 %',
  'Motility After 1 Hour : 50 %',
  'Normal: motile spermatic count in first hour > 60 %',
  '100 80 60 40 20 0',
  'Page 1 from 2',
  'للتواصل والاستعلام 088 2653 300 0115 548 0398',
].join('\n');

const REPORT_PAGE_2 = [
  'معامل الرسالة للتحاليل الطبية وامراض الدم',
  'First Hour Profile:',
  'Grade A (rapid linear progression) : 5 % 0.7 million/ml',
  'Grade B (slow linear or non-linear) : 30 % 4 million/ml',
  'Grade C (non-progressive motility) : 15 % 2 million/ml',
  'Grade D (immotile spermatozoa) : 50 % 6.8 million/ml',
  'Grade A+B (forward progression) : 35 %',
  'Normal: Grade A > 25% or Grade (A+B) >= 50%',
  'Dead Forms In First Hour: 50 %',
  'Abnormal Forms: 80 %',
  'Head Defects : 45 %',
  'Mid piece defects : 20 %',
  'Tail defects : 30 %',
  'Micro spermia : 5 %',
  '100 80 60 40 20 0',
  'Grade A Grade B Grade C Grade D',
  'thankS for your trust',
  'Page 2 from 2',
].join('\n');

/** A plain two-column table with no colons at all. */
const PLAIN_TABLE = [
  'Test            Result      Unit      Ref',
  'Hemoglobin      11.2        g/dL      12 - 16',
  'Creatinine      0.9         mg/dL     0.6 - 1.3',
  'WBCs            7.5         10^3/µL   4 - 11',
].join('\n');

/** A sheet in Arabic, with Arabic-Indic digits and Arabic units. */
const ARABIC_SHEET = [
  'صورة دم كاملة',
  'الهيموجلوبين : ١١.٢ جم/دسل ١٢ - ١٦',
  'كريات الدم البيضاء : ٧.٥ ألف/مم٣ ٤ - ١١',
  'البروتين الكلي ٧.٢ جم/دسل ٦.٤ - ٨.٣',
  'وظائف كبد',
  'ALT ٤٥ U/L ٧ - ٥٦',
].join('\n');

/** The unit is printed once, in a header row, not beside each value. */
const UNIT_IN_HEADER = [
  'CBC',
  'Result          Unit: g/dL',
  'Hemoglobin      11.2            12 - 16',
  'Platelets       250             150 - 450',
].join('\n');

/** The same table, held apart by tabs. */
const TAB_SEPARATED = 'Hemoglobin\t11.2\tg/dL\t12 - 16';

const rowsOf = (sheet: string) =>
  parseLabSheet(sheet).map((row) => [row.name, row.value, row.unit, row.referenceRange]);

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

  it('turns tabs into column gaps', () => {
    expect(normalizeLabText('Hemoglobin\t11.2')).toBe('Hemoglobin  11.2');
  });

  it('trims every line and drops empty ones', () => {
    expect(normalizeLabText('  Hemoglobin 11.2 \n\n\n  ')).toBe('Hemoglobin 11.2');
  });
});

describe('the colon as a separator', () => {
  it('splits on a colon but not inside a clock time', () => {
    expect(parseLabLine('Time of collection : 02:05 PM')).toEqual([]);
  });

  it('reads name, value and a reference from one line', () => {
    const [row] = parseLabLine('Volume : 2.6 mL 2 - 6 mL');
    expect(row).toMatchObject({ name: 'Volume', value: '2.6', unit: 'mL', referenceRange: '2 - 6 mL' });
  });

  it('reads a reference that sits in a third colon part', () => {
    const [row] = parseLabLine('Volume : 2.6 mL : 2 - 6 mL');
    expect(row).toMatchObject({ name: 'Volume', value: '2.6', unit: 'mL', referenceRange: '2 - 6 mL' });
  });

  it('keeps a qualifier that lives inside the name', () => {
    const [row] = parseLabLine('Motility After 30 min : 55 %');
    expect(row).toMatchObject({ name: 'Motility After 30 min', value: '55', unit: '%' });
  });

  it('reads a range as the value when the value is a range', () => {
    const [row] = parseLabLine('Pus Cells : 3 - 5 Less than 1 * 10^6/mL');
    expect(row).toMatchObject({ name: 'Pus Cells', value: '3 - 5', unit: '', referenceRange: 'Less than 1 * 10^6/mL' });
  });

  it('reads a word result', () => {
    const [row] = parseLabLine('Epithelial Cells : Absent Few / HPF');
    expect(row).toMatchObject({ name: 'Epithelial Cells', value: 'Absent', referenceRange: 'Few / HPF' });
  });

  it('splits a unit written in words off the value', () => {
    const [row] = parseLabLine('Concentration : 27.0 million/ml More than 20 million/ml');
    expect(row).toMatchObject({ name: 'Concentration', value: '27.0', unit: 'million/ml' });
    expect(row.referenceRange).toBe('More than 20 million/ml');
  });
});

describe('reference values', () => {
  it('keeps a sentence as a sentence', () => {
    expect(cleanReference('More than 20 million/ml')).toBe('More than 20 million/ml');
    expect(cleanReference('Equal or less than 10%')).toBe('Equal or less than 10%');
    expect(cleanReference('Few / HPF')).toBe('Few / HPF');
  });

  it('cuts a range at its own end instead of swallowing the next column', () => {
    expect(cleanReference('12 - 16 Creatinine 0.9 mg/dL')).toBe('12 - 16');
    expect(cleanReference('0 - 5 / HPF')).toBe('0 - 5 / HPF');
  });

  it('never gives a sentence a verdict', () => {
    expect(isOutOfRange({ value: '27.0', referenceRange: 'More than 20 million/ml' })).toBe(null);
    expect(isOutOfRange({ value: '3 - 5', referenceRange: 'Less than 1 * 10^6/mL' })).toBe(null);
    expect(isOutOfRange({ value: '2.6', referenceRange: '2 - 6 mL' })).toBe(null);
  });

  it('still gives a plain pair a verdict', () => {
    expect(isOutOfRange({ value: '11.2', referenceRange: '12 - 16' })).toBe(true);
    expect(isOutOfRange({ value: '14', referenceRange: '12 - 16' })).toBe(false);
  });
});

describe('the real report, page 1', () => {
  const rows = rowsOf(REPORT_PAGE_1);

  it('reads every result', () => {
    expect(rows).toEqual([
      ['Abstinence period', '3', 'Days', '3 - 6 Days'],
      ['Volume', '2.6', 'mL', '2 - 6 mL'],
      ['Liquefaction time', '30', 'min', 'Normal < 30 min'],
      ['Concentration', '27.0', 'million/ml', 'More than 20 million/ml'],
      ['Total spermatic count', '70.2', 'million/Ejaculate', 'More than 40 million/Ejaculate'],
      ['Pus Cells', '3 - 5', '', 'Less than 1 * 10^6/mL'],
      ['R.B.Cs', '1 - 2', '', '0 - 5 / HPF'],
      ['Epithelial Cells', 'Absent', '', 'Few / HPF'],
      ['Sperm agglutination', '5', '%', 'Equal or less than 10%'],
      ['Spermatogenic Cells', '0 - 1', '', 'Less than 1 * 10^6/mL'],
      ['Motility After 30 min', '55', '%', ''],
      ['Motility After 1 Hour', '50', '%', ''],
    ]);
  });

  it('produces nothing from the letterhead, the patient block or the footer', () => {
    const names = rows.map((row) => row[0]);
    expect(names).not.toContain('Patient Name');
    expect(names).not.toContain('Age / Sex');
    expect(names).not.toContain('Request Date');
    expect(names).not.toContain('Page');
    expect(names).not.toContain('AL RESALA');
  });

  it('produces nothing from section headings, notes or chart numbers', () => {
    const names = rows.map((row) => row[0]);
    expect(names).not.toContain('SEMEN ANALYSIS');
    expect(names).not.toContain('Collection');
    expect(names).not.toContain('Normal');
    expect(names).not.toContain('');
  });
});

describe('the real report, page 2', () => {
  const rows = rowsOf(REPORT_PAGE_2);

  it('reads the graded motility rows with their references', () => {
    expect(rows.slice(0, 4)).toEqual([
      ['Grade A (rapid linear progression)', '5', '%', '0.7 million/ml'],
      ['Grade B (slow linear or non-linear)', '30', '%', '4 million/ml'],
      ['Grade C (non-progressive motility)', '15', '%', '2 million/ml'],
      ['Grade D (immotile spermatozoa)', '50', '%', '6.8 million/ml'],
    ]);
  });

  it('reads the percentage rows that have no reference', () => {
    expect(rows.slice(4)).toEqual([
      ['Grade A+B (forward progression)', '35', '%', ''],
      ['Dead Forms In First Hour', '50', '%', ''],
      ['Abnormal Forms', '80', '%', ''],
      ['Head Defects', '45', '%', ''],
      ['Mid piece defects', '20', '%', ''],
      ['Tail defects', '30', '%', ''],
      ['Micro spermia', '5', '%', ''],
    ]);
  });

  it('does not turn the note under a value into a row', () => {
    expect(rows.map((row) => row[0])).not.toContain('Normal');
  });
});

describe('other shapes of sheet', () => {
  it('reads a plain table with no colons', () => {
    expect(rowsOf(PLAIN_TABLE)).toEqual([
      ['Hemoglobin', '11.2', 'g/dL', '12 - 16'],
      ['Creatinine', '0.9', 'mg/dL', '0.6 - 1.3'],
      ['WBCs', '7.5', '10^3/µL', '4 - 11'],
    ]);
  });

  it('reads a sheet written in Arabic', () => {
    expect(rowsOf(ARABIC_SHEET)).toEqual([
      ['الهيموجلوبين', '11.2', 'جم/دسل', '12 - 16'],
      ['كريات الدم البيضاء', '7.5', 'ألف/مم3', '4 - 11'],
      ['البروتين الكلي', '7.2', 'جم/دسل', '6.4 - 8.3'],
      ['ALT', '45', 'U/L', '7 - 56'],
    ]);
  });

  it('takes the unit from a header row when the values have none', () => {
    expect(rowsOf(UNIT_IN_HEADER)).toEqual([
      ['Hemoglobin', '11.2', 'g/dL', '12 - 16'],
      ['Platelets', '250', 'g/dL', '150 - 450'],
    ]);
  });

  it('reads a table held apart by tabs', () => {
    expect(rowsOf(TAB_SEPARATED)).toEqual([['Hemoglobin', '11.2', 'g/dL', '12 - 16']]);
  });
});

describe('when it cannot be sure, it says nothing', () => {
  it('drops a line with no value', () => {
    expect(parseLabLine('صورة دم كاملة')).toEqual([]);
  });

  it('drops a line with no name', () => {
    expect(parseLabLine('2')).toEqual([]);
    expect(parseLabLine('100 80 60 40 20 0')).toEqual([]);
  });

  it('ignores a date line', () => {
    expect(parseLabLine('التاريخ 20/12/2026')).toEqual([]);
  });

  it('does not read a chart axis as a result', () => {
    expect(parseLabLine('1st 2nd 3rd 4th')).toEqual([]);
  });

  it('does not read a phone number as a result', () => {
    expect(parseLabLine('WhatsApp 0115 548 0398')).toEqual([]);
  });

  it('does not read a long address line as a result', () => {
    expect(
      parseLabLine(
        'المنصورة - شارع الجيش - برج الجوهرة - الدور الثالث - امام مسجد النور - بجوار صيدلية العروسة 2',
      ),
    ).toEqual([]);
  });

  it('returns nothing for empty text', () => {
    expect(parseLabSheet('   ')).toEqual([]);
  });
});

describe('the name offered for the sheet', () => {
  it('takes the heading under the letterhead and the patient block', () => {
    expect(guessSheetTitle(REPORT_PAGE_1)).toBe('SEMEN ANALYSIS');
  });

  it('offers nothing for a continuation page with no heading of its own', () => {
    expect(guessSheetTitle(REPORT_PAGE_2)).toBe('');
  });

  it('takes an Arabic heading', () => {
    expect(guessSheetTitle(ARABIC_SHEET)).toBe('صورة دم كاملة');
  });

  it('never offers the lab name, a patient field, a column header or a result', () => {
    expect(guessSheetTitle(PLAIN_TABLE)).toBe('');
    expect(
      guessSheetTitle(['معمل النور للتحاليل الطبية', 'اسم المريض : أحمد جبر', 'النتيجة  الوحدة  المعدل'].join('\n')),
    ).toBe('');
  });

  it('keeps a heading that is the first line of the sheet', () => {
    expect(guessSheetTitle(['وظائف كلى', 'Creatinine : 0.9 mg/dL 0.6 - 1.3'].join('\n'))).toBe('وظائف كلى');
  });
});
