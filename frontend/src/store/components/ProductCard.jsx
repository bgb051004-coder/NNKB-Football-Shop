import { Link } from 'react-router-dom';
import { Price } from '@/components/ui/price';
import CardActions from './CardActions';
import NewTag from './NewTag';
import ProductImage from './ProductImage';

const LOW_STOCK_LIMIT = 5;

/** API công khai chưa trả số lượng tồn, nên "Chỉ còn N" chỉ hiện khi nơi gọi truyền stockLeft. */
function stockNote(product, stockLeft) {
  if (typeof stockLeft === 'number') return stockLeft <= 0 ? 'Hết hàng' : stockLeft <= LOW_STOCK_LIMIT ? `Chỉ còn ${stockLeft}` : '';
  return Array.isArray(product.variants) && product.variants.length === 0 ? 'Hết hàng' : '';
}

export default function ProductCard({ product, stockLeft, eager = false }) {
  const note = stockNote(product, stockLeft);
  return (
    <article className="group relative flex min-w-0 flex-col gap-3">
      <div className="relative"><ProductImage src={product.primaryImage?.imageUrl} team={product.team?.name} eager={eager} imageClassName={note === 'Hết hàng' ? 'opacity-60' : undefined} /><NewTag createdAt={product.createdAt} /><CardActions product={product} /></div>
      <div className="flex min-w-0 flex-col gap-x-4 gap-y-0.5 text-sm sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-semibold">
            {/* Lớp phủ after: cả thẻ bấm được nhưng trình đọc màn hình chỉ đọc tên sản phẩm. */}
            <Link to={`/products/${product.id}`} className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring">{product.name}</Link>
          </h3>
        </div>
        <p className="flex shrink-0 flex-wrap items-baseline gap-x-3 sm:flex-col sm:items-end"><Price value={product.price} className="font-semibold" />{note && <span className="text-warning">{note}</span>}</p>
      </div>
    </article>
  );
}
