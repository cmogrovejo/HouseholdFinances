import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExecutionError } from '@/execution/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));

import { db } from '@/db/index';
import { assertMonthIsEditable } from '@/execution/lib/guards';

const MONTH_ID = 'month-001';

function setupMonth(status: 'DRAFT' | 'LOCKED' | null) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(status ? [{ status }] : []),
  };
  (db as unknown as Record<string, unknown>).select = vi.fn(() => chain);
}

describe('assertMonthIsEditable', () => {
  beforeEach(() => vi.clearAllMocks());

  it('resolves without error for DRAFT months', async () => {
    setupMonth('DRAFT');
    await expect(assertMonthIsEditable(db as never, MONTH_ID)).resolves.toBeUndefined();
  });

  it('throws MONTH_LOCKED for LOCKED months', async () => {
    setupMonth('LOCKED');
    await expect(assertMonthIsEditable(db as never, MONTH_ID)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'MONTH_LOCKED'
    );
  });

  it('throws MONTH_NOT_FOUND when month does not exist', async () => {
    setupMonth(null);
    await expect(assertMonthIsEditable(db as never, MONTH_ID)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'MONTH_NOT_FOUND'
    );
  });
});
