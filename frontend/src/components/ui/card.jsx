import { cn } from '@/lib/utils';

/** Khung có viền cho một nhóm nội dung. flush: nội dung chạm viền, dùng cho bảng. */
export function Card({ title, description, action, flush = false, className, children, ...props }) {
  return (
    <section data-slot="card" className={cn('min-w-0 border bg-background', className)} {...props}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pt-4 lg:px-6 lg:pt-6">
          <div className="flex min-w-0 flex-col gap-1">{title && <h2 className="text-lg">{title}</h2>}{description && <p className="text-sm text-muted-foreground">{description}</p>}</div>
          {action}
        </header>
      )}
      <div className={cn(flush ? (title ? 'pt-4' : '') : 'p-4 lg:p-6')}>{children}</div>
    </section>
  );
}
