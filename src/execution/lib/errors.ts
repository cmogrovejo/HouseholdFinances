export type ExecutionErrorCode =
  | 'UNAUTHORIZED'
  | 'MONTH_LOCKED'
  | 'MONTH_NOT_FOUND'
  | 'CONCEPT_NOT_FOUND';

export class ExecutionError extends Error {
  constructor(
    public readonly code: ExecutionErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ExecutionError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
