import { CircleAlertIcon, RotateCwIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

/** Lỗi thay cho cả vùng nội dung. Nội dung cũ còn dùng được thì dùng Alert. */
export function ErrorState({ title = 'Không tải được dữ liệu', message, onRetry, className, children }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-2 px-4 py-16 text-center', className)}>
      <CircleAlertIcon className="mb-2 size-8 text-destructive" strokeWidth={1.25} aria-hidden="true" />
      <p className="text-lg font-semibold">{title}</p>
      {message && <p className="max-w-md text-sm text-muted-foreground">{message}</p>}
      {(onRetry || children) && <div className="mt-4 flex flex-wrap justify-center gap-3">{onRetry && <Button variant="outline" onClick={onRetry}><RotateCwIcon aria-hidden="true" />Thử lại</Button>}{children}</div>}
    </div>
  );
}
