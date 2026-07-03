'use server';

import { eq, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { concepts } from '@/catalog/db/schema';
import { conceptBudgets } from '@/budget/db/schema';
import { assertAuthenticated, assertYearIsEditable } from '@/budget/lib/guards';
import { BudgetError } from '@/budget/lib/errors';
import { computeMonthlyAmount } from '@/budget/lib/amortization';
import type { ConceptBudget } from '@/budget/types';

type MensualInput = {
  fiscalYearId: string;
  conceptId: string;
  frequency: 'MENSUAL';
  monthlyAmount: number;
};

type AnualInput = {
  fiscalYearId: string;
  conceptId: string;
  frequency: 'ANUAL';
  annualTotal: number;
  actualPaymentMonth: number;
};

export type SetConceptBudgetInput = MensualInput | AnualInput;

export async function setConceptBudget(
  input: SetConceptBudgetInput
): Promise<ConceptBudget> {
  await assertAuthenticated();
  await assertYearIsEditable(db, input.fiscalYearId);

  // Verify concept belongs to the fiscal year
  const [concept] = await db
    .select({
      id: concepts.id,
      name: concepts.name,
      type: concepts.type,
      frequency: concepts.frequency,
      status: concepts.status,
      categoryId: concepts.categoryId,
    })
    .from(concepts)
    .where(
      and(
        eq(concepts.id, input.conceptId),
        eq(concepts.fiscalYearId, input.fiscalYearId)
      )
    )
    .limit(1);

  if (!concept) {
    throw new BudgetError('CONCEPT_NOT_FOUND', 'No se encontró el concepto especificado.');
  }

  const monthlyAmount =
    input.frequency === 'ANUAL'
      ? computeMonthlyAmount(input.annualTotal).toString()
      : input.monthlyAmount.toString();

  const annualTotal =
    input.frequency === 'ANUAL' ? input.annualTotal.toString() : null;

  const actualPaymentMonth =
    input.frequency === 'ANUAL' ? input.actualPaymentMonth : null;

  const [row] = await db
    .insert(conceptBudgets)
    .values({
      fiscalYearId: input.fiscalYearId,
      conceptId: input.conceptId,
      monthlyAmount,
      annualTotal,
      actualPaymentMonth,
    })
    .onConflictDoUpdate({
      target: [conceptBudgets.fiscalYearId, conceptBudgets.conceptId],
      set: {
        monthlyAmount,
        annualTotal,
        actualPaymentMonth,
        updatedAt: new Date(),
      },
    })
    .returning();

  return {
    id: row.id,
    conceptId: concept.id,
    conceptName: concept.name,
    conceptType: concept.type,
    conceptFrequency: concept.frequency,
    conceptStatus: concept.status,
    monthlyAmount: row.monthlyAmount,
    annualTotal: row.annualTotal,
    actualPaymentMonth: row.actualPaymentMonth,
  };
}
