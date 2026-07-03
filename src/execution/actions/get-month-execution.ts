'use server';

import { eq, asc, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { categories, concepts, fiscalMonths } from '@/catalog/db/schema';
import { conceptBudgets } from '@/budget/db/schema';
import { monthlyActuals } from '@/execution/db/schema';
import type { MonthExecution, CategoryWithActuals, ConceptActual } from '@/execution/types';

/**
 * Returns the execution state for a given fiscal year + month.
 * Creates a DRAFT fiscal_months row on-demand if one doesn't exist.
 * Each concept pre-populates with the budgeted monthly amount; actual
 * overrides the default when a monthly_actual record exists.
 */
export async function getMonthExecution(
  fiscalYearId: string,
  month: number
): Promise<MonthExecution> {
  // Upsert the fiscal_months row to ensure it exists as DRAFT
  const [fiscalMonth] = await db
    .insert(fiscalMonths)
    .values({ fiscalYearId, month, status: 'DRAFT' })
    .onConflictDoUpdate({
      target: [fiscalMonths.fiscalYearId, fiscalMonths.month],
      set: { fiscalYearId },
    })
    .returning();

  const categoryRows = await db
    .select()
    .from(categories)
    .where(eq(categories.fiscalYearId, fiscalYearId))
    .orderBy(asc(categories.displayOrder), asc(categories.name));

  if (categoryRows.length === 0) {
    return {
      fiscalMonthId: fiscalMonth.id,
      fiscalYearId,
      month,
      status: fiscalMonth.status,
      categories: [],
    };
  }

  const rows = await db
    .select({
      conceptId: concepts.id,
      conceptName: concepts.name,
      conceptType: concepts.type,
      conceptFrequency: concepts.frequency,
      categoryId: concepts.categoryId,
      budgetedAmount: conceptBudgets.monthlyAmount,
      actualAmount: monthlyActuals.actualAmount,
    })
    .from(concepts)
    .leftJoin(
      conceptBudgets,
      and(
        eq(concepts.id, conceptBudgets.conceptId),
        eq(conceptBudgets.fiscalYearId, fiscalYearId)
      )
    )
    .leftJoin(
      monthlyActuals,
      and(
        eq(concepts.id, monthlyActuals.conceptId),
        eq(monthlyActuals.fiscalMonthId, fiscalMonth.id)
      )
    )
    .where(
      and(
        eq(concepts.fiscalYearId, fiscalYearId),
        eq(concepts.status, 'ACTIVO')
      )
    )
    .orderBy(asc(concepts.name));

  const conceptsByCategory = new Map<string, ConceptActual[]>();

  for (const row of rows) {
    const entry: ConceptActual = {
      conceptId: row.conceptId,
      conceptName: row.conceptName,
      conceptType: row.conceptType,
      conceptFrequency: row.conceptFrequency,
      categoryId: row.categoryId,
      budgetedAmount: row.budgetedAmount ?? null,
      actualAmount: row.actualAmount ?? null,
    };
    const list = conceptsByCategory.get(row.categoryId) ?? [];
    list.push(entry);
    conceptsByCategory.set(row.categoryId, list);
  }

  const categoriesWithActuals: CategoryWithActuals[] = categoryRows.map((cat) => ({
    id: cat.id,
    name: cat.name,
    displayOrder: cat.displayOrder,
    concepts: conceptsByCategory.get(cat.id) ?? [],
  }));

  return {
    fiscalMonthId: fiscalMonth.id,
    fiscalYearId,
    month,
    status: fiscalMonth.status,
    categories: categoriesWithActuals,
  };
}
