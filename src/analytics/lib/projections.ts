/**
 * Pure computation functions for the analytics projection engine.
 * All inputs and outputs are plain numbers — no DB calls here.
 * These are unit-tested in isolation.
 */

export interface MonthBudgetRow {
  month: number;
  frequency: 'MENSUAL' | 'ANUAL';
  monthlyAmount: number;
}

export interface MonthActualRow {
  month: number;
  frequency: 'MENSUAL' | 'ANUAL';
  actualAmount: number;
  status: 'DRAFT' | 'LOCKED';
}

export interface SavingsRow {
  month: number;
  type: 'B' | 'L' | 'A';
  monthlyAmount: number;
  actualAmount: number | null;
  status: 'DRAFT' | 'LOCKED' | null;
}

/**
 * Virtual Reserve Fund for month M.
 * = Σ(ANUAL monthly_amount for months 1..M-1)
 * - Σ(ANUAL actual_amount for LOCKED months 1..M-1)
 */
export function computeVirtualReserveFund(
  budgetRows: MonthBudgetRow[],
  actualRows: MonthActualRow[],
  currentMonth: number
): { provisioned: number; paid: number; balance: number } {
  const provisioned = budgetRows
    .filter((r) => r.frequency === 'ANUAL' && r.month < currentMonth)
    .reduce((sum, r) => sum + r.monthlyAmount, 0);

  const paid = actualRows
    .filter(
      (r) => r.frequency === 'ANUAL' && r.status === 'LOCKED' && r.month < currentMonth
    )
    .reduce((sum, r) => sum + r.actualAmount, 0);

  return {
    provisioned: round2(provisioned),
    paid: round2(paid),
    balance: round2(provisioned - paid),
  };
}

/**
 * Year-end savings projection.
 * = Σ(A-type actuals from LOCKED months)
 * + Σ(A-type budget from DRAFT/future months)
 *
 * "Savings" = A-type concepts (Ahorro/Inversión).
 */
export function computeSavingsProjection(rows: SavingsRow[]): {
  realizedSavings: number;
  projectedSavings: number;
  total: number;
} {
  const realized = rows
    .filter((r) => r.type === 'A' && r.status === 'LOCKED' && r.actualAmount !== null)
    .reduce((sum, r) => sum + (r.actualAmount ?? 0), 0);

  const projected = rows
    .filter((r) => r.type === 'A' && r.status !== 'LOCKED')
    .reduce((sum, r) => sum + r.monthlyAmount, 0);

  return {
    realizedSavings: round2(realized),
    projectedSavings: round2(projected),
    total: round2(realized + projected),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
