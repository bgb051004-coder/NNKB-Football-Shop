import { cn } from '@/lib/utils';

/** Trạng thái trống: một câu nói rõ tình hình và tối đa một nút để đi tiếp. */
export default function EmptyState({ icon: Icon, title, description, children, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-4 py-12 text-center', className)}>
      {Icon && <Icon className="mb-2 size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />}
      <p className="m-0 text-base font-semibold text-foreground">{title}</p>
      {description && <p className="m-0 max-w-md text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
