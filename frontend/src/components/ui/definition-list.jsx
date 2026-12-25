import { cn } from '@/lib/utils';

/** Danh sách "nhãn: giá trị" của một bản ghi. items: [nhãn, giá trị][]. */
export function DefinitionList({ items, columns = 1, className }) {
  return (
    <dl className={cn('grid gap-x-8 border-t', columns === 2 && 'sm:grid-cols-2', className)}>
      {items.map(([label, value]) => <div key={label} className="flex justify-between gap-6 border-b py-3 text-sm"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 text-right font-semibold wrap-anywhere">{value ?? '—'}</dd></div>)}
    </dl>
  );
}
