import type { LabTest } from './types';
import {
  groupLabTestsByPerson,
  isOutOfRange,
  labOutOfRangeCount,
  labReferenceLabel,
  labValueLabel,
  sortLabTests,
} from './labs';

function makeTest(overrides: Partial<LabTest> = {}): LabTest {
  return {
    id: 't1',
    personId: 'p1',
    name: 'صورة دم كاملة',
    dateKey: '2026-12-20',
    place: 'معمل النور',
    values: [],
    notes: '',
    createdAt: '2026-12-20T09:00:00.000Z',
    photos: [],
    ...overrides,
  };
}

describe('sortLabTests', () => {
  it('puts the newest test first', () => {
    const older = makeTest({ id: 'older', dateKey: '2026-11-01' });
    const newer = makeTest({ id: 'newer', dateKey: '2026-12-01' });
    expect(sortLabTests([older, newer]).map((test) => test.id)).toEqual(['newer', 'older']);
  });

  it('breaks a same-day tie with the newest record', () => {
    const first = makeTest({ id: 'first', createdAt: '2026-12-20T08:00:00.000Z' });
    const second = makeTest({ id: 'second', createdAt: '2026-12-20T10:00:00.000Z' });
    expect(sortLabTests([first, second]).map((test) => test.id)).toEqual(['second', 'first']);
  });

  it('leaves the input alone', () => {
    const list = [makeTest({ id: 'a', dateKey: '2026-11-01' }), makeTest({ id: 'b' })];
    sortLabTests(list);
    expect(list.map((test) => test.id)).toEqual(['a', 'b']);
  });
});

describe('labValueLabel', () => {
  it('joins the value and the unit', () => {
    expect(labValueLabel({ value: '12.5', unit: 'g/dL' })).toBe('12.5 g/dL');
  });

  it('keeps whatever was entered when only one side is there', () => {
    expect(labValueLabel({ value: 'سلبي', unit: '' })).toBe('سلبي');
    expect(labValueLabel({ value: ' ', unit: 'mg' })).toBe('mg');
    expect(labValueLabel({ value: '', unit: '' })).toBe('');
  });
});

describe('labReferenceLabel', () => {
  it('adds the unit to a bare range', () => {
    expect(labReferenceLabel({ referenceRange: '10 - 15', unit: 'g/dL' })).toBe('10 - 15 g/dL');
  });

  it('does not repeat a unit the range already carries', () => {
    expect(labReferenceLabel({ referenceRange: '10 - 15 g/dL', unit: 'g/dL' })).toBe('10 - 15 g/dL');
  });

  it('is empty when there is no range', () => {
    expect(labReferenceLabel({ referenceRange: '', unit: 'g/dL' })).toBe('');
  });
});

describe('isOutOfRange', () => {
  it('is false inside the range and true outside it', () => {
    expect(isOutOfRange({ value: '12', referenceRange: '10 - 15' })).toBe(false);
    expect(isOutOfRange({ value: '9.4', referenceRange: '10 - 15' })).toBe(true);
    expect(isOutOfRange({ value: '16', referenceRange: '10 - 15' })).toBe(true);
  });

  it('reads a range written without spaces, with a dash or with a comma', () => {
    expect(isOutOfRange({ value: '11', referenceRange: '10-15' })).toBe(false);
    expect(isOutOfRange({ value: '11', referenceRange: '10 – 15' })).toBe(false);
    expect(isOutOfRange({ value: '1.5', referenceRange: '1,2 - 2,4' })).toBe(false);
  });

  it('says nothing when it cannot judge', () => {
    expect(isOutOfRange({ value: '', referenceRange: '10 - 15' })).toBeNull();
    expect(isOutOfRange({ value: 'سلبي', referenceRange: '10 - 15' })).toBeNull();
    expect(isOutOfRange({ value: '150', referenceRange: '< 200' })).toBeNull();
    expect(isOutOfRange({ value: '12', referenceRange: '' })).toBeNull();
  });
});

describe('groupLabTestsByPerson', () => {
  it('groups by person and keeps each group newest first', () => {
    const a1 = makeTest({ id: 'a1', personId: 'p1', dateKey: '2026-11-01' });
    const a2 = makeTest({ id: 'a2', personId: 'p1', dateKey: '2026-12-01' });
    const b1 = makeTest({ id: 'b1', personId: 'p2', dateKey: '2026-12-10' });
    const groups = groupLabTestsByPerson([a1, a2, b1]);
    expect(groups.get('p1')?.map((test) => test.id)).toEqual(['a2', 'a1']);
    expect(groups.get('p2')?.map((test) => test.id)).toEqual(['b1']);
  });
});

describe('labOutOfRangeCount', () => {
  it('counts the values that sit outside their range, one by one', () => {
    const test = makeTest({
      values: [
        { id: 'v1', name: 'Hemoglobin', value: '11.2', unit: 'g/dL', referenceRange: '12 - 16' },
        { id: 'v2', name: 'Creatinine', value: '0.9', unit: 'mg/dL', referenceRange: '0.6 - 1.3' },
        { id: 'v3', name: 'WBCs', value: '13', unit: '10^3/µL', referenceRange: '4 - 11' },
        { id: 'v4', name: 'Color', value: 'Grayish white', unit: '', referenceRange: 'Normal' },
      ],
    });
    expect(labOutOfRangeCount(test)).toBe(2);
  });

  it('is zero for a test with no values and for ranges it cannot judge', () => {
    expect(labOutOfRangeCount(makeTest())).toBe(0);
    expect(
      labOutOfRangeCount(
        makeTest({
          values: [
            { id: 'v1', name: 'CRP', value: '150', unit: 'mg/L', referenceRange: '< 200' },
          ],
        }),
      ),
    ).toBe(0);
  });
});
