import { MinusIcon, PlusIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonClass = 'flex h-full w-11 items-center justify-center transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-35';

export function QuantityStepper({ value, onChange, min = 1, max = 99, disabled = false, label = 'Số lượng', className }) {
  return (
    <div role="group" aria-label={label} className={cn('inline-flex h-12 items-stretch rounded-md border border-input', className)}>
      <button type="button" className={buttonClass} aria-label="Giảm số lượng" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}><MinusIcon className="size-4" aria-hidden="true" /></button>
      <output className="flex min-w-9 items-center justify-center font-semibold tabular-nums">{value}</output>
      <button type="button" className={buttonClass} aria-label="Tăng số lượng" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><PlusIcon className="size-4" aria-hidden="true" /></button>
    </div>
  );
}
