import { eq, and } from 'drizzle-orm';
import { createClient } from '@/lib/supabase/server';
import type { DrizzleDb } from '@/db/index';
import { fiscalMonths } from '@/catalog/db/schema';
import { BudgetError } from '@/budget/lib/errors';

export async function assertAuthenticated(): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new BudgetError('UNAUTHORIZED', 'No autorizado.');
  }
}

export async function assertYearIsEditable(
  db: DrizzleDb,
  fiscalYearId: string
): Promise<void> {
  const locked = await db
    .select({ id: fiscalMonths.id })
    .from(fiscalMonths)
    .where(
      and(
        eq(fiscalMonths.fiscalYearId, fiscalYearId),
        eq(fiscalMonths.status, 'LOCKED')
      )
    )
    .limit(1);

  if (locked.length > 0) {
    throw new BudgetError(
      'YEAR_LOCKED',
      'Este año tiene meses bloqueados y no puede ser modificado.'
    );
  }
}
