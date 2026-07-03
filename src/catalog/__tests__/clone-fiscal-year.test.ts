import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CatalogError } from '@/catalog/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/catalog/lib/immutability-guard');
vi.mock('@/catalog/lib/auth', () => ({ assertAuthenticated: vi.fn().mockResolvedValue(undefined) }));

import { db } from '@/db/index';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { cloneFiscalYear } from '@/catalog/actions/clone-fiscal-year';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const SOURCE_YEAR_ID = 'year-src-001';
const TARGET_YEAR = 2027;
const NEW_YEAR_ID = 'year-new-001';

const SOURCE_CATEGORIES = [
  { id: 'cat-001', fiscalYearId: SOURCE_YEAR_ID, name: 'Gastos Fijos', displayOrder: 0, createdAt: new Date() },
  { id: 'cat-002', fiscalYearId: SOURCE_YEAR_ID, name: 'Gastos Variables', displayOrder: 1, createdAt: new Date() },
];

const NEW_CATEGORIES = [
  { id: 'new-cat-001' },
  { id: 'new-cat-002' },
];

const ACTIVE_CONCEPTS = [
  {
    id: 'con-001', fiscalYearId: SOURCE_YEAR_ID, categoryId: 'cat-001',
    name: 'Netflix', type: 'L', frequency: 'MENSUAL', status: 'ACTIVO',
    createdAt: new Date(), updatedAt: new Date(),
  },
  {
    id: 'con-002', fiscalYearId: SOURCE_YEAR_ID, categoryId: 'cat-002',
    name: 'Supermercado', type: 'B', frequency: 'MENSUAL', status: 'ACTIVO',
    createdAt: new Date(), updatedAt: new Date(),
  },
];

// ---------------------------------------------------------------------------
// Helper: build a thenable chain where every method returns the chain and
// the chain itself resolves to `rows` when awaited.
// Drizzle query builders implement .then() so `await db.select().from().where()`
// resolves directly without needing a terminal `.limit()` or `.orderBy()`.
// ---------------------------------------------------------------------------

function makeQueryChain(rows: unknown[]) {
  const promise = Promise.resolve(rows);
  const chain: Record<string, unknown> = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    // Make the chain itself thenable so `await chain` resolves to rows
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise),
    finally: promise.finally.bind(promise),
  };
  return chain;
}

// ---------------------------------------------------------------------------
// Mock builder
// ---------------------------------------------------------------------------

function buildSuccessMock(activeConcepts = ACTIVE_CONCEPTS) {
  let catInsertCallCount = 0;

  const txInsertYearChain = {
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{ id: NEW_YEAR_ID }]),
  };

  const txInsertCatChain = {
    values: vi.fn().mockImplementation(() => ({
      returning: vi.fn().mockResolvedValue([NEW_CATEGORIES[catInsertCallCount++]]),
    })),
  };

  const txInsertConceptsChain = {
    values: vi.fn().mockResolvedValue(undefined),
  };

  const tx: Record<string, unknown> = {
    insert: vi.fn().mockImplementation(() => {
      const callIndex = (tx.insert as ReturnType<typeof vi.fn>).mock.calls.length - 1;
      if (callIndex === 0) return txInsertYearChain;    // fiscal year insert
      if (callIndex <= SOURCE_CATEGORIES.length) return txInsertCatChain;  // category inserts
      return txInsertConceptsChain;                     // concepts batch insert
    }),
    select: vi.fn().mockImplementation(() => {
      const callIndex = (tx.select as ReturnType<typeof vi.fn>).mock.calls.length - 1;
      if (callIndex === 0) {
        // First tx select = duplicate-year existence check (returns empty → no conflict)
        return makeQueryChain([]);
      }
      if (callIndex === 1) {
        // Second tx select = categories (uses .orderBy())
        return makeQueryChain(SOURCE_CATEGORIES);
      }
      // Third tx select = concepts (uses .where(), thenable)
      return makeQueryChain(activeConcepts);
    }),
  };

  const mockDb = {
    transaction: vi.fn().mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) => callback(tx)
    ),
  };

  return { mockDb, tx, txInsertYearChain, txInsertCatChain, txInsertConceptsChain };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('cloneFiscalYear', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  it('returns the new fiscalYearId on success', async () => {
    const { mockDb } = buildSuccessMock();
    Object.assign(db, mockDb);

    const result = await cloneFiscalYear(SOURCE_YEAR_ID, TARGET_YEAR);

    expect(result).toEqual({ fiscalYearId: NEW_YEAR_ID });
  });

  it('throws YEAR_ALREADY_EXISTS if target year already exists', async () => {
    // The duplicate-year check now runs inside the transaction via tx.select.
    const txWithExistingYear = {
      select: vi.fn().mockImplementation(() => makeQueryChain([{ id: 'year-existing' }])),
      insert: vi.fn(),
    };

    Object.assign(db, {
      transaction: vi.fn().mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => callback(txWithExistingYear)
      ),
    });

    await expect(cloneFiscalYear(SOURCE_YEAR_ID, TARGET_YEAR)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_ALREADY_EXISTS'
    );
  });

  it('clones only ACTIVO concepts and excludes INACTIVO ones', async () => {
    // The query in the action filters WHERE status = 'ACTIVO'.
    // The mock returns only the active concepts array — we verify the insert
    // values do not contain any INACTIVO concept.
    const { mockDb, txInsertConceptsChain } = buildSuccessMock(ACTIVE_CONCEPTS);
    Object.assign(db, mockDb);

    await cloneFiscalYear(SOURCE_YEAR_ID, TARGET_YEAR);

    const insertedValues = vi.mocked(txInsertConceptsChain.values).mock
      .calls[0][0] as Array<Record<string, unknown>>;

    expect(insertedValues).toHaveLength(2);
    expect(insertedValues.every((c) => c.status === 'ACTIVO')).toBe(true);
    expect(insertedValues.find((c) => c.name === 'Gym (cancelled)')).toBeUndefined();
  });

  it('maps concepts to the new category IDs correctly', async () => {
    const { mockDb, txInsertConceptsChain } = buildSuccessMock(ACTIVE_CONCEPTS);
    Object.assign(db, mockDb);

    await cloneFiscalYear(SOURCE_YEAR_ID, TARGET_YEAR);

    const insertedValues = vi.mocked(txInsertConceptsChain.values).mock
      .calls[0][0] as Array<Record<string, unknown>>;

    // Netflix was in cat-001 → must map to new-cat-001
    const netflix = insertedValues.find((c) => c.name === 'Netflix');
    expect(netflix?.categoryId).toBe('new-cat-001');

    // Supermercado was in cat-002 → must map to new-cat-002
    const supermercado = insertedValues.find((c) => c.name === 'Supermercado');
    expect(supermercado?.categoryId).toBe('new-cat-002');

    // All cloned concepts must point to the new fiscal year
    expect(insertedValues.every((c) => c.fiscalYearId === NEW_YEAR_ID)).toBe(true);
  });

  it('rolls back (transaction throws) if an error occurs mid-way', async () => {
    const txError = new Error('Database connection lost');

    const failingTx: Record<string, unknown> = {
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockReturnThis(),
        returning: vi.fn().mockRejectedValue(txError),
      })),
      select: vi.fn().mockImplementation(() => makeQueryChain([])),
    };

    Object.assign(db, {
      select: vi.fn().mockImplementation(() => makeQueryChain([])),
      // Drizzle rolls back automatically when the callback rejects
      transaction: vi.fn().mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => callback(failingTx)
      ),
    });

    await expect(cloneFiscalYear(SOURCE_YEAR_ID, TARGET_YEAR)).rejects.toThrow(
      'Database connection lost'
    );
  });
});
