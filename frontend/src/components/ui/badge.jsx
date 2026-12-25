import { cn } from '@/lib/utils';

const TONES = { neutral: 'bg-muted-foreground', success: 'bg-success', warning: 'bg-warning', destructive: 'bg-destructive', info: 'bg-info' };

/** Trạng thái: chấm màu kèm chữ. Màu chỉ để nhìn nhanh, chữ mới là thông tin. */
export function Badge({ tone = 'neutral', className, children, ...props }) {
  return <span data-slot="badge" className={cn('inline-flex items-center gap-2 text-sm whitespace-nowrap', className)} {...props}><span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', TONES[tone])} />{children}</span>;
}
