import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CloneYearButton } from '@/catalog/components/CloneYearButton';
import { FISCAL_YEAR_ID } from './fixtures';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
const mockCloneFiscalYear = vi.fn();
vi.mock('@/catalog/actions/clone-fiscal-year', () => ({
  cloneFiscalYear: (...args: unknown[]) => mockCloneFiscalYear(...args),
}));

const mockRouterPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}));

const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

function renderButton() {
  return render(
    <CloneYearButton fiscalYearId={FISCAL_YEAR_ID} currentYear={2026} />
  );
}

describe('CloneYearButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCloneFiscalYear.mockResolvedValue({ fiscalYearId: 'new-year-id' });
  });

  it('renders the trigger button', () => {
    renderButton();
    expect(screen.getByRole('button', { name: 'Clonar al año siguiente' })).toBeInTheDocument();
  });

  it('opens the confirmation dialog on click', () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    expect(screen.getByText('¿Clonar catálogo?')).toBeInTheDocument();
    expect(screen.getByText(/Se copiarán todos los conceptos activos/)).toBeInTheDocument();
  });

  it('does not call cloneFiscalYear when Cancel is clicked', async () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => {
      expect(mockCloneFiscalYear).not.toHaveBeenCalled();
    });
  });

  it('calls cloneFiscalYear with correct args on confirm', async () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockCloneFiscalYear).toHaveBeenCalledWith(FISCAL_YEAR_ID, 2027);
    });
  });

  it('redirects to new year page on success', async () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith('/catalog/2027');
    });
  });

  it('shows error toast when cloneFiscalYear throws', async () => {
    const { CatalogError } = await import('@/catalog/lib/errors');
    mockCloneFiscalYear.mockRejectedValueOnce(new CatalogError('YEAR_ALREADY_EXISTS'));

    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Ya existe un año fiscal con ese número.');
    });
  });
});
