import {
  pgTable,
  uuid,
  numeric,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';
import { fiscalMonths, concepts } from '@/catalog/db/schema';

// NOTE: fiscal_months is defined in catalog/db/schema.ts.
// This domain OWNS the monthly_actuals table and the WRITE side of fiscal_months
// (creating DRAFT rows and locking months).

export const monthlyActuals = pgTable(
  'monthly_actuals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fiscalMonthId: uuid('fiscal_month_id')
      .notNull()
      .references(() => fiscalMonths.id, { onDelete: 'cascade' }),
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    actualAmount: numeric('actual_amount', { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueActualPerMonthConcept: unique('uq_actual_fiscal_month_concept').on(
      table.fiscalMonthId,
      table.conceptId
    ),
  })
);

export type MonthlyActualRow = typeof monthlyActuals.$inferSelect;
export type NewMonthlyActual = typeof monthlyActuals.$inferInsert;
