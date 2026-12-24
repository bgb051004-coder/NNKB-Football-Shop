import { InboxIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '../EmptyState';
import ErrorState from '../ErrorState';

/**
 * Hàng trạng thái của bảng Admin: tải lần đầu, lỗi khi chưa có dữ liệu, hoặc trống.
 * Đã có dữ liệu thì không hiện gì; lỗi khi đó do AdminError phía trên bảng báo.
 */
export default function AdminTableState({ loading, error, isEmpty, colSpan, label, emptyTitle, emptyDescription, onRetry, rows = 6 }) {
  if (!isEmpty) return null;
  if (loading) {
    return Array.from({ length: rows }, (_, index) => (
      <tr key={index}><td colSpan={colSpan} className="empty-state p-3!">{index === 0 && <span role="status" className="sr-only">{label}</span>}<Skeleton className="h-9 w-full" /></td></tr>
    ));
  }
  return <tr><td colSpan={colSpan} className="empty-state p-0!">{error ? <ErrorState message={error} onRetry={onRetry} /> : <EmptyState icon={InboxIcon} title={emptyTitle} description={emptyDescription} />}</td></tr>;
}
