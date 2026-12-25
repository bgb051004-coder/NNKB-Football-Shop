import { cn } from '@/lib/utils';

/** Hàng nút đổi chế độ xem hoặc lọc nhanh. items: { value, label, count }[]. */
export function TabBar({ items, value, onChange, label, className }) {
  return (
    <div role="group" aria-label={label} className={cn('flex gap-6 overflow-x-auto overflow-y-hidden border-b', className)}>
      {items.map((item) => (
        <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)} className="-mb-px flex h-11 shrink-0 items-center gap-2 border-b-2 border-transparent text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:-outline-offset-2 aria-pressed:border-brand aria-pressed:font-semibold aria-pressed:text-foreground">
          {item.label}{item.count !== undefined && <span className="font-normal text-muted-foreground tabular-nums">{item.count.toLocaleString('vi-VN')}</span>}
        </button>
      ))}
    </div>
  );
}
