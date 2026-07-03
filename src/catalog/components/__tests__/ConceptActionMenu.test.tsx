import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConceptActionMenu } from '@/catalog/components/ConceptActionMenu';
import { makeActiveConcept, makeInactiveConcept, FISCAL_YEAR_ID } from './fixtures';

// Mock db singleton to prevent DATABASE_URL errors in transitive imports
vi.mock('@/db/index', () => ({ db: {} }));

// Mock server actions used inside ConceptFormDialog
vi.mock('@/catalog/actions/create-concept', () => ({ createConcept: vi.fn() }));
vi.mock('@/catalog/actions/edit-concept', () => ({ editConcept: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const noop = () => {};

function renderMenu(concept: ReturnType<typeof makeActiveConcept>) {
  const onDeactivate = vi.fn();
  const onRestore = vi.fn();
  const onEditSuccess = vi.fn();

  const result = render(
    <ConceptActionMenu
      concept={concept}
      fiscalYearId={FISCAL_YEAR_ID}
      onDeactivate={onDeactivate}
      onRestore={onRestore}
      onEditSuccess={onEditSuccess}
    />
  );

  return { ...result, onDeactivate, onRestore, onEditSuccess };
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  const trigger = screen.getByRole('button', { name: /acciones/i });
  await user.click(trigger);
}

describe('ConceptActionMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows "Desactivar" when concept is ACTIVO', async () => {
    const user = userEvent.setup();
    renderMenu(makeActiveConcept());
    await openMenu(user);
    await waitFor(() => {
      expect(screen.getByText('Desactivar')).toBeInTheDocument();
    });
  });

  it('does not show "Restaurar" when concept is ACTIVO', async () => {
    const user = userEvent.setup();
    renderMenu(makeActiveConcept());
    await openMenu(user);
    await waitFor(() => {
      expect(screen.queryByText('Restaurar')).not.toBeInTheDocument();
    });
  });

  it('shows "Restaurar" when concept is INACTIVO', async () => {
    const user = userEvent.setup();
    renderMenu(makeInactiveConcept());
    await openMenu(user);
    await waitFor(() => {
      expect(screen.getByText('Restaurar')).toBeInTheDocument();
    });
  });

  it('does not show "Desactivar" when concept is INACTIVO', async () => {
    const user = userEvent.setup();
    renderMenu(makeInactiveConcept());
    await openMenu(user);
    await waitFor(() => {
      expect(screen.queryByText('Desactivar')).not.toBeInTheDocument();
    });
  });

  it('always shows "Editar"', async () => {
    const user = userEvent.setup();
    renderMenu(makeActiveConcept());
    await openMenu(user);
    await waitFor(() => {
      expect(screen.getByText('Editar')).toBeInTheDocument();
    });
  });

  it('"Editar" opens the dialog', async () => {
    const user = userEvent.setup();
    renderMenu(makeActiveConcept());
    await openMenu(user);
    await waitFor(() => screen.getByText('Editar'));
    await user.click(screen.getByText('Editar'));
    await waitFor(() => {
      expect(screen.getByText('Editar concepto')).toBeInTheDocument();
    });
  });

  it('calls onDeactivate when "Desactivar" is clicked', async () => {
    const user = userEvent.setup();
    const { onDeactivate } = renderMenu(makeActiveConcept());
    await openMenu(user);
    await waitFor(() => screen.getByText('Desactivar'));
    await user.click(screen.getByText('Desactivar'));
    expect(onDeactivate).toHaveBeenCalledWith('concept-001', FISCAL_YEAR_ID);
  });

  it('calls onRestore when "Restaurar" is clicked', async () => {
    const user = userEvent.setup();
    const { onRestore } = renderMenu(makeInactiveConcept());
    await openMenu(user);
    await waitFor(() => screen.getByText('Restaurar'));
    await user.click(screen.getByText('Restaurar'));
    expect(onRestore).toHaveBeenCalledWith('concept-002', FISCAL_YEAR_ID);
  });
});
