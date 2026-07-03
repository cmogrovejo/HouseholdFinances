export type BudgetErrorCode =
  | 'UNAUTHORIZED'
  | 'YEAR_LOCKED'
  | 'CONCEPT_NOT_FOUND'
  | 'INVALID_AMOUNT'
  | 'INVALID_PAYMENT_MONTH';

export class BudgetError extends Error {
  constructor(
    public readonly code: BudgetErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'BudgetError';
  }
}
