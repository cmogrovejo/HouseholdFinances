import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ExecutionView } from '@/execution/components/ExecutionView';
import type { MonthExecution, MonthSummary } from '@/execution/types';

vi.mock('@/db/index', () => ({ db: {} }));

const mockSaveActual = vi.fn();
vi.mock('@/execution/actions/save-actual', () => ({
  saveActual: (...args: unknown[]) => mockSaveActual(...args),
}));

const mockCloseMonth = vi.fn();
vi.mock('@/execution/actions/close-month', () => ({
  closeMonth: (...args: unknown[]) => mockCloseMonth(...args),
}));

const mockRouterRefresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: mockRouterRefresh }),
  usePathname: () => '/execution/2026/6',
}));

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
  Toaster: () => null,
}));

const DRAFT_EXECUTION: MonthExecution = {
  fiscalMonthId: 'month-001',
  fiscalYearId: 'year-001',
  month: 6,
  status: 'DRAFT',
  categories: [
    {
      id: 'cat-001',
      name: 'Gastos Fijos',
      displayOrder: 0,
      concepts: [
        {
          conceptId: 'concept-001',
          conceptName: 'Netflix',
          conceptType: 'L',
          conceptFrequency: 'MENSUAL',
          categoryId: 'cat-001',
          budgetedAmount: '10.00',
          actualAmount: null,
        },
      ],
    },
  ],
};

const LOCKED_EXECUTION: MonthExecution = {
  ...DRAFT_EXECUTION,
  status: 'LOCKED',
};

const SUMMARIES: MonthSummary[] = [
  { month: 6, status: 'DRAFT' },
];

function renderView(execution = DRAFT_EXECUTION) {
  return render(
    <ExecutionView execution={execution} year={2026} summaries={SUMMARIES} />
  );
}

describe('ExecutionView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSaveActual.mockResolvedValue(undefined);
    mockCloseMonth.mockResolvedValue(undefined);
  });

  it('shows concept name from DRAFT execution', () => {
    renderView();
    expect(screen.getAllByText('Netflix').length).toBeGreaterThan(0);
  });

  it('shows the month selector', () => {
    renderView();
    expect(screen.getByText('Jun')).toBeInTheDocument();
  });

  it('shows "Cerrar mes" button for DRAFT month', () => {
    renderView();
    expect(screen.getByRole('button', { name: /cerrar mes/i })).toBeInTheDocument();
  });

  it('does not show "Cerrar mes" button for LOCKED month', () => {
    renderView(LOCKED_EXECUTION);
    expect(screen.queryByRole('button', { name: /cerrar mes/i })).toBeNull();
  });

  it('shows locked notice for LOCKED month', () => {
    renderView(LOCKED_EXECUTION);
    expect(screen.getByText(/mes está cerrado/i)).toBeInTheDocument();
  });

  it('shows pre-populated budgeted amount in input for DRAFT month', () => {
    renderView();
    const inputs = screen.getAllByDisplayValue('10.00');
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('calls saveActual on blur of actual input', async () => {
    renderView();
    const inputs = screen.getAllByDisplayValue('10.00');
    fireEvent.change(inputs[0], { target: { value: '15' } });
    fireEvent.blur(inputs[0]);

    await waitFor(() => {
      expect(mockSaveActual).toHaveBeenCalledWith(
        expect.objectContaining({ actualAmount: 15 })
      );
    });
  });

  it('shows error toast when save fails', async () => {
    mockSaveActual.mockRejectedValueOnce(new Error('fail'));
    renderView();
    const inputs = screen.getAllByDisplayValue('10.00');
    fireEvent.change(inputs[0], { target: { value: '15' } });
    fireEvent.blur(inputs[0]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalled();
    });
  });
});
