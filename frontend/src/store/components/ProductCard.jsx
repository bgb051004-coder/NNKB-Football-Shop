import { Link } from 'react-router-dom';
import { Price } from '@/components/ui/price';
import { cn } from '@/lib/utils';
import ProductImage from './ProductImage';

const LOW_STOCK_LIMIT = 5;

/** API công khai chưa trả số lượng tồn, nên "Chỉ còn N" chỉ hiện khi nơi gọi truyền stockLeft. */
function stockNote(product, stockLeft) {
  if (typeof stockLeft === 'number') return stockLeft <= 0 ? 'Hết hàng' : stockLeft <= LOW_STOCK_LIMIT ? `Chỉ còn ${stockLeft}` : '';
  return Array.isArray(product.variants) && product.variants.length === 0 ? 'Hết hàng' : '';
}

export default function ProductCard({ product, stockLeft, eager = false }) {
  const note = stockNote(product, stockLeft);
  const team = product.team?.name || product.category?.name;
  return (
    <article className="group relative flex min-w-0 flex-col gap-3">
      <ProductImage src={product.primaryImage?.imageUrl} eager={eager} imageClassName={cn('transition-opacity group-hover:opacity-90', note === 'Hết hàng' && 'opacity-60')} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="line-clamp-2 text-base font-normal">
          {/* Lớp phủ after: cả thẻ bấm được nhưng trình đọc màn hình chỉ đọc tên sản phẩm. */}
          <Link to={`/products/${product.id}`} className="decoration-1 underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring">{product.name}</Link>
        </h3>
        {team && <p className="truncate text-sm text-muted-foreground">{team}</p>}
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3"><Price value={product.price} className="font-semibold" />{note && <span className="text-sm text-warning">{note}</span>}</p>
      </div>
    </article>
  );
}
