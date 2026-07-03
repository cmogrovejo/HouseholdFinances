import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BudgetView } from '@/budget/components/BudgetView';
import {
  FISCAL_YEAR_ID,
  makeCategoryWithBudget,
  makeConceptBudget,
  makeAnualConceptBudget,
} from './fixtures';

vi.mock('@/db/index', () => ({ db: {} }));

const mockSetConceptBudget = vi.fn();
vi.mock('@/budget/actions/set-concept-budget', () => ({
  setConceptBudget: (...args: unknown[]) => mockSetConceptBudget(...args),
}));

const mockRouterRefresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: mockRouterRefresh }),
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

function renderView(overrides?: Parameters<typeof makeCategoryWithBudget>[0]) {
  const categories = [makeCategoryWithBudget(overrides)];
  return render(
    <BudgetView initialData={categories} fiscalYearId={FISCAL_YEAR_ID} />
  );
}

describe('BudgetView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSetConceptBudget.mockResolvedValue({});
  });

  it('renders concept names from initial data', () => {
    renderView();
    expect(screen.getAllByText('Netflix').length).toBeGreaterThan(0);
  });

  it('renders category name', () => {
    renderView();
    expect(screen.getAllByText('Gastos Fijos').length).toBeGreaterThan(0);
  });

  it('calls setConceptBudget on blur of monthly amount input', async () => {
    renderView({ concepts: [makeConceptBudget({ monthlyAmount: null })] });

    const inputs = screen.getAllByPlaceholderText(/monto mensual/i);
    fireEvent.change(inputs[0], { target: { value: '50' } });
    fireEvent.blur(inputs[0]);

    await waitFor(() => {
      expect(mockSetConceptBudget).toHaveBeenCalledWith(
        expect.objectContaining({ frequency: 'MENSUAL', monthlyAmount: 50 })
      );
    });
  });

  it('shows success toast after saving', async () => {
    renderView({ concepts: [makeConceptBudget({ monthlyAmount: null })] });

    const inputs = screen.getAllByPlaceholderText(/monto mensual/i);
    fireEvent.change(inputs[0], { target: { value: '50' } });
    fireEvent.blur(inputs[0]);

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Presupuesto guardado.');
    });
  });

  it('shows error toast when action throws', async () => {
    mockSetConceptBudget.mockRejectedValueOnce(new Error('unexpected'));
    renderView({ concepts: [makeConceptBudget({ monthlyAmount: null })] });

    const inputs = screen.getAllByPlaceholderText(/monto mensual/i);
    fireEvent.change(inputs[0], { target: { value: '50' } });
    fireEvent.blur(inputs[0]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalled();
    });
  });

  it('renders ANUAL concept with annual total and payment month inputs', () => {
    renderView({ concepts: [makeAnualConceptBudget()] });
    expect(screen.getAllByPlaceholderText(/total anual/i).length).toBeGreaterThan(0);
  });
});
