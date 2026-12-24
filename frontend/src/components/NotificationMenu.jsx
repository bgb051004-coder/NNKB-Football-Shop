import { useCallback, useEffect, useState } from 'react';
import { BellIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  listAdminNotifications,
  listCustomerNotifications,
  markAdminNotificationRead,
  markAdminNotificationsRead,
  markCustomerNotificationRead,
  markCustomerNotificationsRead,
} from '../services/api';
import { formatDate } from '../utils/format';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import { ListSkeleton } from './Skeletons';

const SOURCES = {
  CUSTOMER: { list: listCustomerNotifications, markRead: markCustomerNotificationRead, markAllRead: markCustomerNotificationsRead },
  ADMIN: { list: listAdminNotifications, markRead: markAdminNotificationRead, markAllRead: markAdminNotificationsRead },
};

/** Chuông thông báo dùng chung cho cửa hàng và trang quản trị. */
export default function NotificationMenu({ role = 'CUSTOMER' }) {
  const source = SOURCES[role];
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await source.list({ page: 1, limit: 5 });
      setItems(result.items || []);
      setUnreadCount(result.unreadCount || 0);
    } catch (requestError) {
      setError(requestError.message || 'Không thể tải thông báo.');
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadNotifications(), 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  async function markRead(notification) {
    if (notification.isRead || busyId) return;
    setBusyId(notification.id);
    try {
      await source.markRead(notification.id);
      setItems((current) => current.map((item) => item.id === notification.id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(requestError.message || 'Không thể cập nhật trạng thái thông báo.');
    } finally {
      setBusyId('');
    }
  }

  async function markAllRead() {
    if (!unreadCount || busyId) return;
    setBusyId('all');
    try {
      await source.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(requestError.message || 'Không thể đánh dấu đã đọc.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <DropdownMenu onOpenChange={(open) => { if (open) loadNotifications(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="relative" aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}>
          <BellIcon className="size-5" aria-hidden="true" />
          {unreadCount > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-xs leading-none font-semibold text-brand-foreground">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))]">
        <DropdownMenuLabel className="text-base font-semibold">Thông báo</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {error && <ErrorState inline message={error} onRetry={loadNotifications} className="m-1" />}
        {loading && items.length === 0 && <ListSkeleton rows={2} label="Đang tải thông báo…" className="p-1" />}
        {!loading && !error && items.length === 0 && <EmptyState title="Bạn chưa có thông báo nào" className="py-8" />}
        {items.map((item) => (
          <DropdownMenuItem key={item.id} className="items-start gap-3 py-2.5" disabled={busyId !== ''} onSelect={(event) => { event.preventDefault(); markRead(item); }}>
            <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', item.isRead ? 'bg-transparent' : 'bg-brand')} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn('text-sm', !item.isRead && 'font-semibold')}>{item.title}{!item.isRead && <span className="sr-only"> (chưa đọc)</span>}</span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{item.content}</span>
              <time className="text-xs text-muted-foreground" dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
            </span>
          </DropdownMenuItem>
        ))}
        {unreadCount > 0 && <><DropdownMenuSeparator /><DropdownMenuItem className="justify-center font-medium" disabled={busyId !== ''} onSelect={(event) => { event.preventDefault(); markAllRead(); }}>Đánh dấu tất cả đã đọc</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
