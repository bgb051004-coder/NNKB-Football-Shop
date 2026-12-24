import { CircleAlertIcon, RotateCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Trạng thái lỗi: nói cái gì hỏng và cho thử lại. inline: dải ngang đặt trên nội dung vẫn còn dùng được. */
export default function ErrorState({ title = 'Không tải được dữ liệu', message, onRetry, retryLabel = 'Thử lại', inline = false, children, className }) {
  const retry = onRetry && <Button type="button" variant="outline" size="sm" onClick={onRetry}><RotateCwIcon aria-hidden="true" />{retryLabel}</Button>;
  if (inline) {
    return (
      <div role="alert" className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-destructive-border bg-destructive-subtle px-4 py-3 text-sm text-destructive', className)}>
        <CircleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 basis-48">{message || title}</span>
        {children}{retry}
      </div>
    );
  }
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-2 px-4 py-12 text-center', className)}>
      <CircleAlertIcon className="mb-2 size-8 text-destructive" strokeWidth={1.5} aria-hidden="true" />
      <p className="m-0 text-base font-semibold text-foreground">{title}</p>
      {message && <p className="m-0 max-w-md text-sm text-muted-foreground">{message}</p>}
      {(retry || children) && <div className="mt-4 flex flex-wrap justify-center gap-2">{retry}{children}</div>}
    </div>
  );
}
