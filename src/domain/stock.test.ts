import { DEFAULT_REFILL_AT, isLowStockAt, refillThreshold, stockAlertFor } from './stock';

describe('refillThreshold', () => {
  it('falls back to the default when nothing is set', () => {
    expect(refillThreshold({ refillAt: null })).toBe(DEFAULT_REFILL_AT);
    expect(refillThreshold({})).toBe(DEFAULT_REFILL_AT);
  });

  it('uses the chosen number', () => {
    expect(refillThreshold({ refillAt: 8 })).toBe(8);
    expect(refillThreshold({ refillAt: 0 })).toBe(0);
  });

  it('ignores a broken value', () => {
    expect(refillThreshold({ refillAt: Number.NaN })).toBe(DEFAULT_REFILL_AT);
  });
});

describe('isLowStockAt', () => {
  it('is true at or under the threshold', () => {
    expect(isLowStockAt({ dosesLeft: 5, refillAt: 5 })).toBe(true);
    expect(isLowStockAt({ dosesLeft: 2, refillAt: 5 })).toBe(true);
  });

  it('is false above it, or when stock is not tracked', () => {
    expect(isLowStockAt({ dosesLeft: 6, refillAt: 5 })).toBe(false);
    expect(isLowStockAt({ dosesLeft: null, refillAt: 5 })).toBe(false);
  });
});

describe('stockAlertFor', () => {
  it('warns on the dose that reaches the threshold', () => {
    expect(stockAlertFor({ before: 6, after: 5, refillAt: 5 })).toBe('refill');
    expect(stockAlertFor({ before: 8, after: 3, refillAt: 5 })).toBe('refill');
  });

  it('does not repeat while the stock stays under the threshold', () => {
    expect(stockAlertFor({ before: 4, after: 3, refillAt: 5 })).toBeNull();
    expect(stockAlertFor({ before: 2, after: 1, refillAt: 5 })).toBeNull();
  });

  it('sends the empty reminder when the last dose goes', () => {
    expect(stockAlertFor({ before: 1, after: 0, refillAt: 5 })).toBe('empty');
  });

  it('prefers the empty reminder when one dose crosses both lines', () => {
    expect(stockAlertFor({ before: 6, after: 0, refillAt: 5 })).toBe('empty');
  });

  it('stays quiet when stock is not tracked', () => {
    expect(stockAlertFor({ before: null, after: null, refillAt: 5 })).toBeNull();
    expect(stockAlertFor({ before: 6, after: null, refillAt: 5 })).toBeNull();
  });

  it('stays quiet when the count did not go down', () => {
    expect(stockAlertFor({ before: 5, after: 5, refillAt: 5 })).toBeNull();
    expect(stockAlertFor({ before: 5, after: 6, refillAt: 5 })).toBeNull();
  });

  it('uses the default threshold when the medication has none', () => {
    expect(stockAlertFor({ before: 6, after: 5 })).toBe('refill');
    expect(stockAlertFor({ before: 7, after: 6 })).toBeNull();
  });
});
