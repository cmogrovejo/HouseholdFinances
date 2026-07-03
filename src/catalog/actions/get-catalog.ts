'use server';

// TODO: add Supabase auth guard

import { eq, and, asc } from 'drizzle-orm';
import { db } from '@/db/index';
import { categories, concepts } from '@/catalog/db/schema';
import type { CategoryWithConcepts, Concept } from '@/catalog/types';

/**
 * Returns all categories for the given fiscal year, each populated with their
 * concepts. Categories with no matching concepts are still returned (empty array).
 *
 * @param fiscalYearId - UUID of the fiscal year to query.
 * @param includeInactive - When false, only ACTIVO concepts are returned.
 */
export async function getCatalog(
  fiscalYearId: string,
  includeInactive: boolean
): Promise<CategoryWithConcepts[]> {
  // Fetch categories ordered by display_order
  const categoryRows = await db
    .select()
    .from(categories)
    .where(eq(categories.fiscalYearId, fiscalYearId))
    .orderBy(asc(categories.displayOrder), asc(categories.name));

  if (categoryRows.length === 0) {
    return [];
  }

  // Fetch concepts — apply status filter when includeInactive is false
  const conceptConditions = includeInactive
    ? eq(concepts.fiscalYearId, fiscalYearId)
    : and(
        eq(concepts.fiscalYearId, fiscalYearId),
        eq(concepts.status, 'ACTIVO')
      );

  const conceptRows = await db
    .select()
    .from(concepts)
    .where(conceptConditions)
    .orderBy(asc(concepts.name));

  // Group concepts by category
  const conceptsByCategory = new Map<string, Concept[]>();

  for (const row of conceptRows) {
    const list = conceptsByCategory.get(row.categoryId) ?? [];
    list.push({
      id: row.id,
      categoryId: row.categoryId,
      fiscalYearId: row.fiscalYearId,
      name: row.name,
      type: row.type,
      frequency: row.frequency,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
    conceptsByCategory.set(row.categoryId, list);
  }

  return categoryRows.map((cat) => ({
    id: cat.id,
    fiscalYearId: cat.fiscalYearId,
    name: cat.name,
    displayOrder: cat.displayOrder,
    createdAt: cat.createdAt,
    concepts: conceptsByCategory.get(cat.id) ?? [],
  }));
}
