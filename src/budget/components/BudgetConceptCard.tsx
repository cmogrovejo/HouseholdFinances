'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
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

interface BudgetConceptCardProps {
  concept: ConceptBudget;
  fiscalYearId: string;
  onSave: (input: SetConceptBudgetInput) => void;
}

export function BudgetConceptCard({
  concept,
  fiscalYearId,
  onSave,
}: BudgetConceptCardProps) {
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
    <Card className={cn(isInactive && 'opacity-50')}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm">{concept.conceptName}</span>
          <Badge variant="secondary">{TYPE_LABELS[concept.conceptType]}</Badge>
        </div>

        {isAnual ? (
          <div className="space-y-2">
            <div>
              <Label className="text-xs text-muted-foreground">Total anual</Label>
              <Input
                inputMode="decimal"
                placeholder="0.00"
                value={annualTotal}
                onChange={(e) => setAnnualTotal(e.target.value)}
                onBlur={() => handleAnualSave(annualTotal, paymentMonth)}
                className="tabular-nums mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Mes de pago</Label>
              <Select
                value={paymentMonth}
                onValueChange={(val) => {
                  setPaymentMonth(val);
                  handleAnualSave(annualTotal, val);
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccionar mes" />
                </SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((name, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {computedMonthly && !isNaN(parseFloat(computedMonthly)) && (
              <p className="text-sm text-muted-foreground">
                Amortizado: <span className="font-medium">${computedMonthly}/mes</span>
              </p>
            )}
          </div>
        ) : (
          <div>
            <Label className="text-xs text-muted-foreground">Monto mensual</Label>
            <Input
              inputMode="decimal"
              placeholder="0.00"
              value={monthlyAmount}
              onChange={(e) => setMonthlyAmount(e.target.value)}
              onBlur={handleMensualBlur}
              className="tabular-nums mt-1"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
