'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { MonthSummary } from '@/execution/types';

const MONTH_ABBR = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

interface MonthSelectorProps {
  year: number;
  currentMonth: number;
  summaries: MonthSummary[];
}

export function MonthSelector({
  year,
  currentMonth,
  summaries,
}: MonthSelectorProps) {
  const summaryMap = new Map(summaries.map((s) => [s.month, s]));

  return (
    <div className="flex flex-wrap gap-1 mb-6">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
        const summary = summaryMap.get(m);
        const isActive = m === currentMonth;
        const isLocked = summary?.status === 'LOCKED';

        return (
          <Link
            key={m}
            href={`/execution/${year}/${m}`}
            className={cn(
              'flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
              isActive
                ? 'bg-gray-900 text-white'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
          >
            {MONTH_ABBR[m - 1]}
            {isLocked && (
              <Badge variant="secondary" className="h-4 text-[10px] px-1 py-0">
                🔒
              </Badge>
            )}
          </Link>
        );
      })}
    </div>
  );
}
