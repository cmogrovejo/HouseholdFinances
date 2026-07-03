'use client';

import { useState, useTransition, useOptimistic, useCallback, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { InactiveToggle } from '@/catalog/components/InactiveToggle';
import { CategoryAccordion } from '@/catalog/components/CategoryAccordion';
import { ConceptsTable } from '@/catalog/components/ConceptsTable';
import { CloneYearButton } from '@/catalog/components/CloneYearButton';
import { deactivateConcept } from '@/catalog/actions/deactivate-concept';
import { restoreConcept } from '@/catalog/actions/restore-concept';
import { CatalogError } from '@/catalog/lib/errors';
import type { CategoryWithConcepts } from '@/catalog/types';

type OptimisticAction =
  | { type: 'DEACTIVATE'; conceptId: string }
  | { type: 'RESTORE'; conceptId: string };

function applyOptimisticUpdate(
  categories: CategoryWithConcepts[],
  action: OptimisticAction
): CategoryWithConcepts[] {
  return categories.map((cat) => ({
    ...cat,
    concepts: cat.concepts.map((concept) => {
      if (concept.id !== action.conceptId) return concept;
      return {
        ...concept,
        status: action.type === 'DEACTIVATE' ? 'INACTIVO' : 'ACTIVO',
      } as typeof concept;
    }),
  }));
}

interface CatalogViewProps {
  initialData: CategoryWithConcepts[];
  fiscalYearId: string;
  currentYear: number;
}

export function CatalogView({
  initialData,
  fiscalYearId,
  currentYear,
}: CatalogViewProps) {
  const router = useRouter();
  const [showInactive, setShowInactive] = useState(false);
  const [, startOptimisticTransition] = useTransition();

  const [optimisticCategories, addOptimisticUpdate] = useOptimistic(
    initialData,
    applyOptimisticUpdate
  );

  const refreshData = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  function handleDeactivate(conceptId: string, fyId: string) {
    startOptimisticTransition(async () => {
      addOptimisticUpdate({ type: 'DEACTIVATE', conceptId });
      try {
        await deactivateConcept(conceptId, fyId);
        refreshData();
      } catch (err) {
        if (err instanceof CatalogError) {
          toast.error(err.message);
        } else {
          toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
        }
      }
    });
  }

  function handleRestore(conceptId: string, fyId: string) {
    startOptimisticTransition(async () => {
      addOptimisticUpdate({ type: 'RESTORE', conceptId });
      try {
        await restoreConcept(conceptId, fyId);
        refreshData();
      } catch (err) {
        if (err instanceof CatalogError) {
          toast.error(err.message);
        } else {
          toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
        }
      }
    });
  }

  const sharedProps = {
    categories: optimisticCategories,
    showInactive,
    fiscalYearId,
    onDeactivate: handleDeactivate,
    onRestore: handleRestore,
    onEditSuccess: refreshData,
    onConceptCreated: refreshData,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <InactiveToggle
          checked={showInactive}
          onCheckedChange={setShowInactive}
        />
        <CloneYearButton fiscalYearId={fiscalYearId} currentYear={currentYear} />
      </div>

      <CategoryAccordion {...sharedProps} />
      <ConceptsTable {...sharedProps} />
    </div>
  );
}
