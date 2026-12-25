import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { NativeSelect } from './native-select';

/** Phân trang. summary: câu đếm bên trái. pageSizes: các lựa chọn số dòng mỗi trang. */
export function Pager({ page, totalPages, onPage, disabled = false, summary, pageSize, pageSizes, onPageSize, className }) {
  const last = Math.max(totalPages, 1);
  return (
    <nav aria-label="Phân trang" className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm', className)}>
      <span className="text-muted-foreground">{summary}</span>
      <div className="flex items-center gap-2">
        {pageSizes && <NativeSelect controlSize="sm" wrapperClassName="mr-2 w-32" aria-label="Số dòng mỗi trang" value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>{pageSizes.map((size) => <option key={size} value={size}>{size} dòng</option>)}</NativeSelect>}
        <Button variant="outline" size="icon-sm" aria-label="Trang trước" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}><ChevronLeftIcon aria-hidden="true" /></Button>
        <span className="px-2 whitespace-nowrap tabular-nums">Trang {page} / {last}</span>
        <Button variant="outline" size="icon-sm" aria-label="Trang sau" disabled={disabled || page >= last} onClick={() => onPage(page + 1)}><ChevronRightIcon aria-hidden="true" /></Button>
      </div>
    </nav>
  );
}
