import { Slot } from 'radix-ui';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

const textLinkClass = 'cursor-pointer text-inherit underline decoration-input underline-offset-4 transition-colors hover:decoration-current disabled:pointer-events-none disabled:opacity-45';

/** Liên kết trong nội dung. Có `to` thì là đường dẫn, không có thì là nút trông như liên kết. */
export function TextLink({ to, asChild = false, className, ...props }) {
  if (asChild) return <Slot.Root className={cn(textLinkClass, className)} {...props} />;
  if (to) return <Link to={to} className={cn(textLinkClass, className)} {...props} />;
  return <button type="button" className={cn(textLinkClass, className)} {...props} />;
}
