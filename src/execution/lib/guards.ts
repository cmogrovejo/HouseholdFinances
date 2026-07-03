import { eq } from 'drizzle-orm';
import { createClient } from '@/lib/supabase/server';
import type { DrizzleDb } from '@/db/index';
import { fiscalMonths } from '@/catalog/db/schema';
import { ExecutionError } from '@/execution/lib/errors';

export async function assertAuthenticated(): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new ExecutionError('UNAUTHORIZED', 'No autorizado.');
  }
}

export async function assertMonthIsEditable(
  db: DrizzleDb,
  fiscalMonthId: string
): Promise<void> {
  const [month] = await db
    .select({ status: fiscalMonths.status })
    .from(fiscalMonths)
    .where(eq(fiscalMonths.id, fiscalMonthId))
    .limit(1);

  if (!month) {
    throw new ExecutionError('MONTH_NOT_FOUND', 'El mes especificado no existe.');
  }
  if (month.status === 'LOCKED') {
    throw new ExecutionError(
      'MONTH_LOCKED',
      'Este mes ya fue cerrado y no puede modificarse.'
    );
  }
}
