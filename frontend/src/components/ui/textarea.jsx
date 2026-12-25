import { cn } from '@/lib/utils';
import { controlClass } from './input';

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea data-slot="textarea" rows={rows} className={cn(controlClass, 'px-3 py-2 md:text-sm', className)} {...props} />;
}
