'use server';

import { eq, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { concepts } from '@/catalog/db/schema';
import { monthlyActuals } from '@/execution/db/schema';
import { assertAuthenticated, assertMonthIsEditable } from '@/execution/lib/guards';
import { ExecutionError } from '@/execution/lib/errors';

export interface SaveActualInput {
  fiscalMonthId: string;
  conceptId: string;
  fiscalYearId: string;
  actualAmount: number;
}

export async function saveActual(input: SaveActualInput): Promise<void> {
  await assertAuthenticated();
  await assertMonthIsEditable(db, input.fiscalMonthId);

  // Verify concept belongs to the fiscal year
  const [concept] = await db
    .select({ id: concepts.id })
    .from(concepts)
    .where(
      and(
        eq(concepts.id, input.conceptId),
        eq(concepts.fiscalYearId, input.fiscalYearId)
      )
    )
    .limit(1);

  if (!concept) {
    throw new ExecutionError('CONCEPT_NOT_FOUND', 'No se encontró el concepto especificado.');
  }

  await db
    .insert(monthlyActuals)
    .values({
      fiscalMonthId: input.fiscalMonthId,
      conceptId: input.conceptId,
      actualAmount: input.actualAmount.toString(),
    })
    .onConflictDoUpdate({
      target: [monthlyActuals.fiscalMonthId, monthlyActuals.conceptId],
      set: {
        actualAmount: input.actualAmount.toString(),
        updatedAt: new Date(),
      },
    });
}
