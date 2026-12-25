import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableStatus } from '@/components/ui/table';

/**
 * Bảng của một danh sách có phân trang, đủ trạng thái tải, trống, lỗi.
 * list: kết quả useLoad ({ items, pagination }). query: kết quả useListQuery.
 * columns: { label, cell(item), numeric, pin }[]. unit: từ chỉ một dòng, ví dụ "đơn hàng".
 */
export default function ListTable({ label, list, query, columns, unit, emptyTitle, emptyDescription, emptyAction, rows, pageSizes }) {
  const { data, error, loading, reload } = list;
  const items = data?.items || [];
  const pagination = data?.pagination || { totalItems: 0, totalPages: 0 };
  return (
    <>
      {error && items.length > 0 && <Alert onRetry={reload}>{error}</Alert>}
      <div className="border">
        <Table label={label} aria-busy={loading}>
          <TableHeader><TableRow>{columns.map((column) => <TableHead key={column.label} numeric={column.numeric} pin={column.pin}>{column.pin ? <span className="sr-only">{column.label}</span> : column.label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {items.length === 0 && <TableStatus loading={loading} error={error} onRetry={reload} colSpan={columns.length} rows={rows} loadingLabel="Đang tải…" emptyTitle={query.filtered ? `Không có ${unit} nào khớp` : emptyTitle} emptyDescription={query.filtered ? 'Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.' : emptyDescription} emptyAction={query.filtered ? <Button variant="outline" onClick={query.resetFilters}>Bỏ lọc</Button> : emptyAction} />}
            {items.map((item) => <TableRow key={item.id}>{columns.map((column) => <TableCell key={column.label} numeric={column.numeric} pin={column.pin}>{column.cell(item)}</TableCell>)}</TableRow>)}
          </TableBody>
        </Table>
      </div>
      <Pager page={query.page} totalPages={pagination.totalPages} disabled={loading} onPage={query.setPage} summary={`${items.length} trên ${pagination.totalItems.toLocaleString('vi-VN')} ${unit}`} {...(pageSizes ? { pageSize: query.limit, pageSizes, onPageSize: query.setLimit } : {})} />
    </>
  );
}
