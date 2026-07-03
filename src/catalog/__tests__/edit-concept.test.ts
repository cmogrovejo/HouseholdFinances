import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CatalogError } from '@/catalog/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/catalog/lib/immutability-guard');
vi.mock('@/catalog/lib/auth', () => ({ assertAuthenticated: vi.fn().mockResolvedValue(undefined) }));

import { db } from '@/db/index';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { editConcept } from '@/catalog/actions/edit-concept';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BASE_ROW = {
  id: 'concept-001',
  fiscalYearId: 'year-001',
  categoryId: 'cat-001',
  name: 'Original Name',
  type: 'B' as const,
  frequency: 'MENSUAL' as const,
  status: 'ACTIVO' as const,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-06-01'),
};

function setupDbUpdate(returning: unknown[]) {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(returning),
  };
  (db as unknown as Record<string, unknown>).update = vi.fn(() => chain);
  return chain;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('editConcept', () => {
  beforeEach(() => {
    vi.mocked(assertYearIsEditable).mockResolvedValue(undefined);
  });

  it('updates only the name when only name is provided', async () => {
    const updatedRow = { ...BASE_ROW, name: 'New Name' };
    const chain = setupDbUpdate([updatedRow]);

    const result = await editConcept({
      conceptId: 'concept-001',
      fiscalYearId: 'year-001',
      name: 'New Name',
    });

    // The set() call should include name and updatedAt but NOT type/frequency
    const setArg = vi.mocked(chain.set).mock.calls[0][0] as Record<string, unknown>;
    expect(setArg).toHaveProperty('name', 'New Name');
    expect(setArg).toHaveProperty('updatedAt');
    expect(setArg).not.toHaveProperty('type');
    expect(setArg).not.toHaveProperty('frequency');

    expect(result.name).toBe('New Name');
  });

  it('updates type and frequency when both are provided', async () => {
    const updatedRow = { ...BASE_ROW, type: 'L' as const, frequency: 'ANUAL' as const };
    const chain = setupDbUpdate([updatedRow]);

    const result = await editConcept({
      conceptId: 'concept-001',
      fiscalYearId: 'year-001',
      type: 'L',
      frequency: 'ANUAL',
    });

    const setArg = vi.mocked(chain.set).mock.calls[0][0] as Record<string, unknown>;
    expect(setArg).toHaveProperty('type', 'L');
    expect(setArg).toHaveProperty('frequency', 'ANUAL');
    expect(setArg).not.toHaveProperty('name');

    expect(result.type).toBe('L');
    expect(result.frequency).toBe('ANUAL');
  });

  it('throws YEAR_LOCKED when the guard rejects', async () => {
    vi.mocked(assertYearIsEditable).mockRejectedValueOnce(
      new CatalogError('YEAR_LOCKED')
    );

    await expect(
      editConcept({ conceptId: 'concept-001', fiscalYearId: 'year-001', name: 'X' })
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'YEAR_LOCKED'
    );
  });

  it('throws CONCEPT_NOT_FOUND when no row is returned (concept not found)', async () => {
    setupDbUpdate([]);

    await expect(
      editConcept({ conceptId: 'missing-id', fiscalYearId: 'year-001', name: 'X' })
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof CatalogError && err.code === 'CONCEPT_NOT_FOUND'
    );
  });

  it('calls assertYearIsEditable with the correct fiscalYearId', async () => {
    setupDbUpdate([BASE_ROW]);

    await editConcept({
      conceptId: 'concept-001',
      fiscalYearId: 'year-001',
      name: 'X',
    });

    expect(assertYearIsEditable).toHaveBeenCalledWith(db, 'year-001');
  });
});
