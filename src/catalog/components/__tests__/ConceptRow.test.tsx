import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConceptRow } from '@/catalog/components/ConceptRow';
import { makeActiveConcept, makeInactiveConcept, FISCAL_YEAR_ID } from './fixtures';

// Mock the ConceptActionMenu to keep tests focused
vi.mock('@/catalog/components/ConceptActionMenu', () => ({
  ConceptActionMenu: () => <td data-testid="action-menu" />,
}));

// Mock server actions used inside ConceptFormDialog (pulled via ConceptActionMenu)
vi.mock('@/catalog/actions/create-concept', () => ({ createConcept: vi.fn() }));
vi.mock('@/catalog/actions/edit-concept', () => ({ editConcept: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const noop = () => {};

function renderRow(concept: ReturnType<typeof makeActiveConcept>) {
  // ConceptRow renders a <tr> — needs a table context
  return render(
    <table>
      <tbody>
        <ConceptRow
          concept={concept}
          fiscalYearId={FISCAL_YEAR_ID}
          onDeactivate={noop}
          onRestore={noop}
          onEditSuccess={noop}
        />
      </tbody>
    </table>
  );
}

describe('ConceptRow', () => {
  it('does not apply opacity-50 when status is ACTIVO', () => {
    const { container } = renderRow(makeActiveConcept());
    const row = container.querySelector('tr');
    expect(row?.className).not.toContain('opacity-50');
  });

  it('applies opacity-50 when status is INACTIVO', () => {
    const { container } = renderRow(makeInactiveConcept());
    const row = container.querySelector('tr');
    expect(row?.className).toContain('opacity-50');
  });

  it('renders the concept name', () => {
    renderRow(makeActiveConcept({ name: 'Supermercado' }));
    expect(screen.getByText('Supermercado')).toBeInTheDocument();
  });

  it('renders the type badge label', () => {
    renderRow(makeActiveConcept({ type: 'B' }));
    expect(screen.getByText('Básico')).toBeInTheDocument();
  });

  it('renders the frequency badge label', () => {
    renderRow(makeActiveConcept({ frequency: 'ANUAL' }));
    expect(screen.getByText('Anual')).toBeInTheDocument();
  });
});
