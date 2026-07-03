'use client';

import { ReserveFundWidget } from '@/analytics/components/ReserveFundWidget';
import { SavingsProjectionWidget } from '@/analytics/components/SavingsProjectionWidget';
import { DeviationTable } from '@/analytics/components/DeviationTable';
import type { AnalyticsSummary } from '@/analytics/types';

interface AnalyticsDashboardProps {
  summary: AnalyticsSummary;
}

export function AnalyticsDashboard({ summary }: AnalyticsDashboardProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SavingsProjectionWidget projection={summary.savingsProjection} />
        <ReserveFundWidget fund={summary.virtualReserveFund} />
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Desvío mensual</h2>
        <DeviationTable months={summary.months} currentMonth={summary.currentMonth} />
      </div>
    </div>
  );
}
