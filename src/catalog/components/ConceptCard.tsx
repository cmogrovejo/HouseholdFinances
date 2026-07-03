'use client';

import { Card, CardContent } from '@/components/ui/card';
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

interface ConceptCardProps {
  concept: Concept;
  fiscalYearId: string;
  onDeactivate: (conceptId: string, fiscalYearId: string) => void;
  onRestore: (conceptId: string, fiscalYearId: string) => void;
  onEditSuccess: () => void;
}

export function ConceptCard({
  concept,
  fiscalYearId,
  onDeactivate,
  onRestore,
  onEditSuccess,
}: ConceptCardProps) {
  const isInactive = concept.status === 'INACTIVO';

  return (
    <Card className={cn('block md:hidden', isInactive && 'opacity-50')}>
      <CardContent className="flex items-center justify-between p-4">
        <div className="flex flex-col gap-1">
          <span className="font-medium">{concept.name}</span>
          <div className="flex gap-2">
            <Badge variant="secondary">{TYPE_LABELS[concept.type]}</Badge>
            <Badge variant="outline">{FREQUENCY_LABELS[concept.frequency]}</Badge>
          </div>
        </div>
        <ConceptActionMenu
          concept={concept}
          fiscalYearId={fiscalYearId}
          onDeactivate={onDeactivate}
          onRestore={onRestore}
          onEditSuccess={onEditSuccess}
        />
      </CardContent>
    </Card>
  );
}
