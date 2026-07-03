// ---------------------------------------------------------------------------
// Typed error class for the catalog domain.
// Messages are in Spanish — they surface directly to the client.
// ---------------------------------------------------------------------------

export type CatalogErrorCode =
  | 'UNAUTHORIZED'
  | 'YEAR_LOCKED'
  | 'DUPLICATE_CONCEPT'
  | 'YEAR_ALREADY_EXISTS'
  | 'YEAR_NOT_FOUND'
  | 'CONCEPT_NOT_FOUND';

const ERROR_MESSAGES: Record<CatalogErrorCode, string> = {
  UNAUTHORIZED:
    'No autorizado.',
  YEAR_LOCKED:
    'Este año tiene meses bloqueados y no puede ser modificado.',
  DUPLICATE_CONCEPT:
    'Ya existe un concepto con ese nombre en esta categoría y año fiscal.',
  YEAR_ALREADY_EXISTS:
    'Ya existe un año fiscal con ese número.',
  YEAR_NOT_FOUND:
    'El año fiscal especificado no existe.',
  CONCEPT_NOT_FOUND:
    'No se encontró el concepto especificado.',
};

export class CatalogError extends Error {
  readonly code: CatalogErrorCode;

  constructor(code: CatalogErrorCode, message?: string) {
    super(message ?? ERROR_MESSAGES[code]);
    this.code = code;
    this.name = 'CatalogError';
    // Maintain correct prototype chain in transpiled environments
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
