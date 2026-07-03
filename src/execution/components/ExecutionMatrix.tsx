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
import { ExecutionConceptRow } from '@/execution/components/ExecutionConceptRow';
import type { CategoryWithActuals } from '@/execution/types';
import type { SaveActualInput } from '@/execution/actions/save-actual';

interface ExecutionMatrixProps {
  categories: CategoryWithActuals[];
  fiscalMonthId: string;
  fiscalYearId: string;
  onSave: (input: SaveActualInput) => void;
}

export function ExecutionMatrix({
  categories,
  fiscalMonthId,
  fiscalYearId,
  onSave,
}: ExecutionMatrixProps) {
  let tabIndex = 1;

  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Concepto</TableHead>
            <TableHead className="w-[60px]">Tipo</TableHead>
            <TableHead className="w-[120px]">Presupuestado</TableHead>
            <TableHead className="w-[140px]">Real</TableHead>
            <TableHead className="w-[100px]">Desvío</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((category) => (
            <React.Fragment key={category.id}>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableCell
                  colSpan={5}
                  className="font-semibold text-muted-foreground py-2"
                >
                  {category.name}
                </TableCell>
              </TableRow>
              {category.concepts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-sm text-muted-foreground py-2"
                  >
                    Sin conceptos activos
                  </TableCell>
                </TableRow>
              ) : (
                category.concepts.map((concept) => {
                  const idx = tabIndex++;
                  return (
                    <ExecutionConceptRow
                      key={concept.conceptId}
                      concept={concept}
                      fiscalMonthId={fiscalMonthId}
                      fiscalYearId={fiscalYearId}
                      tabIndex={idx}
                      onSave={onSave}
                    />
                  );
                })
              )}
            </React.Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
