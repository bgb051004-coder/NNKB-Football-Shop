import { cn } from '@/lib/utils';
import { formatStorePrice } from '../utils/format';

/** Giá VND từ backend. Không tính toán gì ở đây. */
export default function PriceText({ value, className, ...props }) {
  return <span className={cn('font-semibold whitespace-nowrap tabular-nums', className)} {...props}>{formatStorePrice(value)}</span>;
}
