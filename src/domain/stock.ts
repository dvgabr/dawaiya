import type { Medication } from './types';

/** Warn when this many doses are left, unless the medication says otherwise. */
export const DEFAULT_REFILL_AT = 5;

export type StockAlert = 'refill' | 'empty';

function normalize(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(0, Math.round(value));
}

/** The stock level that triggers the "order more" reminder. */
export function refillThreshold(med: Pick<Medication, 'refillAt'>): number {
  return normalize(med.refillAt) ?? DEFAULT_REFILL_AT;
}

/** True when the stock is at or under the level the user asked to be warned at. */
export function isLowStockAt(med: Pick<Medication, 'dosesLeft' | 'refillAt'>): boolean {
  const left = normalize(med.dosesLeft);
  if (left === null) return false;
  return left <= refillThreshold(med);
}

/**
 * Which reminder, if any, a recorded dose should send.
 *
 * Only the dose that crosses the line warns, so taking a second dose below the
 * threshold does not repeat it. Running out always wins, even when the same
 * dose crosses both lines. Nothing is sent when stock is not tracked, when the
 * count went up, or when the stock was already at or under the line before
 * this dose (there is nothing new to warn about).
 */
export function stockAlertFor(args: {
  before: number | null;
  after: number | null;
  refillAt?: number | null;
}): StockAlert | null {
  const before = normalize(args.before);
  const after = normalize(args.after);
  if (before === null || after === null) return null;
  if (after >= before) return null;
  if (after === 0) return 'empty';
  const threshold = normalize(args.refillAt) ?? DEFAULT_REFILL_AT;
  if (before > threshold && after <= threshold) return 'refill';
  return null;
}
