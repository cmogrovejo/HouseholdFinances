'use client';

import { useState } from 'react';
import { TableRow, TableCell } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { ConceptBudget } from '@/budget/types';
import type { SetConceptBudgetInput } from '@/budget/actions/set-concept-budget';

const TYPE_LABELS: Record<string, string> = {
  B: 'Básico',
  L: 'Lujo',
  A: 'Ahorro/Inv.',
};

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

interface BudgetConceptRowProps {
  concept: ConceptBudget;
  fiscalYearId: string;
  tabIndexStart: number;
  onSave: (input: SetConceptBudgetInput) => void;
}

export function BudgetConceptRow({
  concept,
  fiscalYearId,
  tabIndexStart,
  onSave,
}: BudgetConceptRowProps) {
  const isInactive = concept.conceptStatus === 'INACTIVO';
  const isAnual = concept.conceptFrequency === 'ANUAL';

  const [monthlyAmount, setMonthlyAmount] = useState(
    concept.monthlyAmount ?? ''
  );
  const [annualTotal, setAnnualTotal] = useState(concept.annualTotal ?? '');
  const [paymentMonth, setPaymentMonth] = useState(
    concept.actualPaymentMonth?.toString() ?? ''
  );

  function handleMensualBlur() {
    const value = parseFloat(monthlyAmount);
    if (isNaN(value) || value < 0) return;
    onSave({
      fiscalYearId,
      conceptId: concept.conceptId,
      frequency: 'MENSUAL',
      monthlyAmount: value,
    });
  }

  function handleAnualSave(total: string, month: string) {
    const totalValue = parseFloat(total);
    const monthValue = parseInt(month, 10);
    if (isNaN(totalValue) || totalValue < 0) return;
    if (isNaN(monthValue) || monthValue < 1 || monthValue > 12) return;
    onSave({
      fiscalYearId,
      conceptId: concept.conceptId,
      frequency: 'ANUAL',
      annualTotal: totalValue,
      actualPaymentMonth: monthValue,
    });
  }

  const computedMonthly = isAnual
    ? (parseFloat(annualTotal) / 12).toFixed(2)
    : null;

  return (
    <TableRow className={cn(isInactive && 'opacity-50')}>
      <TableCell className="font-medium">
        {concept.conceptName}
        {isInactive && (
          <span className="ml-2 text-xs text-muted-foreground">(inactivo)</span>
        )}
      </TableCell>
      <TableCell>
        <Badge variant="secondary">{TYPE_LABELS[concept.conceptType]}</Badge>
      </TableCell>
      <TableCell>
        {isAnual ? (
          <div className="flex items-center gap-2">
            <Input
              className="w-28 tabular-nums"
              inputMode="decimal"
              placeholder="Total anual"
              value={annualTotal}
              tabIndex={tabIndexStart}
              onChange={(e) => setAnnualTotal(e.target.value)}
              onBlur={() => handleAnualSave(annualTotal, paymentMonth)}
            />
            <Select
              value={paymentMonth}
              onValueChange={(val) => {
                setPaymentMonth(val);
                handleAnualSave(annualTotal, val);
              }}
            >
              <SelectTrigger className="w-32" tabIndex={tabIndexStart + 1}>
                <SelectValue placeholder="Mes de pago" />
              </SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, i) => (
                  <SelectItem key={i + 1} value={String(i + 1)}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {computedMonthly && !isNaN(parseFloat(computedMonthly)) && (
              <span className="text-sm text-muted-foreground whitespace-nowrap">
                ≈ ${computedMonthly}/mes
              </span>
            )}
          </div>
        ) : (
          <Input
            className="w-32 tabular-nums"
            inputMode="decimal"
            placeholder="Monto mensual"
            value={monthlyAmount}
            tabIndex={tabIndexStart}
            onChange={(e) => setMonthlyAmount(e.target.value)}
            onBlur={handleMensualBlur}
          />
        )}
      </TableCell>
    </TableRow>
  );
}
