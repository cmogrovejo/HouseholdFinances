'use client';

import { useState } from 'react';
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
import { Lock } from 'lucide-react';
import { closeMonth } from '@/execution/actions/close-month';
import { ExecutionError } from '@/execution/lib/errors';

interface CloseMonthButtonProps {
  fiscalMonthId: string;
  month: number;
  year: number;
}

export function CloseMonthButton({
  fiscalMonthId,
  month,
  year,
}: CloseMonthButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleConfirm() {
    setIsPending(true);
    try {
      await closeMonth(fiscalMonthId);
      toast.success('Mes cerrado. Los datos son ahora inmutables.');
      router.refresh();
    } catch (err) {
      if (err instanceof ExecutionError) {
        toast.error(err.message);
      } else {
        toast.error('Ocurrió un error inesperado. Intentá nuevamente.');
      }
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className="gap-2">
          <Lock className="h-4 w-4" />
          Cerrar mes
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cerrar el mes {month}/{year}?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción es <strong>irreversible</strong>. Una vez cerrado, los
            montos del mes quedan congelados permanentemente y no podrán
            editarse.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isPending}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            {isPending ? 'Cerrando...' : 'Sí, cerrar mes'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
