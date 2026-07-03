import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExecutionError } from '@/execution/lib/errors';

vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/execution/lib/guards');

import { db } from '@/db/index';
import { assertAuthenticated, assertMonthIsEditable } from '@/execution/lib/guards';
import { closeMonth } from '@/execution/actions/close-month';

const MONTH_ID = 'month-001';

function setupDbUpdate(returning: unknown[]) {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(returning),
  };
  (db as unknown as Record<string, unknown>).update = vi.fn(() => chain);
}

describe('closeMonth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assertAuthenticated).mockResolvedValue(undefined);
    vi.mocked(assertMonthIsEditable).mockResolvedValue(undefined);
  });

  it('calls both guards', async () => {
    setupDbUpdate([{ id: MONTH_ID }]);
    await closeMonth(MONTH_ID);
    expect(assertAuthenticated).toHaveBeenCalledOnce();
    expect(assertMonthIsEditable).toHaveBeenCalledWith(db, MONTH_ID);
  });

  it('updates the month status to LOCKED', async () => {
    setupDbUpdate([{ id: MONTH_ID }]);
    await closeMonth(MONTH_ID);
    const updateMock = vi.mocked(db as unknown as { update: ReturnType<typeof vi.fn> }).update;
    expect(updateMock).toHaveBeenCalledOnce();
  });

  it('throws MONTH_LOCKED when guard rejects', async () => {
    vi.mocked(assertMonthIsEditable).mockRejectedValueOnce(
      new ExecutionError('MONTH_LOCKED', 'Mes bloqueado.')
    );
    await expect(closeMonth(MONTH_ID)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'MONTH_LOCKED'
    );
  });

  it('throws MONTH_NOT_FOUND when the update returns nothing', async () => {
    setupDbUpdate([]);
    await expect(closeMonth(MONTH_ID)).rejects.toSatisfy(
      (err: unknown) => err instanceof ExecutionError && err.code === 'MONTH_NOT_FOUND'
    );
  });
});
