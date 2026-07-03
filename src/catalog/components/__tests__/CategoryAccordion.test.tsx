import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CategoryAccordion } from '@/catalog/components/CategoryAccordion';
import {
  FISCAL_YEAR_ID,
  makeActiveConcept,
  makeInactiveConcept,
  makeCategoryWithConcepts,
} from './fixtures';

// Mock action menu to avoid pulling in server actions
vi.mock('@/catalog/components/ConceptActionMenu', () => ({
  ConceptActionMenu: () => <div data-testid="action-menu" />,
}));
vi.mock('@/catalog/actions/create-concept', () => ({ createConcept: vi.fn() }));
vi.mock('@/catalog/actions/edit-concept', () => ({ editConcept: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const noop = () => {};

function renderAccordion(
  categories = [makeCategoryWithConcepts()],
  showInactive = false
) {
  return render(
    <CategoryAccordion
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

describe('CategoryAccordion', () => {
  it('has block md:hidden class (mobile-only)', () => {
    const { container } = renderAccordion();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper?.className).toContain('block');
    expect(wrapper?.className).toContain('md:hidden');
  });

  it('renders category names as accordion triggers', () => {
    renderAccordion([makeCategoryWithConcepts({ name: 'Gastos Fijos' })]);
    expect(screen.getByText('Gastos Fijos')).toBeInTheDocument();
  });

  it('shows category header, empty-state message, and add button when all concepts are inactive and showInactive is false', () => {
    const emptyActiveCategory = makeCategoryWithConcepts({
      name: 'Vacía',
      concepts: [makeInactiveConcept()],
    });
    renderAccordion([emptyActiveCategory], false);
    // Category trigger is always in the DOM
    const trigger = screen.getByText('Vacía');
    expect(trigger).toBeInTheDocument();
    // Open the accordion to mount content
    fireEvent.click(trigger);
    expect(screen.getByText('Sin conceptos activos')).toBeInTheDocument();
    expect(screen.getByText('Agregar concepto')).toBeInTheDocument();
  });

  it('shows categories with inactive concepts when showInactive is true', () => {
    const categoryWithInactive = makeCategoryWithConcepts({
      name: 'Con Inactivos',
      concepts: [makeInactiveConcept()],
    });
    renderAccordion([categoryWithInactive], true);
    expect(screen.getByText('Con Inactivos')).toBeInTheDocument();
  });
});
