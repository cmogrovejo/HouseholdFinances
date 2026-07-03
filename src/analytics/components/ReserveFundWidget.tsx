import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { VirtualReserveFund } from '@/analytics/types';

interface ReserveFundWidgetProps {
  fund: VirtualReserveFund;
}

export function ReserveFundWidget({ fund }: ReserveFundWidgetProps) {
  const balance = parseFloat(fund.balance);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Fondo de Reserva Virtual</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className={`text-3xl font-bold tabular-nums ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          ${parseFloat(fund.balance).toFixed(2)}
        </p>
        <div className="text-xs text-muted-foreground space-y-1">
          <div className="flex justify-between">
            <span>Provisionado (cuotas amortizadas)</span>
            <span className="tabular-nums">${parseFloat(fund.provisioned).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Pagado efectivamente</span>
            <span className="tabular-nums">${parseFloat(fund.paid).toFixed(2)}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground pt-1">
          Dinero reservado para gastos anuales futuros que aún no se pagaron.
        </p>
      </CardContent>
    </Card>
  );
}
