'use client';

import { useCallback, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ExecutionMatrix } from '@/execution/components/ExecutionMatrix';
import { ExecutionMobileList } from '@/execution/components/ExecutionMobileList';
import { LockedMonthView } from '@/execution/components/LockedMonthView';
import { CloseMonthButton } from '@/execution/components/CloseMonthButton';
import { MonthSelector } from '@/execution/components/MonthSelector';
import { saveActual } from '@/execution/actions/save-actual';
import { ExecutionError } from '@/execution/lib/errors';
import type { MonthExecution, MonthSummary } from '@/execution/types';
import type { SaveActualInput } from '@/execution/actions/save-actual';

interface ExecutionViewProps {
  execution: MonthExecution;
  year: number;
  summaries: MonthSummary[];
}

export function ExecutionView({
  execution,
  year,
  summaries,
}: ExecutionViewProps) {
  const router = useRouter();
  const isLocked = execution.status === 'LOCKED';

  const refreshData = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  async function handleSave(input: SaveActualInput) {
    try {
      await saveActual(input);
      refreshData();
    } catch (err) {
      if (err instanceof ExecutionError) {
        toast.error(err.message);
      } else {
        toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
      }
    }
  }

  const sharedProps = {
    categories: execution.categories,
    fiscalMonthId: execution.fiscalMonthId,
    fiscalYearId: execution.fiscalYearId,
    onSave: handleSave,
  };

  return (
    <div className="space-y-4">
      <MonthSelector
        year={year}
        currentMonth={execution.month}
        summaries={summaries}
      />

      {isLocked ? (
        <LockedMonthView categories={execution.categories} />
      ) : (
        <>
          <div className="flex justify-end">
            <CloseMonthButton
              fiscalMonthId={execution.fiscalMonthId}
              month={execution.month}
              year={year}
            />
          </div>
          <ExecutionMobileList {...sharedProps} />
          <ExecutionMatrix {...sharedProps} />
        </>
      )}
    </div>
  );
}
