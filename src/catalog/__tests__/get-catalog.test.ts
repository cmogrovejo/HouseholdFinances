import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/db/index', () => ({ db: {} }));

import { db } from '@/db/index';
import { getCatalog } from '@/catalog/actions/get-catalog';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const YEAR_ID = 'year-001';

const CATEGORIES = [
  { id: 'cat-001', fiscalYearId: YEAR_ID, name: 'Gastos Fijos', displayOrder: 0, createdAt: new Date() },
  { id: 'cat-002', fiscalYearId: YEAR_ID, name: 'Gastos Variables', displayOrder: 1, createdAt: new Date() },
  { id: 'cat-003', fiscalYearId: YEAR_ID, name: 'Ahorros', displayOrder: 2, createdAt: new Date() },
];

const ACTIVE_CONCEPTS = [
  {
    id: 'con-001', categoryId: 'cat-001', fiscalYearId: YEAR_ID,
    name: 'Netflix', type: 'L', frequency: 'MENSUAL', status: 'ACTIVO',
    createdAt: new Date(), updatedAt: new Date(),
  },
  {
    id: 'con-002', categoryId: 'cat-002', fiscalYearId: YEAR_ID,
    name: 'Supermercado', type: 'B', frequency: 'MENSUAL', status: 'ACTIVO',
    createdAt: new Date(), updatedAt: new Date(),
  },
];

const INACTIVE_CONCEPT = {
  id: 'con-003', categoryId: 'cat-001', fiscalYearId: YEAR_ID,
  name: 'Gym (cancelled)', type: 'L', frequency: 'MENSUAL', status: 'INACTIVO',
  createdAt: new Date(), updatedAt: new Date(),
};

// ---------------------------------------------------------------------------
// Mock builder
// ---------------------------------------------------------------------------

/**
 * The action calls db.select() twice:
 *  1. For categories (ordered by displayOrder, name)
 *  2. For concepts (filtered by status when includeInactive = false)
 */
function setupDb(conceptRows: unknown[]) {
  let callCount = 0;

  const makeChain = (rows: unknown[]) => ({
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockResolvedValue(rows),
  });

  (db as unknown as Record<string, unknown>).select = vi.fn().mockImplementation(() => {
    callCount++;
    if (callCount === 1) return makeChain(CATEGORIES);
    return makeChain(conceptRows);
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('getCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns only ACTIVO concepts when includeInactive is false', async () => {
    setupDb(ACTIVE_CONCEPTS);

    const result = await getCatalog(YEAR_ID, false);

    const allConcepts = result.flatMap((cat) => cat.concepts);
    expect(allConcepts.every((c) => c.status === 'ACTIVO')).toBe(true);
    expect(allConcepts).toHaveLength(2);
  });

  it('returns all concepts (including INACTIVO) when includeInactive is true', async () => {
    setupDb([...ACTIVE_CONCEPTS, INACTIVE_CONCEPT]);

    const result = await getCatalog(YEAR_ID, true);

    const allConcepts = result.flatMap((cat) => cat.concepts);
    expect(allConcepts).toHaveLength(3);
    expect(allConcepts.some((c) => c.status === 'INACTIVO')).toBe(true);
  });

  it('always returns categories even when they have no matching concepts', async () => {
    // cat-003 (Ahorros) has no concepts in our fixture
    setupDb(ACTIVE_CONCEPTS);

    const result = await getCatalog(YEAR_ID, false);

    expect(result).toHaveLength(3);

    const ahorros = result.find((cat) => cat.name === 'Ahorros');
    expect(ahorros).toBeDefined();
    expect(ahorros?.concepts).toHaveLength(0);
  });

  it('groups concepts under their correct category', async () => {
    setupDb(ACTIVE_CONCEPTS);

    const result = await getCatalog(YEAR_ID, false);

    const gastosFijos = result.find((cat) => cat.name === 'Gastos Fijos');
    const gastosVariables = result.find((cat) => cat.name === 'Gastos Variables');

    expect(gastosFijos?.concepts).toHaveLength(1);
    expect(gastosFijos?.concepts[0].name).toBe('Netflix');

    expect(gastosVariables?.concepts).toHaveLength(1);
    expect(gastosVariables?.concepts[0].name).toBe('Supermercado');
  });

  it('returns an empty array when the fiscal year has no categories', async () => {
    let callCount = 0;
    const emptyChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([]),
    };
    (db as unknown as Record<string, unknown>).select = vi.fn(() => {
      callCount++;
      return emptyChain;
    });

    const result = await getCatalog(YEAR_ID, false);

    expect(result).toEqual([]);
    // Should short-circuit after the first select (categories = empty)
    expect(callCount).toBe(1);
  });
});
