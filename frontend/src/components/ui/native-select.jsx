import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { controlClass, controlSize } from './input';

/** Ô chọn của trình duyệt: gõ phím chọn nhanh và dùng bảng chọn sẵn có trên điện thoại. */
export function NativeSelect({ className, wrapperClassName, controlSize: size = 'default', children, ...props }) {
  return (
    <span className={cn('relative block w-full', wrapperClassName)}>
      <select data-slot="select" className={cn(controlClass, controlSize[size], 'cursor-pointer appearance-none truncate pr-9', className)} {...props}>{children}</select>
      <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}
