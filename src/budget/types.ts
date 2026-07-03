export type ConceptFrequency = 'MENSUAL' | 'ANUAL';
export type ConceptType = 'B' | 'L' | 'A';
export type ConceptStatus = 'ACTIVO' | 'INACTIVO';

export interface ConceptBudget {
  id: string;
  conceptId: string;
  conceptName: string;
  conceptType: ConceptType;
  conceptFrequency: ConceptFrequency;
  conceptStatus: ConceptStatus;
  monthlyAmount: string | null;
  annualTotal: string | null;
  actualPaymentMonth: number | null;
}

export interface CategoryWithBudget {
  id: string;
  name: string;
  displayOrder: number;
  concepts: ConceptBudget[];
}
