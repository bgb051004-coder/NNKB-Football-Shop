import { cn } from '@/lib/utils';

/** Một lựa chọn trong nhóm chọn một (kích cỡ, địa chỉ, cách thanh toán). Đặt trong <fieldset>. */
export function Choice({ className, children, ...props }) {
  return (
    <label className={cn('relative flex cursor-pointer rounded-md border border-input bg-background transition-colors hover:border-foreground has-checked:border-foreground has-checked:ring-1 has-checked:ring-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:text-muted-foreground has-disabled:line-through', className)}>
      <input type="radio" className="absolute inset-0 size-full cursor-[inherit] appearance-none opacity-0" {...props} />
      {children}
    </label>
  );
}
