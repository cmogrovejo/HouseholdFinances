'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { cloneFiscalYear } from '@/catalog/actions/clone-fiscal-year';
import { CatalogError } from '@/catalog/lib/errors';

interface CloneYearButtonProps {
  fiscalYearId: string;
  currentYear: number;
}

export function CloneYearButton({ fiscalYearId, currentYear }: CloneYearButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      try {
        await cloneFiscalYear(fiscalYearId, currentYear + 1);
        router.push(`/catalog/${currentYear + 1}`);
      } catch (err) {
        if (err instanceof CatalogError) {
          toast.error(err.message);
        } else {
          toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
        }
      }
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={isPending}>
          Clonar al año siguiente
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Clonar catálogo?</AlertDialogTitle>
          <AlertDialogDescription>
            Se copiarán todos los conceptos activos al siguiente año fiscal. Esta
            acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm}>Clonar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
