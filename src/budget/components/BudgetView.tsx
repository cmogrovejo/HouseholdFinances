'use client';

import { useCallback, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { BudgetTable } from '@/budget/components/BudgetTable';
import { BudgetCategoryAccordion } from '@/budget/components/BudgetCategoryAccordion';
import { setConceptBudget } from '@/budget/actions/set-concept-budget';
import { BudgetError } from '@/budget/lib/errors';
import type { CategoryWithBudget } from '@/budget/types';
import type { SetConceptBudgetInput } from '@/budget/actions/set-concept-budget';

interface BudgetViewProps {
  initialData: CategoryWithBudget[];
  fiscalYearId: string;
}

export function BudgetView({ initialData, fiscalYearId }: BudgetViewProps) {
  const router = useRouter();

  const refreshData = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  async function handleSave(input: SetConceptBudgetInput) {
    try {
      await setConceptBudget(input);
      toast.success('Presupuesto guardado.');
      refreshData();
    } catch (err) {
      if (err instanceof BudgetError) {
        toast.error(err.message);
      } else {
        toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
      }
    }
  }

  const sharedProps = {
    categories: initialData,
    fiscalYearId,
    onSave: handleSave,
  };

  return (
    <div className="space-y-6">
      <BudgetCategoryAccordion {...sharedProps} />
      <BudgetTable {...sharedProps} />
    </div>
  );
}
