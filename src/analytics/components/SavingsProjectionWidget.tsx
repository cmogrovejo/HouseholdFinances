import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SavingsProjection } from '@/analytics/types';

interface SavingsProjectionWidgetProps {
  projection: SavingsProjection;
}

export function SavingsProjectionWidget({ projection }: SavingsProjectionWidgetProps) {
  const total = parseFloat(projection.total);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Proyección de Ahorro Anual</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className={`text-3xl font-bold tabular-nums ${total >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          ${total.toFixed(2)}
        </p>
        <div className="text-xs text-muted-foreground space-y-1">
          <div className="flex justify-between">
            <span>Ahorro real (meses cerrados)</span>
            <span className="tabular-nums">${parseFloat(projection.realizedSavings).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Ahorro proyectado (meses restantes)</span>
            <span className="tabular-nums">${parseFloat(projection.projectedSavings).toFixed(2)}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground pt-1">
          Estimación del ahorro total con el que cerrará el año.
        </p>
      </CardContent>
    </Card>
  );
}
