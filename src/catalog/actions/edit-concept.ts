'use server';

import { eq, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { concepts } from '@/catalog/db/schema';
import { assertAuthenticated } from '@/catalog/lib/auth';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { CatalogError } from '@/catalog/lib/errors';
import type { EditConceptInput, Concept } from '@/catalog/types';

// PostgreSQL unique-violation error code
const PG_UNIQUE_VIOLATION = '23505';

/**
 * Updates only the fields provided in the input (partial update).
 * Throws YEAR_LOCKED if the fiscal year has any locked months.
 * Throws CONCEPT_NOT_FOUND if the concept does not exist.
 * Throws DUPLICATE_CONCEPT if the new name already exists in the same
 * (fiscalYearId, categoryId).
 */
export async function editConcept(input: EditConceptInput): Promise<Concept> {
  await assertAuthenticated();
  await assertYearIsEditable(db, input.fiscalYearId);

  // Build a partial update object — only include fields that were provided
  const patch: Record<string, unknown> = {
    updatedAt: new Date(),
  };
  if (input.name !== undefined) patch.name = input.name;
  if (input.type !== undefined) patch.type = input.type;
  if (input.frequency !== undefined) patch.frequency = input.frequency;

  let row: typeof concepts.$inferSelect | undefined;

  try {
    const result = await db
      .update(concepts)
      .set(patch)
      .where(
        and(
          eq(concepts.id, input.conceptId),
          eq(concepts.fiscalYearId, input.fiscalYearId)
        )
      )
      .returning();
    row = result[0];
  } catch (err) {
    if (isPostgresError(err) && err.code === PG_UNIQUE_VIOLATION) {
      throw new CatalogError(
        'DUPLICATE_CONCEPT',
        'Ya existe un concepto con ese nombre en esta categoría.'
      );
    }
    throw err;
  }

  if (!row) {
    throw new CatalogError('CONCEPT_NOT_FOUND');
  }

  return {
    id: row.id,
    categoryId: row.categoryId,
    fiscalYearId: row.fiscalYearId,
    name: row.name,
    type: row.type,
    frequency: row.frequency,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function isPostgresError(err: unknown): err is { code: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as Record<string, unknown>).code === 'string'
  );
}
