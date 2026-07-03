'use client';

import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createConcept } from '@/catalog/actions/create-concept';
import { editConcept } from '@/catalog/actions/edit-concept';
import { CatalogError } from '@/catalog/lib/errors';
import type { Concept, ConceptType, ConceptFrequency } from '@/catalog/types';

interface FormValues {
  name: string;
  type: ConceptType;
  frequency: ConceptFrequency;
}

interface ConceptFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  concept?: Concept;
  categoryId: string;
  fiscalYearId: string;
  onSuccess: () => void;
}

export function ConceptFormDialog({
  open,
  onOpenChange,
  mode,
  concept,
  categoryId,
  fiscalYearId,
  onSuccess,
}: ConceptFormDialogProps) {
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: concept?.name ?? '',
      type: concept?.type ?? 'B',
      frequency: concept?.frequency ?? 'MENSUAL',
    },
  });

  const typeValue = watch('type');
  const frequencyValue = watch('frequency');

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      reset({
        name: concept?.name ?? '',
        type: concept?.type ?? 'B',
        frequency: concept?.frequency ?? 'MENSUAL',
      });
    }
    onOpenChange(nextOpen);
  }

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      try {
        if (mode === 'create') {
          await createConcept({
            fiscalYearId,
            categoryId,
            name: values.name,
            type: values.type,
            frequency: values.frequency,
          });
        } else {
          if (!concept) return;
          await editConcept({
            conceptId: concept.id,
            fiscalYearId,
            name: values.name,
            type: values.type,
            frequency: values.frequency,
          });
        }
        onSuccess();
        onOpenChange(false);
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Nuevo concepto' : 'Editar concepto'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="concept-name">Nombre</Label>
              <Input
                id="concept-name"
                placeholder="Ej. Netflix"
                aria-invalid={!!errors.name}
                {...register('name', { required: 'El nombre es requerido' })}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="concept-type">Tipo</Label>
              <Select
                value={typeValue}
                onValueChange={(val) => setValue('type', val as ConceptType)}
              >
                <SelectTrigger id="concept-type">
                  <SelectValue placeholder="Seleccioná un tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="B">Básico</SelectItem>
                  <SelectItem value="L">Lujo</SelectItem>
                  <SelectItem value="A">Ahorro/Inversión</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="concept-frequency">Frecuencia</Label>
              <Select
                value={frequencyValue}
                onValueChange={(val) =>
                  setValue('frequency', val as ConceptFrequency)
                }
              >
                <SelectTrigger id="concept-frequency">
                  <SelectValue placeholder="Seleccioná una frecuencia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MENSUAL">Mensual</SelectItem>
                  <SelectItem value="ANUAL">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {mode === 'create' ? 'Guardar' : 'Actualizar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
