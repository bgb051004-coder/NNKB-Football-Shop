import { useId } from 'react';
import { Choice } from '@/components/ui/choice';
import { cn } from '@/lib/utils';

/** Hàng nút chọn cỡ; cỡ đang chọn nền đen. aside: phần nằm cùng dòng với nhãn. */
export default function SizePicker({ variants, value, onChange, aside, className, optionClassName }) {
  const name = useId();
  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-3', className)}>
      <div className="flex items-baseline justify-between gap-4"><legend className="contents"><span className="text-sm">Kích cỡ</span></legend>{aside}</div>
      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => <Choice key={variant.id} name={name} value={variant.id} checked={variant.id === value} onChange={() => onChange(variant.id)} className={cn('h-11 min-w-20 items-center justify-center rounded-full border-border px-4 text-sm has-checked:bg-primary has-checked:text-primary-foreground', optionClassName)}>{variant.size}</Choice>)}
      </div>
    </fieldset>
  );
}
