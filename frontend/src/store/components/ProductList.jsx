import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Price } from '@/components/ui/price';
import { LoadingRegion, Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useAddToCart } from '../../hooks/use-add-to-cart';
import { sortVariants } from '../../utils/sort-variants';
import NewTag from './NewTag';
import ProductImage from './ProductImage';
import QuickView from './QuickView';

const rowClass = 'grid grid-cols-[6rem_1fr] items-center gap-x-4 gap-y-3 sm:grid-cols-[10rem_1fr_11rem] sm:gap-x-6';

function ProductRow({ product, onQuickView }) {
  const { addToCart, adding, error, disabled, isStaff } = useAddToCart(product);
  const variants = sortVariants(product.variants || []);
  return (
    <li className={rowClass}>
      <Link to={'/products/' + product.id} tabIndex={-1} aria-hidden="true" className="relative block"><ProductImage src={product.primaryImage?.imageUrl} team={product.team?.name} className="aspect-square" /><NewTag createdAt={product.createdAt} /></Link>
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-semibold"><Link to={'/products/' + product.id}>{product.name}</Link></h3>
        <Price value={product.price} className="font-semibold" />
        {error && <Alert className="mt-2">{error}</Alert>}
      </div>
      <div className="flex gap-2 max-sm:col-span-2 sm:flex-col">
        {!isStaff && <DropdownMenu>
          <DropdownMenuTrigger asChild><Button className="h-11 max-sm:flex-1" disabled={disabled || !variants.length} aria-label={`Thêm ${product.name} vào giỏ, chọn cỡ`}>{!variants.length ? 'Hết hàng' : adding ? 'Đang thêm…' : 'Thêm vào giỏ'}</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="center"><DropdownMenuLabel>Chọn cỡ</DropdownMenuLabel>{variants.map((variant) => <DropdownMenuItem key={variant.id} onSelect={() => addToCart(variant)}>Cỡ {variant.size}</DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>}
        <Button variant="outline" className="h-11 max-sm:flex-1" aria-label={'Xem nhanh ' + product.name} onClick={onQuickView}>Xem nhanh</Button>
      </div>
    </li>
  );
}

/** Dạng danh sách: mỗi áo một hàng, thêm vào giỏ được ngay. */
export function ProductList({ products, busy = false }) {
  const [quick, setQuick] = useState(null);
  return (
    <>
      <ul className={cn('flex flex-col gap-8 transition-opacity', busy && 'opacity-50')} aria-busy={busy}>{products.map((product) => <ProductRow key={product.id} product={product} onQuickView={() => setQuick(product)} />)}</ul>
      {quick && <QuickView product={quick} onClose={() => setQuick(null)} />}
    </>
  );
}

export function ProductListSkeleton({ count = 4 }) {
  return <LoadingRegion label="Đang tải sản phẩm…" className="flex flex-col gap-8">{Array.from({ length: count }, (_, index) => <div key={index} className={rowClass}><Skeleton className="aspect-square" /><div className="flex flex-col gap-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-4 w-1/4" /></div></div>)}</LoadingRegion>;
}
