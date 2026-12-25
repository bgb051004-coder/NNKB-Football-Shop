import { LoadingRegion, Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import ProductCard from './ProductCard';

const gridClass = 'grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-10';

export function ProductGrid({ products, busy = false, eagerCount = 0 }) {
  return <div className={cn(gridClass, 'transition-opacity', busy && 'opacity-50')} aria-busy={busy}>{products.map((product, index) => <ProductCard key={product.id} product={product} eager={index < eagerCount} />)}</div>;
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <LoadingRegion label="Đang tải sản phẩm…" className={gridClass}>
      {Array.from({ length: count }, (_, index) => <div key={index} className="flex flex-col gap-3"><Skeleton className="aspect-4/5" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-2/5" /></div>)}
    </LoadingRegion>
  );
}
