import { CircleAlertIcon, CircleCheckIcon, InfoIcon, RotateCwIcon, TriangleAlertIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

const TONES = {
  info: { icon: InfoIcon, className: 'border-info-border bg-info-subtle text-info' },
  success: { icon: CircleCheckIcon, className: 'border-success-border bg-success-subtle text-success' },
  warning: { icon: TriangleAlertIcon, className: 'border-warning-border bg-warning-subtle text-warning' },
  destructive: { icon: CircleAlertIcon, className: 'border-destructive-border bg-destructive-subtle text-destructive' },
};

/** Dải thông báo đặt cạnh nội dung liên quan. onRetry: thêm nút thử lại. */
export function Alert({ tone = 'destructive', onRetry, retryLabel = 'Thử lại', className, children }) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div role={tone === 'destructive' ? 'alert' : 'status'} className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border px-4 py-3 text-sm', toneClass, className)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-48">{children}</div>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}><RotateCwIcon aria-hidden="true" />{retryLabel}</Button>}
    </div>
  );
}
