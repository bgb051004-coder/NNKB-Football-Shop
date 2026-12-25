import { cn } from '@/lib/utils';
import { formatPrice } from '../../utils/format';

/** Giá VND từ backend. Không tính toán gì ở đây. */
export function Price({ value, className, ...props }) {
  return <span className={cn('whitespace-nowrap tabular-nums', className)} {...props}>{formatPrice(value)}</span>;
}
