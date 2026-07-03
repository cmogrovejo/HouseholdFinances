// @vitest-environment jsdom
/**
 * Acceptance tests for UC1: Catalog of income/expense concepts.
 *
 * These tests verify observable user-facing behavior against every acceptance
 * criterion in the approved user story. They render components and interact
 * via user events — no real database is used.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CatalogView } from '@/catalog/components/CatalogView';
import { ConceptFormDialog } from '@/catalog/components/ConceptFormDialog';
import { CloneYearButton } from '@/catalog/components/CloneYearButton';
import { CatalogError } from '@/catalog/lib/errors';
import type { CategoryWithConcepts } from '@/catalog/types';

// ---------------------------------------------------------------------------
// Fixtures (re-use builders from the existing component test suite)
// ---------------------------------------------------------------------------

import {
  FISCAL_YEAR_ID,
  makeActiveConcept,
  makeInactiveConcept,
  makeCategoryWithConcepts,
} from '@/catalog/components/__tests__/fixtures';

// ---------------------------------------------------------------------------
// Mock: db singleton (prevents DATABASE_URL resolution at import time)
// ---------------------------------------------------------------------------
vi.mock('@/db/index', () => ({ db: {} }));

// ---------------------------------------------------------------------------
// Mock: server actions
// ---------------------------------------------------------------------------
const mockCreateConcept = vi.fn();
const mockEditConcept = vi.fn();
const mockDeactivateConcept = vi.fn();
const mockRestoreConcept = vi.fn();
const mockGetCatalog = vi.fn();
const mockCloneFiscalYear = vi.fn();

vi.mock('@/catalog/actions/create-concept', () => ({
  createConcept: (...args: unknown[]) => mockCreateConcept(...args),
}));
vi.mock('@/catalog/actions/edit-concept', () => ({
  editConcept: (...args: unknown[]) => mockEditConcept(...args),
}));
vi.mock('@/catalog/actions/deactivate-concept', () => ({
  deactivateConcept: (...args: unknown[]) => mockDeactivateConcept(...args),
}));
vi.mock('@/catalog/actions/restore-concept', () => ({
  restoreConcept: (...args: unknown[]) => mockRestoreConcept(...args),
}));
vi.mock('@/catalog/actions/get-catalog', () => ({
  getCatalog: (...args: unknown[]) => mockGetCatalog(...args),
}));
vi.mock('@/catalog/actions/clone-fiscal-year', () => ({
  cloneFiscalYear: (...args: unknown[]) => mockCloneFiscalYear(...args),
}));

// ---------------------------------------------------------------------------
// Mock: Next.js router (used by CloneYearButton)
// ---------------------------------------------------------------------------
const mockRouterPush = vi.fn();
const mockRouterRefresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockRouterPush, refresh: mockRouterRefresh }),
}));

// ---------------------------------------------------------------------------
// Mock: sonner toast
// ---------------------------------------------------------------------------
const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
  Toaster: () => null,
}));

// ---------------------------------------------------------------------------
// Shared test data
// ---------------------------------------------------------------------------

const activeConcept = makeActiveConcept({ id: 'c-active', name: 'Netflix' });
const inactiveConcept = makeInactiveConcept({ id: 'c-inactive', name: 'Gym' });

const categoriesActiveOnly: CategoryWithConcepts[] = [
  makeCategoryWithConcepts({ concepts: [activeConcept] }),
];

const categoriesWithBoth: CategoryWithConcepts[] = [
  makeCategoryWithConcepts({ concepts: [activeConcept, inactiveConcept] }),
];

const categoriesInactiveOnly: CategoryWithConcepts[] = [
  makeCategoryWithConcepts({ concepts: [inactiveConcept] }),
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderCatalogView(categories: CategoryWithConcepts[] = categoriesActiveOnly) {
  return render(
    <CatalogView
      initialData={categories}
      fiscalYearId={FISCAL_YEAR_ID}
      currentYear={2026}
    />
  );
}

function renderCreateDialog({
  onSuccess = vi.fn(),
  onOpenChange = vi.fn(),
}: {
  onSuccess?: () => void;
  onOpenChange?: (open: boolean) => void;
} = {}) {
  return render(
    <ConceptFormDialog
      open={true}
      onOpenChange={onOpenChange}
      mode="create"
      categoryId="cat-001"
      fiscalYearId={FISCAL_YEAR_ID}
      onSuccess={onSuccess}
    />
  );
}

function renderEditDialog({
  concept = makeActiveConcept({ name: 'Netflix', type: 'L', frequency: 'MENSUAL' }),
  onSuccess = vi.fn(),
  onOpenChange = vi.fn(),
}: {
  concept?: ReturnType<typeof makeActiveConcept>;
  onSuccess?: () => void;
  onOpenChange?: (open: boolean) => void;
} = {}) {
  return render(
    <ConceptFormDialog
      open={true}
      onOpenChange={onOpenChange}
      mode="edit"
      concept={concept}
      categoryId="cat-001"
      fiscalYearId={FISCAL_YEAR_ID}
      onSuccess={onSuccess}
    />
  );
}

function renderCloneButton() {
  return render(
    <CloneYearButton fiscalYearId={FISCAL_YEAR_ID} currentYear={2026} />
  );
}

// ---------------------------------------------------------------------------
// AC1: Default view — only ACTIVE concepts are shown; inactive ones are hidden
// ---------------------------------------------------------------------------

describe('AC1: Default view shows only active concepts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders active concepts on load', () => {
    renderCatalogView(categoriesWithBoth);
    expect(screen.getByText('Netflix')).toBeInTheDocument();
  });

  it('does not render inactive concepts on load', () => {
    renderCatalogView(categoriesWithBoth);
    // Gym is INACTIVO — the accordion (mobile, visible in jsdom) filters it out
    // when showInactive=false
    const accordionWrapper = document.querySelector('.block.md\\:hidden') as HTMLElement;
    expect(within(accordionWrapper).queryByText('Gym')).not.toBeInTheDocument();
  });

  it('toggle switch is unchecked by default', () => {
    renderCatalogView();
    expect(screen.getByRole('switch')).not.toBeChecked();
  });

  it('shows category header, empty-state message, and add button when a category has only inactive concepts', () => {
    renderCatalogView(categoriesInactiveOnly);
    const accordionWrapper = document.querySelector('.block.md\\:hidden') as HTMLElement;
    // Trigger is always in the DOM even when closed
    const trigger = within(accordionWrapper).getByText('Gastos Fijos');
    expect(trigger).toBeInTheDocument();
    // Open the accordion to mount the content
    fireEvent.click(trigger);
    expect(within(accordionWrapper).getByText('Sin conceptos activos')).toBeInTheDocument();
    expect(within(accordionWrapper).getByText('Agregar concepto')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// AC2: Toggle inactive — inactive concepts appear and are visually dimmed
// ---------------------------------------------------------------------------

describe('AC2: Toggle shows inactive concepts as visually distinct', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows inactive concepts after toggling "Mostrar inactivos" on', async () => {
    const user = userEvent.setup();
    renderCatalogView(categoriesWithBoth);

    await user.click(screen.getByRole('switch'));

    expect(screen.getByText('Gym')).toBeInTheDocument();
  });

  it('inactive concept row has opacity-50 class when shown', async () => {
    const user = userEvent.setup();
    renderCatalogView(categoriesWithBoth);

    await user.click(screen.getByRole('switch'));

    await waitFor(() => {
      // The ConceptCard rendered by the accordion uses opacity-50 for inactive items
      const gymText = screen.getByText('Gym');
      // Walk up to the card element
      const card = gymText.closest('[class*="opacity-50"]');
      expect(card).not.toBeNull();
    });
  });

  it('renders the "Mostrar inactivos" label', () => {
    renderCatalogView();
    expect(screen.getByText('Mostrar inactivos')).toBeInTheDocument();
  });

  it('toggle switch becomes checked after click', async () => {
    const user = userEvent.setup();
    renderCatalogView(categoriesWithBoth);

    const toggle = screen.getByRole('switch');
    await user.click(toggle);

    expect(toggle).toBeChecked();
  });
});

// ---------------------------------------------------------------------------
// AC3: Create concept — saves and the success callback is invoked
// ---------------------------------------------------------------------------

describe('AC3: Create concept — form submits and onSuccess is called', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateConcept.mockResolvedValue(
      makeActiveConcept({ id: 'c-new', name: 'Spotify' })
    );
  });

  it('calls createConcept with the correct payload', async () => {
    const user = userEvent.setup();
    renderCreateDialog();

    await user.clear(screen.getByPlaceholderText('Ej. Netflix'));
    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Spotify');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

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

  it('calls onSuccess after a successful create', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    renderCreateDialog({ onSuccess });

    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Spotify');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  });

  it('renders the "Nuevo concepto" dialog title', () => {
    renderCreateDialog();
    expect(screen.getByText('Nuevo concepto')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// AC4: Edit concept — updates are reflected and onSuccess is invoked
// ---------------------------------------------------------------------------

describe('AC4: Edit concept — form pre-fills and submits update', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEditConcept.mockResolvedValue(
      makeActiveConcept({ name: 'Netflix 4K' })
    );
  });

  it('pre-fills the name field from the concept prop', () => {
    renderEditDialog({ concept: makeActiveConcept({ name: 'Netflix' }) });
    const input = screen.getByPlaceholderText('Ej. Netflix') as HTMLInputElement;
    expect(input.value).toBe('Netflix');
  });

  it('calls editConcept with updated name', async () => {
    const user = userEvent.setup();
    renderEditDialog({ concept: makeActiveConcept({ id: 'c-001', name: 'Netflix' }) });

    const nameInput = screen.getByPlaceholderText('Ej. Netflix');
    await user.clear(nameInput);
    await user.type(nameInput, 'Netflix 4K');

    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    await waitFor(() => {
      expect(mockEditConcept).toHaveBeenCalledWith(
        expect.objectContaining({
          conceptId: 'c-001',
          name: 'Netflix 4K',
          fiscalYearId: FISCAL_YEAR_ID,
        })
      );
    });
  });

  it('calls onSuccess after a successful edit', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    renderEditDialog({ onSuccess });

    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  });

  it('renders the "Editar concepto" dialog title', () => {
    renderEditDialog();
    expect(screen.getByText('Editar concepto')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// AC5: Deactivate — optimistic update hides concept from default view
// ---------------------------------------------------------------------------

describe('AC5: Deactivate concept — hides from default view optimistically', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDeactivateConcept.mockResolvedValue(undefined);
  });

  it('calls deactivateConcept when "Desactivar" is selected', async () => {
    const user = userEvent.setup();
    renderCatalogView(categoriesActiveOnly);

    // Open the actions menu (aria-label "Acciones")
    await user.click(screen.getByRole('button', { name: /acciones/i }));
    await waitFor(() => screen.getByText('Desactivar'));
    await user.click(screen.getByText('Desactivar'));

    await waitFor(() => {
      expect(mockDeactivateConcept).toHaveBeenCalledWith('c-active', FISCAL_YEAR_ID);
    });
  });

  it('concept disappears from view after optimistic deactivation', async () => {
    const user = userEvent.setup();
    renderCatalogView(categoriesActiveOnly);

    await user.click(screen.getByRole('button', { name: /acciones/i }));
    await waitFor(() => screen.getByText('Desactivar'));
    await user.click(screen.getByText('Desactivar'));

    await waitFor(() => {
      // With showInactive=false, the accordion should no longer show Netflix
      const accordionWrapper = document.querySelector('.block.md\\:hidden') as HTMLElement;
      expect(within(accordionWrapper).queryByText('Netflix')).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// AC6: Restore — makes an inactive concept reappear in default view
// ---------------------------------------------------------------------------

describe('AC6: Restore concept — reappears in default view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRestoreConcept.mockResolvedValue(undefined);
  });

  it('calls restoreConcept when "Restaurar" is selected', async () => {
    const user = userEvent.setup();
    // Render with toggle already on so we can see and interact with inactive concept
    renderCatalogView(categoriesWithBoth);

    // Turn on showInactive so Gym is visible
    await user.click(screen.getByRole('switch'));
    await waitFor(() => screen.getByText('Gym'));

    // The inactive concept's action menu button
    const actionButtons = screen.getAllByRole('button', { name: /acciones/i });
    // Gym should be the second concept listed
    await user.click(actionButtons[1]);
    await waitFor(() => screen.getByText('Restaurar'));
    await user.click(screen.getByText('Restaurar'));

    await waitFor(() => {
      expect(mockRestoreConcept).toHaveBeenCalledWith('c-inactive', FISCAL_YEAR_ID);
    });
  });

  it('restored concept is no longer dimmed — its opacity-50 class is removed', async () => {
    const user = userEvent.setup();
    // Start with a category that has both concepts; Gym is inactive/dimmed
    renderCatalogView(categoriesWithBoth);

    // Show inactives so Gym appears
    await user.click(screen.getByRole('switch'));
    await waitFor(() => screen.getByText('Gym'));

    // Verify Gym is dimmed before restore
    const gymBefore = screen.getByText('Gym');
    expect(gymBefore.closest('[class*="opacity-50"]')).not.toBeNull();

    // Restore Gym via the second action button
    const actionButtons = screen.getAllByRole('button', { name: /acciones/i });
    await user.click(actionButtons[1]);
    await waitFor(() => screen.getByText('Restaurar'));
    await user.click(screen.getByText('Restaurar'));

    // After optimistic restore, Gym should no longer be dimmed
    await waitFor(() => {
      const gymText = screen.getByText('Gym');
      expect(gymText.closest('[class*="opacity-50"]')).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// AC7: Annual clone — triggers the action with the correct next year
// ---------------------------------------------------------------------------

describe('AC7: Annual clone — calls action with next year and navigates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCloneFiscalYear.mockResolvedValue({ fiscalYearId: 'new-year' });
  });

  it('renders the "Clonar al año siguiente" button', () => {
    renderCloneButton();
    expect(screen.getByRole('button', { name: 'Clonar al año siguiente' })).toBeInTheDocument();
  });

  it('shows the confirmation dialog when the button is clicked', async () => {
    const user = userEvent.setup();
    renderCloneButton();

    await user.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));

    expect(screen.getByText('¿Clonar catálogo?')).toBeInTheDocument();
    expect(
      screen.getByText(/Se copiarán todos los conceptos activos/)
    ).toBeInTheDocument();
  });

  it('calls cloneFiscalYear with the next year number on confirm', async () => {
    const user = userEvent.setup();
    renderCloneButton();

    await user.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockCloneFiscalYear).toHaveBeenCalledWith(FISCAL_YEAR_ID, 2027);
    });
  });

  it('navigates to the new year page after successful clone', async () => {
    const user = userEvent.setup();
    renderCloneButton();

    await user.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith('/catalog/2027');
    });
  });

  it('does not call cloneFiscalYear when the dialog is cancelled', async () => {
    const user = userEvent.setup();
    renderCloneButton();

    await user.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => {
      expect(mockCloneFiscalYear).not.toHaveBeenCalled();
    });
  });
});

// ---------------------------------------------------------------------------
// AC8: Immutability guard — YEAR_LOCKED errors surface as Spanish toast messages
// ---------------------------------------------------------------------------

describe('AC8: Immutability guard — YEAR_LOCKED shows clear Spanish error', () => {
  const LOCKED_MESSAGE =
    'Este año tiene meses bloqueados y no puede ser modificado.';

  beforeEach(() => vi.clearAllMocks());

  it('shows YEAR_LOCKED toast when createConcept is rejected', async () => {
    mockCreateConcept.mockRejectedValueOnce(new CatalogError('YEAR_LOCKED'));
    const user = userEvent.setup();
    renderCreateDialog();

    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Agua');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(LOCKED_MESSAGE);
    });
  });

  it('shows YEAR_LOCKED toast when editConcept is rejected', async () => {
    mockEditConcept.mockRejectedValueOnce(new CatalogError('YEAR_LOCKED'));
    const user = userEvent.setup();
    renderEditDialog();

    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(LOCKED_MESSAGE);
    });
  });

  it('shows YEAR_LOCKED toast when deactivateConcept is rejected', async () => {
    mockDeactivateConcept.mockRejectedValueOnce(new CatalogError('YEAR_LOCKED'));
    renderCatalogView(categoriesActiveOnly);

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /acciones/i }));
    await waitFor(() => screen.getByText('Desactivar'));
    await user.click(screen.getByText('Desactivar'));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(LOCKED_MESSAGE);
    });
  });

  it('shows YEAR_LOCKED toast when restoreConcept is rejected', async () => {
    mockRestoreConcept.mockRejectedValueOnce(new CatalogError('YEAR_LOCKED'));
    renderCatalogView(categoriesWithBoth);

    const user = userEvent.setup();
    // Show inactives first
    await user.click(screen.getByRole('switch'));
    await waitFor(() => screen.getByText('Gym'));

    const actionButtons = screen.getAllByRole('button', { name: /acciones/i });
    await user.click(actionButtons[1]);
    await waitFor(() => screen.getByText('Restaurar'));
    await user.click(screen.getByText('Restaurar'));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(LOCKED_MESSAGE);
    });
  });

  it('shows YEAR_LOCKED toast when cloneFiscalYear is rejected', async () => {
    mockCloneFiscalYear.mockRejectedValueOnce(new CatalogError('YEAR_LOCKED'));
    const user = userEvent.setup();
    renderCloneButton();

    await user.click(screen.getByRole('button', { name: 'Clonar al año siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Clonar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(LOCKED_MESSAGE);
    });
  });
});

// ---------------------------------------------------------------------------
// AC9: Duplicate name rejection — DUPLICATE_CONCEPT error shows Spanish message
// ---------------------------------------------------------------------------

describe('AC9: Duplicate name rejection — clear error message', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the duplicate concept error message as a toast', async () => {
    mockCreateConcept.mockRejectedValueOnce(new CatalogError('DUPLICATE_CONCEPT'));
    const user = userEvent.setup();
    renderCreateDialog();

    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Netflix');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        'Ya existe un concepto con ese nombre en esta categoría y año fiscal.'
      );
    });
  });

  it('does not call onSuccess when the server rejects with DUPLICATE_CONCEPT', async () => {
    mockCreateConcept.mockRejectedValueOnce(new CatalogError('DUPLICATE_CONCEPT'));
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    renderCreateDialog({ onSuccess });

    await user.type(screen.getByPlaceholderText('Ej. Netflix'), 'Netflix');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(mockToastError).toHaveBeenCalled());
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// AC10: Required fields — validation errors appear before any network call
// ---------------------------------------------------------------------------

describe('AC10: Required fields — client-side validation before submission', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows "El nombre es requerido" when name is empty and form is submitted', async () => {
    const user = userEvent.setup();
    renderCreateDialog();

    // Clear the name input to ensure it's empty, then submit
    await user.clear(screen.getByPlaceholderText('Ej. Netflix'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(screen.getByText('El nombre es requerido')).toBeInTheDocument();
    });
  });

  it('does not call createConcept when name is missing', async () => {
    const user = userEvent.setup();
    renderCreateDialog();

    await user.clear(screen.getByPlaceholderText('Ej. Netflix'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(screen.getByText('El nombre es requerido')).toBeInTheDocument();
    });
    expect(mockCreateConcept).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// AC11: Responsive layout — accordion (mobile) and table (desktop) are in DOM
//        with the correct Tailwind visibility classes
// ---------------------------------------------------------------------------

describe('AC11: Responsive layout — both layouts present in the DOM', () => {
  beforeEach(() => vi.clearAllMocks());

  it('accordion wrapper has "block md:hidden" classes (mobile-only)', () => {
    renderCatalogView();
    const accordion = document.querySelector('.block.md\\:hidden');
    expect(accordion).not.toBeNull();
  });

  it('table wrapper has "hidden md:block" classes (desktop-only)', () => {
    renderCatalogView();
    const table = document.querySelector('.hidden.md\\:block');
    expect(table).not.toBeNull();
  });

  it('both layouts are present in the DOM simultaneously', () => {
    renderCatalogView();
    expect(document.querySelector('.block.md\\:hidden')).not.toBeNull();
    expect(document.querySelector('.hidden.md\\:block')).not.toBeNull();
  });
});
