import { useState } from 'react';
import { ShirtIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { resolveApiAssetUrl } from '../services/api';
import PriceText from './PriceText';

const LOW_STOCK_LIMIT = 5;

/**
 * Nhãn tồn kho. API công khai chưa trả số lượng, nên "Chỉ còn N" chỉ hiện khi nơi gọi truyền stockLeft;
 * sản phẩm không còn size nào đang bán thì ghi "Hết hàng".
 */
function stockLabel(product, stockLeft) {
  if (typeof stockLeft === 'number') {
    if (stockLeft <= 0) return { text: 'Hết hàng', soldOut: true };
    if (stockLeft <= LOW_STOCK_LIMIT) return { text: `Chỉ còn ${stockLeft}`, soldOut: false };
    return null;
  }
  return Array.isArray(product.variants) && product.variants.length === 0 ? { text: 'Hết hàng', soldOut: true } : null;
}

export default function ProductCard({ product, stockLeft, eager = false, className }) {
  const [failedUrl, setFailedUrl] = useState('');
  const imageUrl = product.primaryImage?.imageUrl ? resolveApiAssetUrl(product.primaryImage.imageUrl) : '';
  const stock = stockLabel(product, stockLeft);
  const team = product.team?.name || product.category?.name;

  return (
    <article className={cn('group relative flex min-w-0 flex-col gap-3', className)}>
      <div className="relative aspect-4/5 overflow-hidden rounded-xl border bg-muted">
        {imageUrl && imageUrl !== failedUrl
          ? <img className={cn('size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]', stock?.soldOut && 'opacity-60')} src={imageUrl} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setFailedUrl(imageUrl)} />
          : <div className="flex size-full items-center justify-center text-input"><ShirtIcon className="size-16" strokeWidth={1.25} aria-hidden="true" /></div>}
        {stock && <Badge variant={stock.soldOut ? 'secondary' : 'warning'} className="absolute top-3 left-3">{stock.text}</Badge>}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        {team && <span className="truncate text-xs text-muted-foreground">{team}</span>}
        <h3 className="m-0 line-clamp-2 text-sm font-medium text-foreground">
          {/* Lớp phủ after: cả thẻ bấm được nhưng trình đọc màn hình chỉ đọc tên sản phẩm. */}
          <Link className="text-inherit no-underline outline-none group-hover:underline after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring" to={`/products/${product.id}`}>{product.name}</Link>
        </h3>
        <PriceText value={product.price} className="text-base" />
      </div>
    </article>
  );
}
