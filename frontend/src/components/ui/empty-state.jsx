import { cn } from '@/lib/utils';

/** Trạng thái trống: một câu nói rõ tình hình và tối đa một việc để làm tiếp. */
export function EmptyState({ icon: Icon, title, description, className, children }) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-4 py-16 text-center', className)}>
      {Icon && <Icon className="mb-2 size-8 text-muted-foreground" strokeWidth={1.25} aria-hidden="true" />}
      <p className="text-lg font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
