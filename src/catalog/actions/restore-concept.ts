'use server';

import { eq, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { concepts } from '@/catalog/db/schema';
import { assertAuthenticated } from '@/catalog/lib/auth';
import { assertYearIsEditable } from '@/catalog/lib/immutability-guard';
import { CatalogError } from '@/catalog/lib/errors';

/**
 * Reactivates a previously deactivated concept by setting status to ACTIVO.
 * Throws YEAR_LOCKED if the concept's fiscal year has any locked months.
 * Throws CONCEPT_NOT_FOUND if the concept does not exist.
 */
export async function restoreConcept(
  conceptId: string,
  fiscalYearId: string
): Promise<void> {
  await assertAuthenticated();
  await assertYearIsEditable(db, fiscalYearId);

  const result = await db
    .update(concepts)
    .set({ status: 'ACTIVO', updatedAt: new Date() })
    .where(
      and(
        eq(concepts.id, conceptId),
        eq(concepts.fiscalYearId, fiscalYearId)
      )
    )
    .returning({ id: concepts.id });

  if (result.length === 0) {
    throw new CatalogError('CONCEPT_NOT_FOUND');
  }
}
