'use client';

import { useState } from 'react';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { MonthDeviation, ConceptType } from '@/analytics/types';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const TYPE_FILTERS: Array<'ALL' | ConceptType> = ['ALL', 'B', 'L', 'A'];
const TYPE_LABELS: Record<string, string> = {
  ALL: 'Todos',
  B: 'Básicos',
  L: 'Lujos',
  A: 'Ahorro/Inv.',
};

interface DeviationTableProps {
  months: MonthDeviation[];
  currentMonth: number;
}

export function DeviationTable({ months, currentMonth }: DeviationTableProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | ConceptType>('ALL');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const monthData = months.find((m) => m.month === selectedMonth);
  const concepts = monthData?.concepts.filter(
    (c) => typeFilter === 'ALL' || c.conceptType === typeFilter
  ) ?? [];

  return (
    <div className="space-y-4">
      {/* Month selector tabs */}
      <div className="flex flex-wrap gap-1">
        {months
          .filter((m) => m.status !== null)
          .map((m) => (
            <Button
              key={m.month}
              variant={m.month === selectedMonth ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedMonth(m.month)}
              className="text-xs"
            >
              {MONTH_NAMES[m.month - 1].slice(0, 3)}
              {m.status === 'LOCKED' && ' 🔒'}
            </Button>
          ))}
      </div>

      {/* Type filter */}
      <div className="flex gap-2">
        {TYPE_FILTERS.map((t) => (
          <Button
            key={t}
            variant={typeFilter === t ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTypeFilter(t)}
          >
            {TYPE_LABELS[t]}
          </Button>
        ))}
      </div>

      {/* Deviation table */}
      {monthData ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Concepto</TableHead>
              <TableHead className="w-[60px]">Tipo</TableHead>
              <TableHead className="w-[120px] tabular-nums">Presupuesto</TableHead>
              <TableHead className="w-[120px] tabular-nums">Real</TableHead>
              <TableHead className="w-[100px] tabular-nums">Desvío</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {concepts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-sm text-muted-foreground text-center py-4">
                  Sin datos para este mes
                </TableCell>
              </TableRow>
            ) : (
              concepts.map((concept) => {
                const devNum = concept.deviation ? parseFloat(concept.deviation) : null;
                return (
                  <TableRow key={concept.conceptId}>
                    <TableCell className="font-medium">{concept.conceptName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{concept.conceptType}</Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {concept.budgetedAmount
                        ? `$${parseFloat(concept.budgetedAmount).toFixed(2)}`
                        : '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {concept.actualAmount
                        ? `$${parseFloat(concept.actualAmount).toFixed(2)}`
                        : '—'}
                    </TableCell>
                    <TableCell
                      className={
                        devNum === null
                          ? 'tabular-nums text-muted-foreground'
                          : devNum > 0
                          ? 'tabular-nums text-red-600 font-medium'
                          : devNum < 0
                          ? 'tabular-nums text-green-600 font-medium'
                          : 'tabular-nums text-muted-foreground'
                      }
                    >
                      {devNum !== null
                        ? devNum > 0
                          ? `+$${concept.deviation}`
                          : `$${concept.deviation}`
                        : '—'}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
            {concepts.length > 0 && (
              <TableRow className="bg-muted/50 font-semibold">
                <TableCell colSpan={2}>Total</TableCell>
                <TableCell className="tabular-nums">
                  ${parseFloat(monthData.totalBudgeted).toFixed(2)}
                </TableCell>
                <TableCell className="tabular-nums">
                  ${parseFloat(monthData.totalAmount).toFixed(2)}
                </TableCell>
                <TableCell
                  className={
                    parseFloat(monthData.totalDeviation) > 0
                      ? 'tabular-nums text-red-600'
                      : parseFloat(monthData.totalDeviation) < 0
                      ? 'tabular-nums text-green-600'
                      : 'tabular-nums text-muted-foreground'
                  }
                >
                  {parseFloat(monthData.totalDeviation) > 0
                    ? `+$${monthData.totalDeviation}`
                    : `$${monthData.totalDeviation}`}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-8">
          Seleccioná un mes para ver el detalle de desvíos.
        </p>
      )}
    </div>
  );
}
