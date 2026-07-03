'use server';

// TODO: add Supabase auth guard

import { db } from '@/db/index';
import { concepts } from '@/catalog/db/schema';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { CatalogError } from '@/catalog/lib/errors';
import type { CreateConceptInput, Concept } from '@/catalog/types';

// PostgreSQL unique-violation error code
const PG_UNIQUE_VIOLATION = '23505';

/**
 * Creates a new concept in the catalog for the given fiscal year.
 * Throws YEAR_LOCKED if the year has any locked months.
 * Throws DUPLICATE_CONCEPT if a concept with the same name already exists
 * in the same category and fiscal year.
 */
export async function createConcept(
  input: CreateConceptInput
): Promise<Concept> {
  await assertYearIsEditable(db, input.fiscalYearId);

  try {
    const [row] = await db
      .insert(concepts)
      .values({
        fiscalYearId: input.fiscalYearId,
        categoryId: input.categoryId,
        name: input.name,
        type: input.type,
        frequency: input.frequency,
        // status defaults to 'ACTIVO' via schema default
      })
      .returning();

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
  } catch (err) {
    if (
      isPostgresError(err) &&
      err.code === PG_UNIQUE_VIOLATION
    ) {
      throw new CatalogError('DUPLICATE_CONCEPT');
    }
    throw err;
  }
}

function isPostgresError(err: unknown): err is { code: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as Record<string, unknown>).code === 'string'
  );
}
