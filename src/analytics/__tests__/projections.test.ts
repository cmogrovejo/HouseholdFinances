import { describe, it, expect } from 'vitest';
import {
  computeVirtualReserveFund,
  computeSavingsProjection,
} from '@/analytics/lib/projections';
import type { MonthBudgetRow, MonthActualRow, SavingsRow } from '@/analytics/lib/projections';

describe('computeVirtualReserveFund', () => {
  it('returns zero balance when no ANUAL concepts exist', () => {
    const result = computeVirtualReserveFund([], [], 6);
    expect(result.balance).toBe(0);
    expect(result.provisioned).toBe(0);
    expect(result.paid).toBe(0);
  });

  it('accumulates provisioned amount for months before currentMonth', () => {
    const budgetRows: MonthBudgetRow[] = [
      { month: 1, frequency: 'ANUAL', monthlyAmount: 100 },
      { month: 2, frequency: 'ANUAL', monthlyAmount: 100 },
      { month: 3, frequency: 'ANUAL', monthlyAmount: 100 },
    ];
    // currentMonth = 3 → only months 1 and 2 are counted
    const result = computeVirtualReserveFund(budgetRows, [], 3);
    expect(result.provisioned).toBe(200);
  });

  it('subtracts paid amounts from balance', () => {
    const budgetRows: MonthBudgetRow[] = [
      { month: 1, frequency: 'ANUAL', monthlyAmount: 100 },
      { month: 2, frequency: 'ANUAL', monthlyAmount: 100 },
    ];
    const actualRows: MonthActualRow[] = [
      { month: 1, frequency: 'ANUAL', actualAmount: 1200, status: 'LOCKED' },
    ];
    const result = computeVirtualReserveFund(budgetRows, actualRows, 3);
    expect(result.paid).toBe(1200);
    expect(result.balance).toBe(200 - 1200);
  });

  it('ignores DRAFT actuals in the paid calculation', () => {
    const budgetRows: MonthBudgetRow[] = [
      { month: 1, frequency: 'ANUAL', monthlyAmount: 100 },
    ];
    const actualRows: MonthActualRow[] = [
      { month: 1, frequency: 'ANUAL', actualAmount: 1200, status: 'DRAFT' },
    ];
    const result = computeVirtualReserveFund(budgetRows, actualRows, 3);
    expect(result.paid).toBe(0);
  });

  it('excludes MENSUAL budget rows from provisioned', () => {
    const budgetRows: MonthBudgetRow[] = [
      { month: 1, frequency: 'MENSUAL', monthlyAmount: 100 },
      { month: 1, frequency: 'ANUAL', monthlyAmount: 50 },
    ];
    const result = computeVirtualReserveFund(budgetRows, [], 3);
    expect(result.provisioned).toBe(50);
  });
});

describe('computeSavingsProjection', () => {
  it('returns zero when no A-type concepts exist', () => {
    const rows: SavingsRow[] = [
      { month: 1, type: 'B', monthlyAmount: 100, actualAmount: 100, status: 'LOCKED' },
    ];
    const result = computeSavingsProjection(rows);
    expect(result.total).toBe(0);
  });

  it('sums realized savings from LOCKED months', () => {
    const rows: SavingsRow[] = [
      { month: 1, type: 'A', monthlyAmount: 200, actualAmount: 180, status: 'LOCKED' },
      { month: 2, type: 'A', monthlyAmount: 200, actualAmount: 220, status: 'LOCKED' },
    ];
    const result = computeSavingsProjection(rows);
    expect(result.realizedSavings).toBe(400);
  });

  it('sums projected savings from DRAFT/future months', () => {
    const rows: SavingsRow[] = [
      { month: 3, type: 'A', monthlyAmount: 200, actualAmount: null, status: 'DRAFT' },
      { month: 4, type: 'A', monthlyAmount: 200, actualAmount: null, status: null },
    ];
    const result = computeSavingsProjection(rows);
    expect(result.projectedSavings).toBe(400);
  });

  it('does not double count: LOCKED months use actual, DRAFT use budget', () => {
    const rows: SavingsRow[] = [
      { month: 1, type: 'A', monthlyAmount: 200, actualAmount: 150, status: 'LOCKED' },
      { month: 2, type: 'A', monthlyAmount: 200, actualAmount: null, status: 'DRAFT' },
    ];
    const result = computeSavingsProjection(rows);
    expect(result.realizedSavings).toBe(150);
    expect(result.projectedSavings).toBe(200);
    expect(result.total).toBe(350);
  });
});
