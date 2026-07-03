import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConceptsTable } from '@/catalog/components/ConceptsTable';
import {
  FISCAL_YEAR_ID,
  makeActiveConcept,
  makeInactiveConcept,
  makeCategoryWithConcepts,
} from './fixtures';

vi.mock('@/catalog/components/ConceptActionMenu', () => ({
  ConceptActionMenu: () => <td data-testid="action-menu" />,
}));
vi.mock('@/catalog/actions/create-concept', () => ({ createConcept: vi.fn() }));
vi.mock('@/catalog/actions/edit-concept', () => ({ editConcept: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const noop = () => {};

function renderTable(
  categories = [makeCategoryWithConcepts()],
  showInactive = false
) {
  return render(
    <ConceptsTable
      categories={categories}
      showInactive={showInactive}
      fiscalYearId={FISCAL_YEAR_ID}
      onDeactivate={noop}
      onRestore={noop}
      onEditSuccess={noop}
      onConceptCreated={noop}
    />
  );
}

describe('ConceptsTable', () => {
  it('has hidden md:block class (desktop-only)', () => {
    const { container } = renderTable();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper?.className).toContain('hidden');
    expect(wrapper?.className).toContain('md:block');
  });

  it('renders column headers', () => {
    renderTable();
    expect(screen.getByText('Concepto')).toBeInTheDocument();
    expect(screen.getByText('Tipo')).toBeInTheDocument();
    expect(screen.getByText('Frecuencia')).toBeInTheDocument();
    expect(screen.getByText('Acciones')).toBeInTheDocument();
  });

  it('renders a category header row', () => {
    renderTable([makeCategoryWithConcepts({ name: 'Gastos Fijos' })]);
    expect(screen.getByText('Gastos Fijos')).toBeInTheDocument();
  });

  it('renders concept rows under the category', () => {
    renderTable([makeCategoryWithConcepts({ concepts: [makeActiveConcept({ name: 'Netflix' })] })]);
    expect(screen.getByText('Netflix')).toBeInTheDocument();
  });

  it('shows category header, empty-state message, and add button when all concepts are inactive and showInactive is false', () => {
    const cat = makeCategoryWithConcepts({
      name: 'Solo Inactivos',
      concepts: [makeInactiveConcept()],
    });
    renderTable([cat], false);
    expect(screen.getByText('Solo Inactivos')).toBeInTheDocument();
    expect(screen.getByText('Sin conceptos activos')).toBeInTheDocument();
    expect(screen.getByText('Agregar concepto')).toBeInTheDocument();
  });

  it('shows category header when showInactive is true even with only inactive concepts', () => {
    const cat = makeCategoryWithConcepts({
      name: 'Solo Inactivos',
      concepts: [makeInactiveConcept()],
    });
    renderTable([cat], true);
    expect(screen.getByText('Solo Inactivos')).toBeInTheDocument();
  });
});
