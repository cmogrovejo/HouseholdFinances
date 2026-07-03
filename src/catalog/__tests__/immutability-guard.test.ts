import { describe, it, expect, vi, beforeEach } from 'vitest';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { CatalogError } from '@/catalog/lib/errors';
import type { DrizzleDb } from '@/db/index';

// ---------------------------------------------------------------------------
// Build a chainable Drizzle query mock
// The real db.select().from().where().limit() chain returns a Promise.
// ---------------------------------------------------------------------------

function buildSelectMock(resolvedRows: unknown[]) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(resolvedRows),
  };
  return { select: vi.fn(() => chain), _chain: chain };
}

function makeMockDb(rows: unknown[]): DrizzleDb {
  const { select } = buildSelectMock(rows);
  return { select } as unknown as DrizzleDb;
}

describe('assertYearIsEditable', () => {
  const YEAR_ID = 'fiscal-year-uuid-001';

  it('passes (no error) when no fiscal months exist for the year', async () => {
    const mockDb = makeMockDb([]);
    await expect(assertYearIsEditable(mockDb, YEAR_ID)).resolves.toBeUndefined();
  });

  it('passes when all fiscal months are in DRAFT status', async () => {
    // The query filters WHERE status = LOCKED, so DRAFT rows return nothing
    const mockDb = makeMockDb([]);
    await expect(assertYearIsEditable(mockDb, YEAR_ID)).resolves.toBeUndefined();
  });

  it('throws YEAR_LOCKED when at least one LOCKED month exists', async () => {
    const mockDb = makeMockDb([{ id: 'month-uuid-001' }]);

    await expect(assertYearIsEditable(mockDb, YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_LOCKED'
    );
  });

  it('throws YEAR_LOCKED with the correct Spanish message', async () => {
    const mockDb = makeMockDb([{ id: 'month-uuid-001' }]);

    await expect(assertYearIsEditable(mockDb, YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError &&
        err.message === 'Este año tiene meses bloqueados y no puede ser modificado.'
    );
  });
});
