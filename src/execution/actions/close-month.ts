'use server';

import { eq } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalMonths } from '@/catalog/db/schema';
import { assertAuthenticated, assertMonthIsEditable } from '@/execution/lib/guards';
import { ExecutionError } from '@/execution/lib/errors';

export async function closeMonth(fiscalMonthId: string): Promise<void> {
  await assertAuthenticated();
  await assertMonthIsEditable(db, fiscalMonthId);

  const result = await db
    .update(fiscalMonths)
    .set({ status: 'LOCKED' })
    .where(eq(fiscalMonths.id, fiscalMonthId))
    .returning({ id: fiscalMonths.id });

  if (result.length === 0) {
    throw new ExecutionError('MONTH_NOT_FOUND', 'El mes especificado no existe.');
  }
}
