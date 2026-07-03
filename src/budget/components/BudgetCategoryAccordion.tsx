'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { BudgetConceptCard } from '@/budget/components/BudgetConceptCard';
import type { CategoryWithBudget } from '@/budget/types';
import type { SetConceptBudgetInput } from '@/budget/actions/set-concept-budget';

interface BudgetCategoryAccordionProps {
  categories: CategoryWithBudget[];
  fiscalYearId: string;
  onSave: (input: SetConceptBudgetInput) => void;
}

export function BudgetCategoryAccordion({
  categories,
  fiscalYearId,
  onSave,
}: BudgetCategoryAccordionProps) {
  return (
    <div className="block md:hidden">
      <Accordion type="multiple">
        {categories.map((category) => {
          const activeConcepts = category.concepts.filter(
            (c) => c.conceptStatus === 'ACTIVO'
          );

          return (
            <AccordionItem key={category.id} value={category.id}>
              <AccordionTrigger>{category.name}</AccordionTrigger>
              <AccordionContent>
                {activeConcepts.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">
                    Sin conceptos activos
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {activeConcepts.map((concept) => (
                      <BudgetConceptCard
                        key={concept.conceptId}
                        concept={concept}
                        fiscalYearId={fiscalYearId}
                        onSave={onSave}
                      />
                    ))}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
