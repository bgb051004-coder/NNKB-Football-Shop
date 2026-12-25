import { CheckIcon, MinusIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Có `label` thì cả dòng chữ bấm được; không có thì phải truyền aria-label. */
export function Checkbox({ label, indeterminate = false, className, ...props }) {
  const box = (
    <span className="relative inline-grid size-5 shrink-0 place-items-center">
      <input
        type="checkbox"
        data-slot="checkbox"
        ref={(node) => { if (node) node.indeterminate = indeterminate; }}
        className="peer size-5 cursor-pointer appearance-none rounded-sm border border-input bg-background transition-colors checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary hover:border-foreground disabled:cursor-not-allowed disabled:opacity-45"
        {...props}
      />
      {indeterminate
        ? <MinusIcon aria-hidden="true" strokeWidth={3} className="pointer-events-none absolute size-3.5 text-primary-foreground" />
        : <CheckIcon aria-hidden="true" strokeWidth={3} className="pointer-events-none absolute size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100" />}
    </span>
  );
  if (!label) return <span className={cn('inline-flex', className)}>{box}</span>;
  return <label className={cn('inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm', className)}>{box}<span>{label}</span></label>;
}
