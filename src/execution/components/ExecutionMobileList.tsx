'use client';

import { useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import type { CategoryWithActuals, ConceptActual } from '@/execution/types';
import type { SaveActualInput } from '@/execution/actions/save-actual';

const TYPE_LABELS: Record<string, string> = {
  B: 'Básico',
  L: 'Lujo',
  A: 'Ahorro/Inv.',
};

function ConceptActualCard({
  concept,
  fiscalMonthId,
  fiscalYearId,
  onSave,
}: {
  concept: ConceptActual;
  fiscalMonthId: string;
  fiscalYearId: string;
  onSave: (input: SaveActualInput) => void;
}) {
  const defaultValue = concept.actualAmount ?? concept.budgetedAmount ?? '';
  const [value, setValue] = useState(defaultValue);

  function handleBlur() {
    const parsed = parseFloat(value);
    if (isNaN(parsed) || parsed < 0) return;
    onSave({ fiscalMonthId, conceptId: concept.conceptId, fiscalYearId, actualAmount: parsed });
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm">{concept.conceptName}</span>
          <Badge variant="outline" className="text-xs">{TYPE_LABELS[concept.conceptType]}</Badge>
        </div>
        {concept.budgetedAmount && (
          <p className="text-xs text-muted-foreground">
            Presupuestado: <span className="font-medium">${parseFloat(concept.budgetedAmount).toFixed(2)}</span>
          </p>
        )}
        <div>
          <Label className="text-xs text-muted-foreground">Monto real</Label>
          <Input
            inputMode="decimal"
            placeholder="0.00"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={handleBlur}
            className="tabular-nums mt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
}

interface ExecutionMobileListProps {
  categories: CategoryWithActuals[];
  fiscalMonthId: string;
  fiscalYearId: string;
  onSave: (input: SaveActualInput) => void;
}

export function ExecutionMobileList({
  categories,
  fiscalMonthId,
  fiscalYearId,
  onSave,
}: ExecutionMobileListProps) {
  return (
    <div className="block md:hidden">
      <Accordion type="multiple">
        {categories.map((category) => (
          <AccordionItem key={category.id} value={category.id}>
            <AccordionTrigger>{category.name}</AccordionTrigger>
            <AccordionContent>
              {category.concepts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">
                  Sin conceptos activos
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {category.concepts.map((concept) => (
                    <ConceptActualCard
                      key={concept.conceptId}
                      concept={concept}
                      fiscalMonthId={fiscalMonthId}
                      fiscalYearId={fiscalYearId}
                      onSave={onSave}
                    />
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
