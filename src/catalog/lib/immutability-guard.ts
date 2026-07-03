import { eq, and } from 'drizzle-orm';
import type { DrizzleDb } from '@/db/index';
import { fiscalMonths } from '@/catalog/db/schema';
import { CatalogError } from '@/catalog/lib/errors';

/**
 * Throws a YEAR_LOCKED CatalogError if the fiscal year has at least one
 * LOCKED month. Must be called at the top of every catalog write action.
 */
export async function assertYearIsEditable(
  db: DrizzleDb,
  fiscalYearId: string
): Promise<void> {
  const lockedMonths = await db
    .select({ id: fiscalMonths.id })
    .from(fiscalMonths)
    .where(
      and(
        eq(fiscalMonths.fiscalYearId, fiscalYearId),
        eq(fiscalMonths.status, 'LOCKED')
      )
    )
    .limit(1);

  if (lockedMonths.length > 0) {
    throw new CatalogError('YEAR_LOCKED');
  }
}
