'use client';

import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface InactiveToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function InactiveToggle({ checked, onCheckedChange }: InactiveToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <Switch
        id="show-inactive"
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
      <Label htmlFor="show-inactive">Mostrar inactivos</Label>
    </div>
  );
}
