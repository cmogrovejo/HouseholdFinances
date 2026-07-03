'use server';

import { eq, asc, and } from 'drizzle-orm';
import { db } from '@/db/index';
import { categories, concepts, fiscalMonths } from '@/catalog/db/schema';
import { conceptBudgets } from '@/budget/db/schema';
import { monthlyActuals } from '@/execution/db/schema';
import {
  computeVirtualReserveFund,
  computeSavingsProjection,
} from '@/analytics/lib/projections';
import type {
  AnalyticsSummary,
  MonthDeviation,
  ConceptDeviation,
} from '@/analytics/types';
import type { MonthBudgetRow, MonthActualRow, SavingsRow } from '@/analytics/lib/projections';

export async function getAnalytics(
  fiscalYearId: string
): Promise<AnalyticsSummary> {
  const currentMonth = new Date().getMonth() + 1;

  // Fetch all categories + concepts for this year
  const categoryRows = await db
    .select()
    .from(categories)
    .where(eq(categories.fiscalYearId, fiscalYearId))
    .orderBy(asc(categories.displayOrder), asc(categories.name));

  // Fetch all fiscal months for this year (to know their status)
  const monthRows = await db
    .select({ month: fiscalMonths.month, status: fiscalMonths.status })
    .from(fiscalMonths)
    .where(eq(fiscalMonths.fiscalYearId, fiscalYearId))
    .orderBy(asc(fiscalMonths.month));

  const monthStatusMap = new Map(monthRows.map((r) => [r.month, r.status]));

  // Fetch all budget entries for this year
  const budgetRows = await db
    .select({
      conceptId: conceptBudgets.conceptId,
      monthlyAmount: conceptBudgets.monthlyAmount,
    })
    .from(conceptBudgets)
    .where(eq(conceptBudgets.fiscalYearId, fiscalYearId));

  const budgetMap = new Map(budgetRows.map((r) => [r.conceptId, r.monthlyAmount]));

  // Fetch all concepts with their category
  const conceptRows = await db
    .select({
      id: concepts.id,
      name: concepts.name,
      type: concepts.type,
      frequency: concepts.frequency,
      categoryId: concepts.categoryId,
    })
    .from(concepts)
    .where(
      and(
        eq(concepts.fiscalYearId, fiscalYearId),
        eq(concepts.status, 'ACTIVO')
      )
    )
    .orderBy(asc(concepts.name));

  // Fetch all actuals joined with fiscal_months
  const actualRows = await db
    .select({
      conceptId: monthlyActuals.conceptId,
      actualAmount: monthlyActuals.actualAmount,
      month: fiscalMonths.month,
      monthStatus: fiscalMonths.status,
      fiscalMonthId: fiscalMonths.id,
    })
    .from(monthlyActuals)
    .innerJoin(fiscalMonths, eq(monthlyActuals.fiscalMonthId, fiscalMonths.id))
    .where(eq(fiscalMonths.fiscalYearId, fiscalYearId));

  // Build actual map: conceptId + month → actualAmount
  const actualMap = new Map<string, string>();
  for (const row of actualRows) {
    actualMap.set(`${row.conceptId}:${row.month}`, row.actualAmount);
  }

  // Build per-month deviation data
  const months: MonthDeviation[] = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const status = monthStatusMap.get(m) ?? null;

    const conceptDeviations: ConceptDeviation[] = conceptRows.map((concept) => {
      const budgeted = budgetMap.get(concept.id) ?? null;
      const actual = actualMap.get(`${concept.id}:${m}`) ?? null;

      const deviation =
        budgeted && actual
          ? (parseFloat(actual) - parseFloat(budgeted)).toFixed(2)
          : null;

      return {
        conceptId: concept.id,
        conceptName: concept.name,
        conceptType: concept.type,
        conceptFrequency: concept.frequency,
        categoryId: concept.categoryId,
        budgetedAmount: budgeted,
        actualAmount: actual,
        deviation,
      };
    });

    const totalBudgeted = conceptDeviations
      .reduce((s, c) => s + (c.budgetedAmount ? parseFloat(c.budgetedAmount) : 0), 0)
      .toFixed(2);

    const totalAmount = conceptDeviations
      .reduce(
        (s, c) =>
          s +
          (status === 'LOCKED'
            ? c.actualAmount
              ? parseFloat(c.actualAmount)
              : 0
            : c.budgetedAmount
            ? parseFloat(c.budgetedAmount)
            : 0),
        0
      )
      .toFixed(2);

    const totalDeviation = (parseFloat(totalAmount) - parseFloat(totalBudgeted)).toFixed(2);

    return {
      month: m,
      status,
      concepts: conceptDeviations,
      totalAmount,
      totalBudgeted,
      totalDeviation,
    };
  });

  // Build VRF input rows
  const vrfBudgetRows: MonthBudgetRow[] = [];
  const vrfActualRows: MonthActualRow[] = [];

  for (const concept of conceptRows) {
    if (concept.frequency !== 'ANUAL') continue;
    const monthly = budgetMap.get(concept.id);
    if (!monthly) continue;

    for (let m = 1; m <= 12; m++) {
      vrfBudgetRows.push({ month: m, frequency: 'ANUAL', monthlyAmount: parseFloat(monthly) });
      const actual = actualMap.get(`${concept.id}:${m}`);
      const status = monthStatusMap.get(m);
      if (actual && status) {
        vrfActualRows.push({
          month: m,
          frequency: 'ANUAL',
          actualAmount: parseFloat(actual),
          status,
        });
      }
    }
  }

  const vrf = computeVirtualReserveFund(vrfBudgetRows, vrfActualRows, currentMonth);

  // Build savings projection input rows
  const savingsRows: SavingsRow[] = [];
  for (const concept of conceptRows) {
    const monthly = budgetMap.get(concept.id);
    for (let m = 1; m <= 12; m++) {
      const status = monthStatusMap.get(m) ?? null;
      const actual = actualMap.get(`${concept.id}:${m}`);
      savingsRows.push({
        month: m,
        type: concept.type,
        monthlyAmount: monthly ? parseFloat(monthly) : 0,
        actualAmount: actual ? parseFloat(actual) : null,
        status,
      });
    }
  }

  const savings = computeSavingsProjection(savingsRows);

  return {
    currentMonth,
    months,
    virtualReserveFund: {
      provisioned: vrf.provisioned.toFixed(2),
      paid: vrf.paid.toFixed(2),
      balance: vrf.balance.toFixed(2),
    },
    savingsProjection: {
      realizedSavings: savings.realizedSavings.toFixed(2),
      projectedSavings: savings.projectedSavings.toFixed(2),
      total: savings.total.toFixed(2),
    },
  };
}
