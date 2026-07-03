'use client';

import React from 'react';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { BudgetConceptRow } from '@/budget/components/BudgetConceptRow';
import type { CategoryWithBudget } from '@/budget/types';
import type { SetConceptBudgetInput } from '@/budget/actions/set-concept-budget';

interface BudgetTableProps {
  categories: CategoryWithBudget[];
  fiscalYearId: string;
  onSave: (input: SetConceptBudgetInput) => void;
}

export function BudgetTable({
  categories,
  fiscalYearId,
  onSave,
}: BudgetTableProps) {
  let tabIndex = 1;

  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Concepto</TableHead>
            <TableHead className="w-[100px]">Tipo</TableHead>
            <TableHead>Presupuesto</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((category) => {
            const activeConcepts = category.concepts.filter(
              (c) => c.conceptStatus === 'ACTIVO'
            );

            return (
              <React.Fragment key={category.id}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell
                    colSpan={3}
                    className="font-semibold text-muted-foreground py-2"
                  >
                    {category.name}
                  </TableCell>
                </TableRow>
                {activeConcepts.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-sm text-muted-foreground py-2"
                    >
                      Sin conceptos activos
                    </TableCell>
                  </TableRow>
                ) : (
                  activeConcepts.map((concept) => {
                    const start = tabIndex;
                    tabIndex += concept.conceptFrequency === 'ANUAL' ? 2 : 1;
                    return (
                      <BudgetConceptRow
                        key={concept.conceptId}
                        concept={concept}
                        fiscalYearId={fiscalYearId}
                        tabIndexStart={start}
                        onSave={onSave}
                      />
                    );
                  })
                )}
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
