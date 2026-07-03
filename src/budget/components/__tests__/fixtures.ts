import type { CategoryWithBudget, ConceptBudget } from '@/budget/types';

export const FISCAL_YEAR_ID = 'year-001';

export const makeConceptBudget = (
  overrides?: Partial<ConceptBudget>
): ConceptBudget => ({
  id: 'budget-001',
  conceptId: 'concept-001',
  conceptName: 'Netflix',
  conceptType: 'L',
  conceptFrequency: 'MENSUAL',
  conceptStatus: 'ACTIVO',
  monthlyAmount: '10.00',
  annualTotal: null,
  actualPaymentMonth: null,
  ...overrides,
});

export const makeAnualConceptBudget = (
  overrides?: Partial<ConceptBudget>
): ConceptBudget =>
  makeConceptBudget({
    id: 'budget-002',
    conceptId: 'concept-002',
    conceptName: 'Seguro del Auto',
    conceptFrequency: 'ANUAL',
    monthlyAmount: '100.00',
    annualTotal: '1200.00',
    actualPaymentMonth: 3,
    ...overrides,
  });

export const makeCategoryWithBudget = (
  overrides?: Partial<CategoryWithBudget>
): CategoryWithBudget => ({
  id: 'cat-001',
  name: 'Gastos Fijos',
  displayOrder: 0,
  concepts: [makeConceptBudget()],
  ...overrides,
});
