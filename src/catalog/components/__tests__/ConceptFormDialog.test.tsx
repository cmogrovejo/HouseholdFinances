import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConceptFormDialog } from '@/catalog/components/ConceptFormDialog';
import { CatalogError } from '@/catalog/lib/errors';
import { makeActiveConcept, FISCAL_YEAR_ID } from './fixtures';

// ---------------------------------------------------------------------------
// Mock server actions
// ---------------------------------------------------------------------------
const mockCreateConcept = vi.fn();
const mockEditConcept = vi.fn();

vi.mock('@/catalog/actions/create-concept', () => ({
  createConcept: (...args: unknown[]) => mockCreateConcept(...args),
}));
vi.mock('@/catalog/actions/edit-concept', () => ({
  editConcept: (...args: unknown[]) => mockEditConcept(...args),
}));

const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderCreateDialog(onSuccess = vi.fn()) {
  return render(
    <ConceptFormDialog
      open={true}
      onOpenChange={vi.fn()}
      mode="create"
      categoryId="cat-001"
      fiscalYearId={FISCAL_YEAR_ID}
      onSuccess={onSuccess}
    />
  );
}

function renderEditDialog(concept = makeActiveConcept(), onSuccess = vi.fn()) {
  return render(
    <ConceptFormDialog
      open={true}
      onOpenChange={vi.fn()}
      mode="edit"
      concept={concept}
      categoryId="cat-001"
      fiscalYearId={FISCAL_YEAR_ID}
      onSuccess={onSuccess}
    />
  );
}

describe('ConceptFormDialog — create mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateConcept.mockResolvedValue({});
  });

  it('renders the "Nuevo concepto" title', () => {
    renderCreateDialog();
    expect(screen.getByText('Nuevo concepto')).toBeInTheDocument();
  });

  it('renders the submit button labeled "Guardar"', () => {
    renderCreateDialog();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
  });

  it('submits correct payload to createConcept', async () => {
    const user = userEvent.setup();
    renderCreateDialog();

    await user.clear(screen.getByPlaceholderText('Ej. Netflix'));
    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Spotify');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockCreateConcept).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Spotify',
          fiscalYearId: FISCAL_YEAR_ID,
          categoryId: 'cat-001',
        })
      );
    });
  });

  it('shows error toast on DUPLICATE_CONCEPT error', async () => {
    mockCreateConcept.mockRejectedValueOnce(new CatalogError('DUPLICATE_CONCEPT'));
    const user = userEvent.setup();
    renderCreateDialog();

    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Netflix');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        'Ya existe un concepto con ese nombre en esta categoría y año fiscal.'
      );
    });
  });
});

describe('ConceptFormDialog — edit mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEditConcept.mockResolvedValue({});
  });

  it('renders the "Editar concepto" title', () => {
    renderEditDialog();
    expect(screen.getByText('Editar concepto')).toBeInTheDocument();
  });

  it('renders the submit button labeled "Actualizar"', () => {
    renderEditDialog();
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument();
  });

  it('pre-fills fields from concept prop', () => {
    const concept = makeActiveConcept({ name: 'Netflix', type: 'L', frequency: 'MENSUAL' });
    renderEditDialog(concept);

    const nameInput = screen.getByPlaceholderText('Ej. Netflix') as HTMLInputElement;
    expect(nameInput.value).toBe('Netflix');
  });
});
