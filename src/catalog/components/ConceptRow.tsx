'use client';

import { TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ConceptActionMenu } from '@/catalog/components/ConceptActionMenu';
import { cn } from '@/lib/utils';
import type { Concept } from '@/catalog/types';

const TYPE_LABELS: Record<string, string> = {
  B: 'Básico',
  L: 'Lujo',
  A: 'Ahorro/Inversión',
};

const FREQUENCY_LABELS: Record<string, string> = {
  MENSUAL: 'Mensual',
  ANUAL: 'Anual',
};

interface ConceptRowProps {
  concept: Concept;
  fiscalYearId: string;
  onDeactivate: (conceptId: string, fiscalYearId: string) => void;
  onRestore: (conceptId: string, fiscalYearId: string) => void;
  onEditSuccess: () => void;
}

export function ConceptRow({
  concept,
  fiscalYearId,
  onDeactivate,
  onRestore,
  onEditSuccess,
}: ConceptRowProps) {
  const isInactive = concept.status === 'INACTIVO';

  return (
    <TableRow className={cn(isInactive && 'opacity-50')}>
      <TableCell className="font-medium">{concept.name}</TableCell>
      <TableCell>
        <Badge variant="secondary">{TYPE_LABELS[concept.type]}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{FREQUENCY_LABELS[concept.frequency]}</Badge>
      </TableCell>
      <TableCell>
        <ConceptActionMenu
          concept={concept}
          fiscalYearId={fiscalYearId}
          onDeactivate={onDeactivate}
          onRestore={onRestore}
          onEditSuccess={onEditSuccess}
        />
      </TableCell>
    </TableRow>
  );
}
