'use server';

import { eq, asc } from 'drizzle-orm';
import { db } from '@/db/index';
import { categories, concepts } from '@/catalog/db/schema';
import { conceptBudgets } from '@/budget/db/schema';
import type { CategoryWithBudget, ConceptBudget } from '@/budget/types';

export async function getBudget(
  fiscalYearId: string
): Promise<CategoryWithBudget[]> {
  const categoryRows = await db
    .select()
    .from(categories)
    .where(eq(categories.fiscalYearId, fiscalYearId))
    .orderBy(asc(categories.displayOrder), asc(categories.name));

  if (categoryRows.length === 0) return [];

  const rows = await db
    .select({
      conceptId: concepts.id,
      conceptName: concepts.name,
      conceptType: concepts.type,
      conceptFrequency: concepts.frequency,
      conceptStatus: concepts.status,
      categoryId: concepts.categoryId,
      budgetId: conceptBudgets.id,
      monthlyAmount: conceptBudgets.monthlyAmount,
      annualTotal: conceptBudgets.annualTotal,
      actualPaymentMonth: conceptBudgets.actualPaymentMonth,
    })
    .from(concepts)
    .leftJoin(
      conceptBudgets,
      eq(concepts.id, conceptBudgets.conceptId)
    )
    .where(eq(concepts.fiscalYearId, fiscalYearId))
    .orderBy(asc(concepts.name));

  const conceptsByCategory = new Map<string, ConceptBudget[]>();

  for (const row of rows) {
    const entry: ConceptBudget = {
      id: row.budgetId ?? '',
      conceptId: row.conceptId,
      conceptName: row.conceptName,
      conceptType: row.conceptType,
      conceptFrequency: row.conceptFrequency,
      conceptStatus: row.conceptStatus,
      monthlyAmount: row.monthlyAmount ?? null,
      annualTotal: row.annualTotal ?? null,
      actualPaymentMonth: row.actualPaymentMonth ?? null,
    };
    const list = conceptsByCategory.get(row.categoryId) ?? [];
    list.push(entry);
    conceptsByCategory.set(row.categoryId, list);
  }

  return categoryRows.map((cat) => ({
    id: cat.id,
    name: cat.name,
    displayOrder: cat.displayOrder,
    concepts: conceptsByCategory.get(cat.id) ?? [],
  }));
}
