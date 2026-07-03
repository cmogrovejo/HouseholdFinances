import type { CategoryWithConcepts, Concept } from '@/catalog/types';

export const FISCAL_YEAR_ID = 'year-001';

export const makeActiveConcept = (overrides?: Partial<Concept>): Concept => ({
  id: 'concept-001',
  categoryId: 'cat-001',
  fiscalYearId: FISCAL_YEAR_ID,
  name: 'Netflix',
  type: 'L',
  frequency: 'MENSUAL',
  status: 'ACTIVO',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  ...overrides,
});

export const makeInactiveConcept = (overrides?: Partial<Concept>): Concept =>
  makeActiveConcept({ id: 'concept-002', name: 'Gym', status: 'INACTIVO', ...overrides });

export const makeCategoryWithConcepts = (
  overrides?: Partial<CategoryWithConcepts>
): CategoryWithConcepts => ({
  id: 'cat-001',
  fiscalYearId: FISCAL_YEAR_ID,
  name: 'Gastos Fijos',
  displayOrder: 0,
  createdAt: new Date('2026-01-01'),
  concepts: [makeActiveConcept()],
  ...overrides,
});
