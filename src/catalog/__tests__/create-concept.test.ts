import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CatalogError } from '@/catalog/lib/errors';

// ---------------------------------------------------------------------------
// Mock the db singleton and the immutability guard before importing the action.
// Vitest hoists vi.mock() calls to the top of the file automatically.
// ---------------------------------------------------------------------------

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/catalog/lib/immutability-guard');

import { db } from '@/db/index';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { createConcept } from '@/catalog/actions/create-concept';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const VALID_INPUT = {
  fiscalYearId: 'year-001',
  categoryId: 'cat-001',
  name: 'Netflix',
  type: 'L' as const,
  frequency: 'MENSUAL' as const,
};

const CONCEPT_ROW = {
  id: 'concept-001',
  fiscalYearId: VALID_INPUT.fiscalYearId,
  categoryId: VALID_INPUT.categoryId,
  name: VALID_INPUT.name,
  type: VALID_INPUT.type,
  frequency: VALID_INPUT.frequency,
  status: 'ACTIVO',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

function setupDbInsert(returning: unknown[]) {
  const chain = {
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(returning),
  };
  (db as unknown as Record<string, unknown>).insert = vi.fn(() => chain);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('createConcept', () => {
  beforeEach(() => {
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  it('inserts the concept and returns it with status ACTIVO by default', async () => {
    setupDbInsert([CONCEPT_ROW]);

    const result = await createConcept(VALID_INPUT);

    expect(result.status).toBe('ACTIVO');
    expect(result.name).toBe('Netflix');
    expect(result.type).toBe('L');
  });

  it('calls assertYearIsEditable with the correct fiscalYearId', async () => {
    setupDbInsert([CONCEPT_ROW]);

    await createConcept(VALID_INPUT);

    expect(assertYearIsEditable).toHaveBeenCalledWith(db, VALID_INPUT.fiscalYearId);
  });

  it('throws YEAR_LOCKED when the guard rejects', async () => {
    vi.mocked(assertYearIsEditable).mockRejectedValueOnce(
      new CatalogError('YEAR_LOCKED')
    );

    await expect(createConcept(VALID_INPUT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_LOCKED'
    );
  });

  it('throws DUPLICATE_CONCEPT on PostgreSQL unique-violation (code 23505)', async () => {
    const pgUniqueError = Object.assign(new Error('unique violation'), {
      code: '23505',
    });
    const chain = {
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockRejectedValue(pgUniqueError),
    };
    (db as unknown as Record<string, unknown>).insert = vi.fn(() => chain);

    await expect(createConcept(VALID_INPUT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'DUPLICATE_CONCEPT'
    );
  });

  it('re-throws non-unique database errors as-is', async () => {
    const genericError = new Error('connection timeout');
    const chain = {
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockRejectedValue(genericError),
    };
    (db as unknown as Record<string, unknown>).insert = vi.fn(() => chain);

    await expect(createConcept(VALID_INPUT)).rejects.toThrow('connection timeout');
  });
});
