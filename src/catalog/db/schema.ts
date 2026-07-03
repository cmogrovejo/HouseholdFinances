import {
  pgTable,
  pgEnum,
  uuid,
  integer,
  text,
  timestamp,
  unique,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const conceptTypeEnum = pgEnum('concept_type', ['B', 'L', 'A']);
export const conceptFrequencyEnum = pgEnum('concept_frequency', [
  'MENSUAL',
  'ANUAL',
]);
export const conceptStatusEnum = pgEnum('concept_status', [
  'ACTIVO',
  'INACTIVO',
]);
// ADR 004 — month status drives the historical immutability guard
export const monthStatusEnum = pgEnum('month_status', ['DRAFT', 'LOCKED']);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const fiscalYears = pgTable('fiscal_years', {
  id: uuid('id').primaryKey().defaultRandom(),
  year: integer('year').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  fiscalYearId: uuid('fiscal_year_id')
    .notNull()
    .references(() => fiscalYears.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const concepts = pgTable(
  'concepts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    fiscalYearId: uuid('fiscal_year_id')
      .notNull()
      .references(() => fiscalYears.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: conceptTypeEnum('type').notNull(),
    frequency: conceptFrequencyEnum('frequency').notNull(),
    status: conceptStatusEnum('status').notNull().default('ACTIVO'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    // A concept name must be unique within a fiscal year + category
    uniqueConceptPerYearCategory: unique(
      'uq_concept_fiscal_year_category_name'
    ).on(table.fiscalYearId, table.categoryId, table.name),
  })
);

// NOTE: fiscal_months is OWNED by the execution domain.
// The catalog domain only READS this table to enforce the immutability guard.
// Do NOT add extra columns here — any execution-domain columns belong in the
// execution domain's own migration files.
export const fiscalMonths = pgTable(
  'fiscal_months',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fiscalYearId: uuid('fiscal_year_id')
      .notNull()
      .references(() => fiscalYears.id, { onDelete: 'cascade' }),
    month: integer('month').notNull(),
    status: monthStatusEnum('status').notNull().default('DRAFT'),
  },
  (table) => ({
    uniqueMonthPerYear: unique('uq_fiscal_month_per_year').on(
      table.fiscalYearId,
      table.month
    ),
    validMonthRange: check(
      'chk_month_range',
      sql`${table.month} >= 1 AND ${table.month} <= 12`
    ),
  })
);

// ---------------------------------------------------------------------------
// Inferred types (used across the catalog domain)
// ---------------------------------------------------------------------------

export type FiscalYearRow = typeof fiscalYears.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type ConceptRow = typeof concepts.$inferSelect;
export type FiscalMonthRow = typeof fiscalMonths.$inferSelect;
