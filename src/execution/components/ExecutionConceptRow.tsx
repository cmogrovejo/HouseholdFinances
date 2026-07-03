'use client';

import { useState } from 'react';
import { TableRow, TableCell } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { ConceptActual } from '@/execution/types';
import type { SaveActualInput } from '@/execution/actions/save-actual';

const TYPE_LABELS: Record<string, string> = {
  B: 'B',
  L: 'L',
  A: 'A',
};

interface ExecutionConceptRowProps {
  concept: ConceptActual;
  fiscalMonthId: string;
  fiscalYearId: string;
  tabIndex: number;
  onSave: (input: SaveActualInput) => void;
}

export function ExecutionConceptRow({
  concept,
  fiscalMonthId,
  fiscalYearId,
  tabIndex,
  onSave,
}: ExecutionConceptRowProps) {
  // Pre-populate with actual if it exists, otherwise use budgeted amount
  const defaultValue = concept.actualAmount ?? concept.budgetedAmount ?? '';
  const [value, setValue] = useState(defaultValue);

  function handleBlur() {
    const parsed = parseFloat(value);
    if (isNaN(parsed) || parsed < 0) return;
    onSave({
      fiscalMonthId,
      conceptId: concept.conceptId,
      fiscalYearId,
      actualAmount: parsed,
    });
  }

  const deviation =
    concept.budgetedAmount && concept.actualAmount
      ? (parseFloat(concept.actualAmount) - parseFloat(concept.budgetedAmount)).toFixed(2)
      : null;

  const deviationNum = deviation ? parseFloat(deviation) : null;

  return (
    <TableRow>
      <TableCell className="font-medium">{concept.conceptName}</TableCell>
      <TableCell>
        <Badge variant="outline" className="text-xs">
          {TYPE_LABELS[concept.conceptType]}
        </Badge>
      </TableCell>
      <TableCell className="tabular-nums text-muted-foreground">
        {concept.budgetedAmount ? `$${parseFloat(concept.budgetedAmount).toFixed(2)}` : '—'}
      </TableCell>
      <TableCell>
        <Input
          className="w-32 tabular-nums"
          inputMode="decimal"
          placeholder="0.00"
          value={value}
          tabIndex={tabIndex}
          onChange={(e) => setValue(e.target.value)}
          onBlur={handleBlur}
        />
      </TableCell>
      <TableCell
        className={
          deviationNum === null
            ? 'tabular-nums text-muted-foreground'
            : deviationNum > 0
            ? 'tabular-nums text-red-600'
            : deviationNum < 0
            ? 'tabular-nums text-green-600'
            : 'tabular-nums text-muted-foreground'
        }
      >
        {deviationNum !== null ? (deviationNum > 0 ? `+$${deviation}` : `$${deviation}`) : '—'}
      </TableCell>
    </TableRow>
  );
}
