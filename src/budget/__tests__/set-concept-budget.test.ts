import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BudgetError } from '@/budget/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/budget/lib/guards');

import { db } from '@/db/index';
import {
  assertAuthenticated,
  assertYearIsEditable,
} from '@/budget/lib/guards';
import { setConceptBudget } from '@/budget/actions/set-concept-budget';

const YEAR_ID = 'year-001';
const CONCEPT_ID = 'concept-001';

const CONCEPT_ROW = {
  id: CONCEPT_ID,
  name: 'Netflix',
  type: 'L' as const,
  frequency: 'MENSUAL' as const,
  status: 'ACTIVO' as const,
  categoryId: 'cat-001',
};

const BUDGET_ROW = {
  id: 'budget-001',
  fiscalYearId: YEAR_ID,
  conceptId: CONCEPT_ID,
  monthlyAmount: '10.00',
  annualTotal: null,
  actualPaymentMonth: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function setupDbForMensual() {
  const selectChain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([CONCEPT_ROW]),
  };
  const upsertChain = {
    values: vi.fn().mockReturnThis(),
    onConflictDoUpdate: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([BUDGET_ROW]),
  };
  (db as unknown as Record<string, unknown>).select = vi.fn(() => selectChain);
  (db as unknown as Record<string, unknown>).insert = vi.fn(() => upsertChain);
}

function setupDbForAnual() {
  const anualBudgetRow = {
    ...BUDGET_ROW,
    monthlyAmount: '100.00',
    annualTotal: '1200.00',
    actualPaymentMonth: 3,
  };
  const selectChain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([{ ...CONCEPT_ROW, frequency: 'ANUAL' }]),
  };
  const upsertChain = {
    values: vi.fn().mockReturnThis(),
    onConflictDoUpdate: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([anualBudgetRow]),
  };
  (db as unknown as Record<string, unknown>).select = vi.fn(() => selectChain);
  (db as unknown as Record<string, unknown>).insert = vi.fn(() => upsertChain);
}

describe('setConceptBudget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assertAuthenticated).mockResolvedValue(undefined);
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  describe('MENSUAL concept', () => {
    it('stores the monthly amount directly', async () => {
      setupDbForMensual();
      const result = await setConceptBudget({
        fiscalYearId: YEAR_ID,
        conceptId: CONCEPT_ID,
        frequency: 'MENSUAL',
        monthlyAmount: 10,
      });
      expect(result.monthlyAmount).toBe('10.00');
      expect(result.annualTotal).toBeNull();
    });

    it('calls both guards before writing', async () => {
      setupDbForMensual();
      await setConceptBudget({
        fiscalYearId: YEAR_ID,
        conceptId: CONCEPT_ID,
        frequency: 'MENSUAL',
        monthlyAmount: 10,
      });
      expect(assertAuthenticated).toHaveBeenCalledOnce();
      expect(assertYearIsEditable).toHaveBeenCalledWith(db, YEAR_ID);
    });
  });

  describe('ANUAL concept', () => {
    it('computes monthlyAmount as annualTotal / 12', async () => {
      setupDbForAnual();
      const result = await setConceptBudget({
        fiscalYearId: YEAR_ID,
        conceptId: CONCEPT_ID,
        frequency: 'ANUAL',
        annualTotal: 1200,
        actualPaymentMonth: 3,
      });
      expect(result.monthlyAmount).toBe('100.00');
      expect(result.annualTotal).toBe('1200.00');
      expect(result.actualPaymentMonth).toBe(3);
    });
  });

  it('throws CONCEPT_NOT_FOUND when concept does not belong to the year', async () => {
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    (db as unknown as Record<string, unknown>).select = vi.fn(() => selectChain);

    await expect(
      setConceptBudget({
        fiscalYearId: YEAR_ID,
        conceptId: 'nonexistent',
        frequency: 'MENSUAL',
        monthlyAmount: 10,
      })
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof BudgetError && err.code === 'CONCEPT_NOT_FOUND'
    );
  });

  it('throws YEAR_LOCKED when the year guard rejects', async () => {
    vi.mocked(assertYearIsEditable).mockRejectedValueOnce(
      new BudgetError('YEAR_LOCKED', 'Año bloqueado.')
    );

    await expect(
      setConceptBudget({
        fiscalYearId: YEAR_ID,
        conceptId: CONCEPT_ID,
        frequency: 'MENSUAL',
        monthlyAmount: 10,
      })
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof BudgetError && err.code === 'YEAR_LOCKED'
    );
  });
});
