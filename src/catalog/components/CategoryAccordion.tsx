'use client';

import { useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { ConceptCard } from '@/catalog/components/ConceptCard';
import { ConceptFormDialog } from '@/catalog/components/ConceptFormDialog';
import type { CategoryWithConcepts } from '@/catalog/types';

interface CategoryAccordionProps {
  categories: CategoryWithConcepts[];
  showInactive: boolean;
  fiscalYearId: string;
  onDeactivate: (conceptId: string, fiscalYearId: string) => void;
  onRestore: (conceptId: string, fiscalYearId: string) => void;
  onEditSuccess: () => void;
  onConceptCreated: () => void;
}

export function CategoryAccordion({
  categories,
  showInactive,
  fiscalYearId,
  onDeactivate,
  onRestore,
  onEditSuccess,
  onConceptCreated,
}: CategoryAccordionProps) {
  const [createDialogCategoryId, setCreateDialogCategoryId] = useState<string | null>(null);

  return (
    <div className="block md:hidden">
      <Accordion type="multiple">
        {categories.map((category) => {
          const visibleConcepts = showInactive
            ? category.concepts
            : category.concepts.filter((c) => c.status === 'ACTIVO');

          return (
            <AccordionItem key={category.id} value={category.id}>
              <AccordionTrigger>{category.name}</AccordionTrigger>
              <AccordionContent>
                {visibleConcepts.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">
                    Sin conceptos activos
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {visibleConcepts.map((concept) => (
                      <ConceptCard
                        key={concept.id}
                        concept={concept}
                        fiscalYearId={fiscalYearId}
                        onDeactivate={onDeactivate}
                        onRestore={onRestore}
                        onEditSuccess={onEditSuccess}
                      />
                    ))}
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full"
                  onClick={() => setCreateDialogCategoryId(category.id)}
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Agregar concepto
                </Button>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      <ConceptFormDialog
        open={createDialogCategoryId !== null}
        onOpenChange={(open) => {
          if (!open) setCreateDialogCategoryId(null);
        }}
        mode="create"
        categoryId={createDialogCategoryId ?? ''}
        fiscalYearId={fiscalYearId}
        onSuccess={() => {
          setCreateDialogCategoryId(null);
          onConceptCreated();
        }}
      />
    </div>
  );
}
