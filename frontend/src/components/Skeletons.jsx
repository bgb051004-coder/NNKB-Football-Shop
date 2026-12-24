import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Bọc khung xương: trình đọc màn hình chỉ nghe một câu "Đang tải…". */
export function LoadingRegion({ label = 'Đang tải…', className, children }) {
  return <div role="status" className={className}><span className="sr-only">{label}</span><div aria-hidden="true" className="contents">{children}</div></div>;
}

export const PRODUCT_GRID_CLASS = 'grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4';

export function ProductGridSkeleton({ count = 8, className }) {
  return (
    <LoadingRegion label="Đang tải sản phẩm…" className={cn(PRODUCT_GRID_CLASS, className)}>
      {Array.from({ length: count }, (_, index) => <div key={index} className="flex flex-col gap-3"><Skeleton className="aspect-4/5 rounded-xl" /><Skeleton className="h-3 w-1/3" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-5 w-2/5" /></div>)}
    </LoadingRegion>
  );
}

export function ProductDetailSkeleton() {
  return (
    <LoadingRegion label="Đang tải thông tin sản phẩm…" className="mx-auto grid w-full max-w-[1200px] gap-8 md:grid-cols-[1.25fr_1fr] md:gap-12">
      <Skeleton className="aspect-square rounded-xl md:aspect-auto md:h-[560px]" />
      <div className="flex flex-col gap-4 pt-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-6 w-1/3" /><Skeleton className="mt-4 h-10 w-3/5" /><Skeleton className="h-12 w-full" /><Skeleton className="mt-4 h-32 w-full" /></div>
    </LoadingRegion>
  );
}

/** Danh sách dòng ngang: giỏ hàng, đơn hàng, địa chỉ. */
export function ListSkeleton({ rows = 3, label, className }) {
  return (
    <LoadingRegion label={label} className={cn('flex flex-col gap-4 py-4', className)}>
      {Array.from({ length: rows }, (_, index) => <div key={index} className="flex items-center gap-4 rounded-xl border p-4"><Skeleton className="size-16 shrink-0 rounded-lg" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div><Skeleton className="h-5 w-20" /></div>)}
    </LoadingRegion>
  );
}

/** Các thẻ số liệu và khung lớn: trang tổng quan, cài đặt, hộp thoại chi tiết. */
export function PanelSkeleton({ cards = 4, label, className }) {
  return (
    <LoadingRegion label={label} className={cn('flex flex-col gap-4 py-2', className)}>
      {cards > 0 && <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{Array.from({ length: cards }, (_, index) => <Skeleton key={index} className="h-28 rounded-xl" />)}</div>}
      <Skeleton className="h-64 rounded-xl" />
    </LoadingRegion>
  );
}
