'use client';

import { useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConceptFormDialog } from '@/catalog/components/ConceptFormDialog';
import type { Concept } from '@/catalog/types';

interface ConceptActionMenuProps {
  concept: Concept;
  fiscalYearId: string;
  onDeactivate: (conceptId: string, fiscalYearId: string) => void;
  onRestore: (conceptId: string, fiscalYearId: string) => void;
  onEditSuccess: () => void;
}

export function ConceptActionMenu({
  concept,
  fiscalYearId,
  onDeactivate,
  onRestore,
  onEditSuccess,
}: ConceptActionMenuProps) {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Acciones">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            Editar
          </DropdownMenuItem>
          {concept.status === 'ACTIVO' ? (
            <DropdownMenuItem onSelect={() => onDeactivate(concept.id, fiscalYearId)}>
              Desactivar
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onRestore(concept.id, fiscalYearId)}>
              Restaurar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConceptFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        concept={concept}
        categoryId={concept.categoryId}
        fiscalYearId={fiscalYearId}
        onSuccess={onEditSuccess}
      />
    </>
  );
}
