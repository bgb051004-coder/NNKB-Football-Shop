import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }) {
  return <div data-slot="skeleton" className={cn('animate-pulse bg-accent', className)} {...props} />;
}

/** Bọc khung xương: trình đọc màn hình chỉ nghe một câu "Đang tải…". */
export function LoadingRegion({ label = 'Đang tải…', className, children }) {
  return <div role="status" className={className}><span className="sr-only">{label}</span><div aria-hidden="true" className="contents">{children}</div></div>;
}

/** Danh sách dòng ngang: giỏ hàng, đơn hàng, địa chỉ, thông báo. */
export function ListSkeleton({ rows = 3, label, className }) {
  return (
    <LoadingRegion label={label} className={cn('flex flex-col', className)}>
      {Array.from({ length: rows }, (_, index) => <div key={index} className="flex items-center gap-4 border-b py-4"><Skeleton className="size-14 shrink-0" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div><Skeleton className="h-4 w-20" /></div>)}
    </LoadingRegion>
  );
}

/** Tiêu đề, vài dòng chữ và một khung lớn: trang tải mã lần đầu, hộp thoại chi tiết. */
export function PanelSkeleton({ label, className }) {
  return <LoadingRegion label={label} className={cn('flex flex-col gap-4', className)}><Skeleton className="h-8 w-2/5" /><Skeleton className="h-4 w-3/5" /><Skeleton className="mt-4 h-56 w-full" /></LoadingRegion>;
}
