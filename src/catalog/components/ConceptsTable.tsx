'use client';

import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { ConceptRow } from '@/catalog/components/ConceptRow';
import { ConceptFormDialog } from '@/catalog/components/ConceptFormDialog';
import type { CategoryWithConcepts } from '@/catalog/types';

interface ConceptsTableProps {
  categories: CategoryWithConcepts[];
  showInactive: boolean;
  fiscalYearId: string;
  onDeactivate: (conceptId: string, fiscalYearId: string) => void;
  onRestore: (conceptId: string, fiscalYearId: string) => void;
  onEditSuccess: () => void;
  onConceptCreated: () => void;
}

export function ConceptsTable({
  categories,
  showInactive,
  fiscalYearId,
  onDeactivate,
  onRestore,
  onEditSuccess,
  onConceptCreated,
}: ConceptsTableProps) {
  const [createDialogCategoryId, setCreateDialogCategoryId] = useState<string | null>(null);

  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Concepto</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Frecuencia</TableHead>
            <TableHead className="w-[60px]">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((category) => {
            const visibleConcepts = showInactive
              ? category.concepts
              : category.concepts.filter((c) => c.status === 'ACTIVO');

            return (
              <React.Fragment key={category.id}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell
                    colSpan={4}
                    className="font-semibold text-muted-foreground py-2"
                  >
                    {category.name}
                  </TableCell>
                </TableRow>
                {visibleConcepts.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-sm text-muted-foreground py-2"
                    >
                      Sin conceptos activos
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleConcepts.map((concept) => (
                    <ConceptRow
                      key={concept.id}
                      concept={concept}
                      fiscalYearId={fiscalYearId}
                      onDeactivate={onDeactivate}
                      onRestore={onRestore}
                      onEditSuccess={onEditSuccess}
                    />
                  ))
                )}
                <TableRow>
                  <TableCell colSpan={4} className="py-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateDialogCategoryId(category.id)}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Agregar concepto
                    </Button>
                  </TableCell>
                </TableRow>
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>

      <ConceptFormDialog
        open={createDialogCategoryId !== null}
        onOpenChange={(open) => {
          if (!open) setCreateDialogCategoryId(null);
        }}
        mode="create"
        categoryId={createDialogCategoryId ?? ''}
        fiscalYearId={fiscalYearId}
        onSuccess={() => {
          setCreateDialogCategoryId(null);
          onConceptCreated();
        }}
      />
    </div>
  );
}
