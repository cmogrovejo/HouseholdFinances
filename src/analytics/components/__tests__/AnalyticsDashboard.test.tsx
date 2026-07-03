import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnalyticsDashboard } from '@/analytics/components/AnalyticsDashboard';
import type { AnalyticsSummary } from '@/analytics/types';

vi.mock('@/db/index', () => ({ db: {} }));

const MOCK_SUMMARY: AnalyticsSummary = {
  currentMonth: 6,
  months: [
    {
      month: 1,
      status: 'LOCKED',
      concepts: [
        {
          conceptId: 'c-001',
          conceptName: 'Netflix',
          conceptType: 'L',
          conceptFrequency: 'MENSUAL',
          categoryId: 'cat-001',
          budgetedAmount: '10.00',
          actualAmount: '12.00',
          deviation: '2.00',
        },
      ],
      totalAmount: '12.00',
      totalBudgeted: '10.00',
      totalDeviation: '2.00',
    },
    ...Array.from({ length: 11 }, (_, i) => ({
      month: i + 2,
      status: null as null,
      concepts: [],
      totalAmount: '0.00',
      totalBudgeted: '0.00',
      totalDeviation: '0.00',
    })),
  ],
  virtualReserveFund: {
    provisioned: '500.00',
    paid: '200.00',
    balance: '300.00',
  },
  savingsProjection: {
    realizedSavings: '150.00',
    projectedSavings: '1050.00',
    total: '1200.00',
  },
};

describe('AnalyticsDashboard', () => {
  it('renders the savings projection widget', () => {
    render(<AnalyticsDashboard summary={MOCK_SUMMARY} />);
    expect(screen.getByText('Proyección de Ahorro Anual')).toBeInTheDocument();
    expect(screen.getByText('$1200.00')).toBeInTheDocument();
  });

  it('renders the reserve fund widget', () => {
    render(<AnalyticsDashboard summary={MOCK_SUMMARY} />);
    expect(screen.getByText('Fondo de Reserva Virtual')).toBeInTheDocument();
    expect(screen.getByText('$300.00')).toBeInTheDocument();
  });

  it('renders the deviation section heading', () => {
    render(<AnalyticsDashboard summary={MOCK_SUMMARY} />);
    expect(screen.getByText('Desvío mensual')).toBeInTheDocument();
  });

  it('shows month filter tabs for months with data', () => {
    render(<AnalyticsDashboard summary={MOCK_SUMMARY} />);
    expect(screen.getByRole('button', { name: /ene/i })).toBeInTheDocument();
  });

  it('shows type filter buttons', () => {
    render(<AnalyticsDashboard summary={MOCK_SUMMARY} />);
    expect(screen.getByRole('button', { name: /todos/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /básicos/i })).toBeInTheDocument();
  });
});
