export type MonthStatus = 'DRAFT' | 'LOCKED';
export type ConceptFrequency = 'MENSUAL' | 'ANUAL';
export type ConceptType = 'B' | 'L' | 'A';

export interface ConceptActual {
  conceptId: string;
  conceptName: string;
  conceptType: ConceptType;
  conceptFrequency: ConceptFrequency;
  categoryId: string;
  /** Budget amount for this month (amortized for ANUAL). Null if not budgeted. */
  budgetedAmount: string | null;
  /** Actual recorded amount. Null means the user hasn't entered one yet. */
  actualAmount: string | null;
}

export interface CategoryWithActuals {
  id: string;
  name: string;
  displayOrder: number;
  concepts: ConceptActual[];
}

export interface MonthExecution {
  fiscalMonthId: string;
  fiscalYearId: string;
  month: number;
  status: MonthStatus;
  categories: CategoryWithActuals[];
}

export interface MonthSummary {
  month: number;
  status: MonthStatus | null;
}
