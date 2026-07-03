import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/db/index', () => ({ db: {} }));

import { db } from '@/db/index';
import { getBudget } from '@/budget/actions/get-budget';

const YEAR_ID = 'year-001';

const CATEGORIES = [
  { id: 'cat-001', fiscalYearId: YEAR_ID, name: 'Gastos Fijos', displayOrder: 0, createdAt: new Date() },
  { id: 'cat-002', fiscalYearId: YEAR_ID, name: 'Ahorros', displayOrder: 1, createdAt: new Date() },
];

const CONCEPT_BUDGET_ROWS = [
  {
    conceptId: 'con-001',
    conceptName: 'Netflix',
    conceptType: 'L',
    conceptFrequency: 'MENSUAL',
    conceptStatus: 'ACTIVO',
    categoryId: 'cat-001',
    budgetId: 'bud-001',
    monthlyAmount: '10.00',
    annualTotal: null,
    actualPaymentMonth: null,
  },
  {
    conceptId: 'con-002',
    conceptName: 'Seguro',
    conceptType: 'B',
    conceptFrequency: 'ANUAL',
    conceptStatus: 'ACTIVO',
    categoryId: 'cat-002',
    budgetId: 'bud-002',
    monthlyAmount: '100.00',
    annualTotal: '1200.00',
    actualPaymentMonth: 3,
  },
];

function setupDb(conceptRows: unknown[]) {
  let callCount = 0;
  (db as unknown as Record<string, unknown>).select = vi.fn().mockImplementation(() => {
    callCount++;
    const makeChain = (rows: unknown[]) => ({
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue(rows),
      leftJoin: vi.fn().mockReturnThis(),
    });
    if (callCount === 1) return makeChain(CATEGORIES);
    return makeChain(conceptRows);
  });
}

describe('getBudget', () => {
  beforeEach(() => vi.clearAllMocks());

  it('groups concept budgets under their category', async () => {
    setupDb(CONCEPT_BUDGET_ROWS);
    const result = await getBudget(YEAR_ID);
    expect(result).toHaveLength(2);
    const gastosFijos = result.find((c) => c.name === 'Gastos Fijos');
    expect(gastosFijos?.concepts).toHaveLength(1);
    expect(gastosFijos?.concepts[0].conceptName).toBe('Netflix');
  });

  it('includes annualTotal and actualPaymentMonth for ANUAL concepts', async () => {
    setupDb(CONCEPT_BUDGET_ROWS);
    const result = await getBudget(YEAR_ID);
    const ahorros = result.find((c) => c.name === 'Ahorros');
    const seguro = ahorros?.concepts[0];
    expect(seguro?.annualTotal).toBe('1200.00');
    expect(seguro?.actualPaymentMonth).toBe(3);
  });

  it('returns empty array when no categories exist', async () => {
    let callCount = 0;
    const emptyChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([]),
      leftJoin: vi.fn().mockReturnThis(),
    };
    (db as unknown as Record<string, unknown>).select = vi.fn(() => {
      callCount++;
      return emptyChain;
    });
    const result = await getBudget(YEAR_ID);
    expect(result).toEqual([]);
    expect(callCount).toBe(1);
  });

  it('returns category with empty concepts array when no concepts have budgets', async () => {
    setupDb([]);
    const result = await getBudget(YEAR_ID);
    expect(result).toHaveLength(2);
    expect(result[0].concepts).toHaveLength(0);
  });
});
