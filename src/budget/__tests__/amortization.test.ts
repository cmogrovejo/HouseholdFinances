import { describe, it, expect } from 'vitest';
import { computeMonthlyAmount } from '@/budget/lib/amortization';

describe('computeMonthlyAmount', () => {
  it('divides annual total by 12 and rounds to 2 decimals', () => {
    expect(computeMonthlyAmount(1200)).toBe(100);
    expect(computeMonthlyAmount(1000)).toBeCloseTo(83.33, 1);
  });

  it('handles zero', () => {
    expect(computeMonthlyAmount(0)).toBe(0);
  });

  it('returns a positive number for positive input', () => {
    expect(computeMonthlyAmount(600)).toBe(50);
  });
});
