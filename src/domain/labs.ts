import type { LabTest } from './types';

/** Newest first; same day falls back to the newest record. */
export function sortLabTests(tests: readonly LabTest[]): LabTest[] {
  return [...tests].sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });
}

/** "12.5 mg/dL", "12.5", "mg/dL", or an empty string when nothing was entered. */
export function labValueLabel(test: Pick<LabTest, 'value' | 'unit'>): string {
  const value = test.value.trim();
  const unit = test.unit.trim();
  if (value && unit) return `${value} ${unit}`;
  return value || unit;
}

/** "10 - 15 mg/dL" with the unit carried over, or the range on its own. */
export function labReferenceLabel(test: Pick<LabTest, 'referenceRange' | 'unit'>): string {
  const range = test.referenceRange.trim();
  const unit = test.unit.trim();
  if (!range) return '';
  return unit && !range.includes(unit) ? `${range} ${unit}` : range;
}

/**
 * Whether the result sits outside the reference range as written.
 *
 * Only plain numeric ranges ("10 - 15", "10-15", "10 – 15") are understood: a
 * range like "< 200" or "سلبي" cannot be judged without guessing, so it reads
 * as "no answer" rather than as a false alarm.
 */
export function isOutOfRange(
  test: Pick<LabTest, 'value' | 'referenceRange'>,
): boolean | null {
  const value = Number(test.value.trim());
  if (!Number.isFinite(value) || test.value.trim() === '') return null;
  const match = test.referenceRange.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*[-–—]\s*(-?\d+(?:[.,]\d+)?)$/);
  if (!match) return null;
  const low = Number(match[1].replace(',', '.'));
  const high = Number(match[2].replace(',', '.'));
  if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
  const min = Math.min(low, high);
  const max = Math.max(low, high);
  return value < min || value > max;
}

/** Groups the log by person, keeping the newest-first order inside each group. */
export function groupLabTestsByPerson(tests: readonly LabTest[]): Map<string, LabTest[]> {
  const groups = new Map<string, LabTest[]>();
  for (const test of sortLabTests(tests)) {
    const list = groups.get(test.personId) ?? [];
    list.push(test);
    groups.set(test.personId, list);
  }
  return groups;
}
