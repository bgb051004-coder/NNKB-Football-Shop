import { InboxIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { Skeleton } from './skeleton';

/** Bảng rộng hơn khung thì tự cuộn ngang trong khung, trang không cuộn. */
function Table({ className, label, ...props }) {
  return <div data-slot="table-container" role="region" aria-label={label} tabIndex={0} className="relative w-full overflow-x-auto focus-visible:-outline-offset-2"><table data-slot="table" className={cn('w-full border-collapse text-sm tabular-nums', className)} {...props} /></div>;
}

function TableHeader({ className, ...props }) {
  return <thead className={cn('border-b bg-muted text-muted-foreground', className)} {...props} />;
}

function TableBody({ className, ...props }) {
  return <tbody className={cn('[&_tr]:border-b [&_tr:last-child]:border-b-0', className)} {...props} />;
}

function TableRow({ className, ...props }) {
  return <tr className={cn('group/row', className)} {...props} />;
}

/** numeric: căn phải cho cột số. pin: cột thao tác luôn nhìn thấy khi bảng cuộn ngang. */
const pinClass = 'sticky right-0 border-l border-border text-right';

function TableHead({ className, numeric = false, pin = false, ...props }) {
  return <th scope="col" className={cn('h-10 px-2 text-left font-semibold whitespace-nowrap first:pl-3 last:pr-3 2xl:px-3 sm:first:pl-4 sm:last:pr-4', numeric && 'text-right', pin && pinClass + ' bg-muted', className)} {...props} />;
}

function TableCell({ className, numeric = false, pin = false, ...props }) {
  return <td className={cn('px-2 py-3 align-middle first:pl-3 last:pr-3 2xl:px-3 sm:first:pl-4 sm:last:pr-4', numeric && 'text-right whitespace-nowrap', pin && pinClass + ' bg-background', className)} {...props} />;
}

/** Hàng thay cho dữ liệu khi bảng chưa có gì: đang tải, lỗi hoặc trống. */
function TableStatus({ loading, error, colSpan, loadingLabel, emptyTitle, emptyDescription, emptyAction, onRetry, rows = 6 }) {
  if (loading) {
    return Array.from({ length: rows }, (_, index) => (
      <tr key={index}><td colSpan={colSpan} className="px-4 py-3">{index === 0 && <span role="status" className="sr-only">{loadingLabel}</span>}<Skeleton className="h-8 w-full" /></td></tr>
    ));
  }
  return <tr><td colSpan={colSpan}><div className="sticky left-0 w-full max-w-[calc(100vw-2rem)]">{error ? <ErrorState message={error} onRetry={onRetry} /> : <EmptyState icon={InboxIcon} title={emptyTitle} description={emptyDescription}>{emptyAction}</EmptyState>}</div></td></tr>;
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableStatus };
