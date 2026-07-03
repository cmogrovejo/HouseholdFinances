import {
  pgTable,
  uuid,
  integer,
  numeric,
  timestamp,
  unique,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { fiscalYears, concepts } from '@/catalog/db/schema';

export const conceptBudgets = pgTable(
  'concept_budgets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fiscalYearId: uuid('fiscal_year_id')
      .notNull()
      .references(() => fiscalYears.id, { onDelete: 'cascade' }),
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    // For MENSUAL: set by user directly.
    // For ANUAL: computed as annualTotal / 12 and stored here.
    monthlyAmount: numeric('monthly_amount', { precision: 12, scale: 2 }).notNull(),
    // Only populated for ANUAL frequency concepts
    annualTotal: numeric('annual_total', { precision: 12, scale: 2 }),
    actualPaymentMonth: integer('actual_payment_month'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueBudgetPerYearConcept: unique('uq_budget_fiscal_year_concept').on(
      table.fiscalYearId,
      table.conceptId
    ),
    validPaymentMonth: check(
      'chk_budget_payment_month',
      sql`${table.actualPaymentMonth} IS NULL OR (${table.actualPaymentMonth} >= 1 AND ${table.actualPaymentMonth} <= 12)`
    ),
  })
);

export type ConceptBudgetRow = typeof conceptBudgets.$inferSelect;
export type NewConceptBudget = typeof conceptBudgets.$inferInsert;
