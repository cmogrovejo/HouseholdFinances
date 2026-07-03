import React from 'react';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { CategoryWithActuals } from '@/execution/types';

const TYPE_LABELS: Record<string, string> = {
  B: 'B',
  L: 'L',
  A: 'A',
};

interface LockedMonthViewProps {
  categories: CategoryWithActuals[];
}

export function LockedMonthView({ categories }: LockedMonthViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground border rounded-md p-3 bg-amber-50">
        <span>🔒</span>
        <span>Este mes está cerrado. Los datos son de solo lectura.</span>
      </div>

      {/* Desktop read-only table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Concepto</TableHead>
              <TableHead className="w-[60px]">Tipo</TableHead>
              <TableHead className="w-[120px]">Presupuestado</TableHead>
              <TableHead className="w-[120px]">Real</TableHead>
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
                {category.concepts.map((concept) => {
                  const deviation =
                    concept.budgetedAmount && concept.actualAmount
                      ? (
                          parseFloat(concept.actualAmount) -
                          parseFloat(concept.budgetedAmount)
                        ).toFixed(2)
                      : null;
                  const devNum = deviation ? parseFloat(deviation) : null;

                  return (
                    <TableRow key={concept.conceptId}>
                      <TableCell className="font-medium">{concept.conceptName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {TYPE_LABELS[concept.conceptType]}
                        </Badge>
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {concept.budgetedAmount
                          ? `$${parseFloat(concept.budgetedAmount).toFixed(2)}`
                          : '—'}
                      </TableCell>
                      <TableCell className="tabular-nums font-medium">
                        {concept.actualAmount
                          ? `$${parseFloat(concept.actualAmount).toFixed(2)}`
                          : '—'}
                      </TableCell>
                      <TableCell
                        className={
                          devNum === null
                            ? 'tabular-nums text-muted-foreground'
                            : devNum > 0
                            ? 'tabular-nums text-red-600'
                            : devNum < 0
                            ? 'tabular-nums text-green-600'
                            : 'tabular-nums text-muted-foreground'
                        }
                      >
                        {devNum !== null
                          ? devNum > 0
                            ? `+$${deviation}`
                            : `$${deviation}`
                          : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile read-only list */}
      <div className="block md:hidden space-y-3">
        {categories.map((category) => (
          <div key={category.id}>
            <h3 className="font-semibold text-sm text-muted-foreground mb-2">
              {category.name}
            </h3>
            {category.concepts.map((concept) => (
              <div
                key={concept.conceptId}
                className="flex justify-between items-center border rounded-md p-3 text-sm mb-1"
              >
                <span className="font-medium">{concept.conceptName}</span>
                <span className="tabular-nums">
                  {concept.actualAmount
                    ? `$${parseFloat(concept.actualAmount).toFixed(2)}`
                    : '—'}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
