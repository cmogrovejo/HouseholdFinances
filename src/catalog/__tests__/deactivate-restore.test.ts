import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CatalogError } from '@/catalog/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/catalog/lib/immutability-guard');
vi.mock('@/catalog/lib/auth', () => ({ assertAuthenticated: vi.fn().mockResolvedValue(undefined) }));

import { db } from '@/db/index';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { deactivateConcept } from '@/catalog/actions/deactivate-concept';
import { restoreConcept } from '@/catalog/actions/restore-concept';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CONCEPT_ID = 'concept-001';
const YEAR_ID = 'year-001';

/**
 * Sets up db.update() to return either rows (success) or empty (not found).
 */
function setupDb(returnRows: unknown[]) {
  const updateChain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(returnRows),
  };
  (db as unknown as Record<string, unknown>).update = vi.fn(() => updateChain);
  return { updateChain };
}

// ---------------------------------------------------------------------------
// deactivateConcept
// ---------------------------------------------------------------------------

describe('deactivateConcept', () => {
  beforeEach(() => {
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  it('calls update with status INACTIVO', async () => {
    const { updateChain } = setupDb([{ id: CONCEPT_ID }]);

    await deactivateConcept(CONCEPT_ID, YEAR_ID);

    const setArg = vi.mocked(updateChain.set).mock.calls[0][0] as Record<string, unknown>;
    expect(setArg).toHaveProperty('status', 'INACTIVO');
    expect(setArg).toHaveProperty('updatedAt');
  });

  it('calls assertYearIsEditable with the provided fiscalYearId', async () => {
    setupDb([{ id: CONCEPT_ID }]);

    await deactivateConcept(CONCEPT_ID, YEAR_ID);

    expect(assertYearIsEditable).toHaveBeenCalledWith(db, YEAR_ID);
  });

  it('throws YEAR_LOCKED when the guard rejects', async () => {
    setupDb([{ id: CONCEPT_ID }]);
    vi.mocked(assertYearIsEditable).mockRejectedValueOnce(
      new CatalogError('YEAR_LOCKED')
    );

    await expect(deactivateConcept(CONCEPT_ID, YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_LOCKED'
    );
  });

  it('throws CONCEPT_NOT_FOUND when concept does not exist', async () => {
    setupDb([]);

    await expect(deactivateConcept('nonexistent', YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'CONCEPT_NOT_FOUND'
    );
  });
});

// ---------------------------------------------------------------------------
// restoreConcept
// ---------------------------------------------------------------------------

describe('restoreConcept', () => {
  beforeEach(() => {
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  it('calls update with status ACTIVO', async () => {
    const { updateChain } = setupDb([{ id: CONCEPT_ID }]);

    await restoreConcept(CONCEPT_ID, YEAR_ID);

    const setArg = vi.mocked(updateChain.set).mock.calls[0][0] as Record<string, unknown>;
    expect(setArg).toHaveProperty('status', 'ACTIVO');
    expect(setArg).toHaveProperty('updatedAt');
  });

  it('calls assertYearIsEditable with the provided fiscalYearId', async () => {
    setupDb([{ id: CONCEPT_ID }]);

    await restoreConcept(CONCEPT_ID, YEAR_ID);

    expect(assertYearIsEditable).toHaveBeenCalledWith(db, YEAR_ID);
  });

  it('throws YEAR_LOCKED when the guard rejects', async () => {
    setupDb([{ id: CONCEPT_ID }]);
    vi.mocked(assertYearIsEditable).mockRejectedValueOnce(
      new CatalogError('YEAR_LOCKED')
    );

    await expect(restoreConcept(CONCEPT_ID, YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_LOCKED'
    );
  });

  it('throws CONCEPT_NOT_FOUND when concept does not exist', async () => {
    setupDb([]);

    await expect(restoreConcept('nonexistent', YEAR_ID)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'CONCEPT_NOT_FOUND'
    );
  });
});
