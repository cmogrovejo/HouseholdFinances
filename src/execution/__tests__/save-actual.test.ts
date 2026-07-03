import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExecutionError } from '@/execution/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/execution/lib/guards');

import { db } from '@/db/index';
import { assertAuthenticated, assertMonthIsEditable } from '@/execution/lib/guards';
import { saveActual } from '@/execution/actions/save-actual';

const VALID_INPUT = {
  fiscalMonthId: 'month-001',
  conceptId: 'concept-001',
  fiscalYearId: 'year-001',
  actualAmount: 50,
};

function setupDb(conceptFound = true) {
  const selectChain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(conceptFound ? [{ id: 'concept-001' }] : []),
  };
  const upsertChain = {
    values: vi.fn().mockReturnThis(),
    onConflictDoUpdate: vi.fn().mockResolvedValue([]),
  };
  (db as unknown as Record<string, unknown>).select = vi.fn(() => selectChain);
  (db as unknown as Record<string, unknown>).insert = vi.fn(() => upsertChain);
}

describe('saveActual', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assertAuthenticated).mockResolvedValue(undefined);
    vi.mocked(assertMonthIsEditable).mockResolvedValue(undefined);
  });

  it('calls both guards before writing', async () => {
    setupDb();
    await saveActual(VALID_INPUT);
    expect(assertAuthenticated).toHaveBeenCalledOnce();
    expect(assertMonthIsEditable).toHaveBeenCalledWith(db, VALID_INPUT.fiscalMonthId);
  });

  it('throws MONTH_LOCKED when guard rejects', async () => {
    vi.mocked(assertMonthIsEditable).mockRejectedValueOnce(
      new ExecutionError('MONTH_LOCKED', 'Mes bloqueado.')
    );
    await expect(saveActual(VALID_INPUT)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'MONTH_LOCKED'
    );
  });

  it('throws CONCEPT_NOT_FOUND when concept does not belong to the year', async () => {
    setupDb(false);
    await expect(saveActual(VALID_INPUT)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'CONCEPT_NOT_FOUND'
    );
  });

  it('resolves successfully on valid input', async () => {
    setupDb();
    await expect(saveActual(VALID_INPUT)).resolves.toBeUndefined();
  });
});
