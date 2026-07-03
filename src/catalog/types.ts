// ---------------------------------------------------------------------------
// Domain types for the catalog module (UC1).
// These are the public-facing types exposed to actions and (eventually) UI.
// ---------------------------------------------------------------------------

export type ConceptType = 'B' | 'L' | 'A';
export type ConceptFrequency = 'MENSUAL' | 'ANUAL';
export type ConceptStatus = 'ACTIVO' | 'INACTIVO';

export interface Concept {
  id: string;
  categoryId: string;
  fiscalYearId: string;
  name: string;
  type: ConceptType;
  frequency: ConceptFrequency;
  status: ConceptStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  fiscalYearId: string;
  name: string;
  displayOrder: number;
  createdAt: Date;
}

export interface CategoryWithConcepts extends Category {
  concepts: Concept[];
}

export interface FiscalYear {
  id: string;
  year: number;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Input types for server actions
// ---------------------------------------------------------------------------

export interface CreateConceptInput {
  fiscalYearId: string;
  categoryId: string;
  name: string;
  type: ConceptType;
  frequency: ConceptFrequency;
}

export interface EditConceptInput {
  conceptId: string;
  /** fiscalYearId is needed to run the immutability guard */
  fiscalYearId: string;
  name?: string;
  type?: ConceptType;
  frequency?: ConceptFrequency;
}
