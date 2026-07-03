'use server';

import { eq, asc } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalMonths } from '@/catalog/db/schema';
import type { MonthSummary } from '@/execution/types';

export async function getMonthSummaries(
  fiscalYearId: string
): Promise<MonthSummary[]> {
  const rows = await db
    .select({ month: fiscalMonths.month, status: fiscalMonths.status })
    .from(fiscalMonths)
    .where(eq(fiscalMonths.fiscalYearId, fiscalYearId))
    .orderBy(asc(fiscalMonths.month));

  return rows.map((r) => ({ month: r.month, status: r.status }));
}
