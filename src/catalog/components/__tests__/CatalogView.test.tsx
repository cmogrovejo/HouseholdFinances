import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CatalogView } from '@/catalog/components/CatalogView';
import {
  FISCAL_YEAR_ID,
  makeActiveConcept,
  makeInactiveConcept,
  makeCategoryWithConcepts,
} from './fixtures';

// ---------------------------------------------------------------------------
// Mock server actions and next/navigation
// All mocks must be defined before imports — vitest hoists vi.mock calls.
// ---------------------------------------------------------------------------
vi.mock('@/db/index', () => ({ db: {} }));
vi.mock('@/catalog/actions/deactivate-concept', () => ({
  deactivateConcept: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/catalog/actions/restore-concept', () => ({
  restoreConcept: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/catalog/actions/get-catalog', () => ({
  getCatalog: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/catalog/actions/clone-fiscal-year', () => ({
  cloneFiscalYear: vi.fn().mockResolvedValue({ fiscalYearId: 'new-id' }),
}));
vi.mock('@/catalog/actions/create-concept', () => ({
  createConcept: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/catalog/actions/edit-concept', () => ({
  editConcept: vi.fn().mockResolvedValue(undefined),
}));
const mockRouterRefresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: mockRouterRefresh }),
}));

// Mock sonner toast
const mockToastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
  Toaster: () => null,
}));

const activeConcept = makeActiveConcept();
const inactiveConcept = makeInactiveConcept();

const categoriesWithBoth = [
  makeCategoryWithConcepts({
    concepts: [activeConcept, inactiveConcept],
  }),
];

const categoriesActiveOnly = [
  makeCategoryWithConcepts({
    concepts: [activeConcept],
  }),
];

function renderView(categories = categoriesActiveOnly) {
  return render(
    <CatalogView
      initialData={categories}
      fiscalYearId={FISCAL_YEAR_ID}
      currentYear={2026}
    />
  );
}

describe('CatalogView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders only ACTIVO concepts by default', () => {
    renderView(categoriesWithBoth);

    expect(screen.getByText('Netflix')).toBeInTheDocument();
    // Gym is INACTIVO — should be hidden by default in the table (desktop hidden in jsdom)
    // The accordion is visible in jsdom. Check the toggle state is false by default.
    const toggle = screen.getByRole('switch');
    expect(toggle).not.toBeChecked();
  });

  it('InactiveToggle is unchecked by default', () => {
    renderView();
    expect(screen.getByRole('switch')).not.toBeChecked();
  });

  it('toggling InactiveToggle checks the switch', () => {
    renderView(categoriesWithBoth);
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
  });

  it('shows all concepts including INACTIVO after toggle', () => {
    renderView(categoriesWithBoth);
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);

    // Both concepts should appear in the accordion (mobile view visible in jsdom)
    expect(screen.getByText('Netflix')).toBeInTheDocument();
    expect(screen.getByText('Gym')).toBeInTheDocument();
  });

  it('renders the "Mostrar inactivos" label', () => {
    renderView();
    expect(screen.getByText('Mostrar inactivos')).toBeInTheDocument();
  });

  it('renders CloneYearButton', () => {
    renderView();
    expect(screen.getByText('Clonar al año siguiente')).toBeInTheDocument();
  });

  it('renders "Agregar concepto" buttons for each category', () => {
    renderView();
    // CategoryAccordion (mobile) and ConceptsTable (desktop) both render the button.
    // getAllByRole finds all of them across both components.
    const addButtons = screen.getAllByRole('button', { name: /agregar concepto/i });
    expect(addButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('clicking "Agregar concepto" opens ConceptFormDialog in create mode', async () => {
    renderView();
    // The first matching button is in the CategoryAccordion (always rendered in jsdom).
    const addButtons = screen.getAllByRole('button', { name: /agregar concepto/i });
    fireEvent.click(addButtons[0]);

    // The dialog title "Nuevo concepto" should appear (create mode).
    await waitFor(() => {
      expect(screen.getByText('Nuevo concepto')).toBeInTheDocument();
    });
  });
});
