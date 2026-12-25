import { cn } from '@/lib/utils';

/** Kiểu chung của mọi ô nhập. Chữ 16px trên điện thoại để iOS không tự phóng to. */
const controlClass = 'w-full min-w-0 rounded-md border border-input bg-background text-base text-foreground transition-colors placeholder:text-muted-foreground hover:border-foreground focus-visible:border-foreground disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:outline-destructive';

const controlSize = { default: 'h-10 px-3 md:text-sm', lg: 'h-12 px-4', sm: 'h-8 px-2 md:text-sm' };

function Input({ className, type = 'text', controlSize: size = 'default', ...props }) {
  return <input type={type} data-slot="input" className={cn(controlClass, controlSize[size], className)} {...props} />;
}

export { Input, controlClass, controlSize };
