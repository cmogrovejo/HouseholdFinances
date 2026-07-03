'use server';

import { eq, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears, categories, concepts } from '@/catalog/db/schema';
import { assertAuthenticated } from '@/catalog/lib/auth';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { CatalogError } from '@/catalog/lib/errors';

// PostgreSQL unique-violation error code
const PG_UNIQUE_VIOLATION = '23505';

function isPostgresError(err: unknown): err is { code: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as Record<string, unknown>).code === 'string'
  );
}

/**
 * Clones a fiscal year's catalog (categories + active concepts) into a new
 * fiscal year with the given year number.
 *
 * Rules:
 *  - Only ACTIVO concepts are cloned; INACTIVO concepts are excluded.
 *  - All source concepts are fetched in a single query to avoid N+1.
 *  - The entire operation runs inside a Drizzle transaction — partial clones
 *    are rolled back automatically on failure.
 *  - The duplicate-year check runs inside the transaction to eliminate the
 *    TOCTOU race between concurrent requests.
 *
 * @param sourceYearId - UUID of the fiscal year to clone from.
 * @param targetYear   - Numeric year for the new fiscal year (e.g. 2027).
 * @returns The new fiscal year's UUID.
 */
export async function cloneFiscalYear(
  sourceYearId: string,
  targetYear: number
): Promise<{ fiscalYearId: string }> {
  await assertAuthenticated();
  await assertYearIsEditable(db, sourceYearId);

  const newFiscalYearId = await db.transaction(async (tx) => {
    // 1. Check target year doesn't already exist, then insert — inside the
    //    transaction to eliminate the TOCTOU race between concurrent requests.
    const [existing] = await tx
      .select({ id: fiscalYears.id })
      .from(fiscalYears)
      .where(eq(fiscalYears.year, targetYear))
      .limit(1);

    if (existing) {
      throw new CatalogError('YEAR_ALREADY_EXISTS');
    }

    let newYear: { id: string };
    try {
      [newYear] = await tx
        .insert(fiscalYears)
        .values({ year: targetYear })
        .returning({ id: fiscalYears.id });
    } catch (err) {
      if (isPostgresError(err) && err.code === PG_UNIQUE_VIOLATION) {
        throw new CatalogError(
          'YEAR_ALREADY_EXISTS',
          'Ya existe un año fiscal con ese número.'
        );
      }
      throw err;
    }

    // 2. Fetch source categories ordered for deterministic mapping
    const sourceCategories = await tx
      .select()
      .from(categories)
      .where(eq(categories.fiscalYearId, sourceYearId))
      .orderBy(categories.displayOrder, categories.name);

    if (sourceCategories.length === 0) {
      return newYear.id;
    }

    // 3. Insert cloned categories and build old→new ID map
    const categoryIdMap = new Map<string, string>();

    for (const sourceCat of sourceCategories) {
      const [newCat] = await tx
        .insert(categories)
        .values({
          fiscalYearId: newYear.id,
          name: sourceCat.name,
          displayOrder: sourceCat.displayOrder,
        })
        .returning({ id: categories.id });

      categoryIdMap.set(sourceCat.id, newCat.id);
    }

    // 4. Fetch ALL active concepts for the source year in ONE query (no N+1)
    const sourceConcepts = await tx
      .select()
      .from(concepts)
      .where(
        and(
          eq(concepts.fiscalYearId, sourceYearId),
          eq(concepts.status, 'ACTIVO')
        )
      );

    if (sourceConcepts.length === 0) {
      return newYear.id;
    }

    // 5. Insert cloned concepts mapped to the new category IDs
    const conceptValues = sourceConcepts.map((c) => {
      const newCategoryId = categoryIdMap.get(c.categoryId);
      if (!newCategoryId) {
        throw new Error(
          `Integrity error: source category ${c.categoryId} has no mapping.`
        );
      }
      return {
        fiscalYearId: newYear.id,
        categoryId: newCategoryId,
        name: c.name,
        type: c.type,
        frequency: c.frequency,
        status: 'ACTIVO' as const,
      };
    });

    await tx.insert(concepts).values(conceptValues);

    return newYear.id;
  });

  return { fiscalYearId: newFiscalYearId };
}
