import type { ConceptType, ConceptFrequency } from '@/execution/types';

export type { ConceptType, ConceptFrequency };

export interface ConceptDeviation {
  conceptId: string;
  conceptName: string;
  conceptType: ConceptType;
  conceptFrequency: ConceptFrequency;
  categoryId: string;
  budgetedAmount: string | null;
  actualAmount: string | null;
  /** actualAmount - budgetedAmount. Positive = overspent, negative = saved. */
  deviation: string | null;
}

export interface MonthDeviation {
  month: number;
  status: 'DRAFT' | 'LOCKED' | null;
  concepts: ConceptDeviation[];
  /** Sum of actual amounts for LOCKED months, budget for others */
  totalAmount: string;
  totalBudgeted: string;
  totalDeviation: string;
}

export interface VirtualReserveFund {
  /** Total amortized annual budget provisioned so far (months 1 to M-1) */
  provisioned: string;
  /** Total annual expenses actually paid so far (months 1 to M-1, LOCKED only) */
  paid: string;
  /** provisioned - paid = money that should be in reserve */
  balance: string;
}

export interface SavingsProjection {
  /** A-type actuals from LOCKED months */
  realizedSavings: string;
  /** A-type budget from DRAFT/future months */
  projectedSavings: string;
  /** realizedSavings + projectedSavings */
  total: string;
}

export interface AnalyticsSummary {
  currentMonth: number;
  months: MonthDeviation[];
  virtualReserveFund: VirtualReserveFund;
  savingsProjection: SavingsProjection;
}
