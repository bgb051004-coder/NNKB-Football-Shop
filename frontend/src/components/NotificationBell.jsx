import { useState } from 'react';
import { BellIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ListSkeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useLoad } from '../hooks/use-load';
import {
  listAdminNotifications,
  listCustomerNotifications,
  markAdminNotificationRead,
  markAdminNotificationsRead,
  markCustomerNotificationRead,
  markCustomerNotificationsRead,
} from '../services/api';
import { formatDate } from '../utils/format';

const SOURCES = {
  CUSTOMER: { list: listCustomerNotifications, markRead: markCustomerNotificationRead, markAllRead: markCustomerNotificationsRead },
  ADMIN: { list: listAdminNotifications, markRead: markAdminNotificationRead, markAllRead: markAdminNotificationsRead },
};

/** Chuông thông báo dùng chung cho cửa hàng và trang quản trị. */
export default function NotificationBell({ role }) {
  const source = SOURCES[role];
  const { data, error, loading, reload, setData } = useLoad('notifications', (signal) => source.list({ page: 1, limit: 5 }, { signal }));
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const items = data?.items || [];
  const unread = data?.unreadCount || 0;

  async function run(action, apply) {
    setBusy(true);
    setActionError('');
    try {
      await action();
      setData(apply);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  function markRead(notification) {
    if (notification.isRead || busy) return;
    run(() => source.markRead(notification.id), (current) => ({ ...current, unreadCount: Math.max(0, current.unreadCount - 1), items: current.items.map((item) => item.id === notification.id ? { ...item, isRead: true } : item) }));
  }
  function markAllRead() {
    run(() => source.markAllRead(), (current) => ({ ...current, unreadCount: 0, items: current.items.map((item) => ({ ...item, isRead: true })) }));
  }

  return (
    <DropdownMenu onOpenChange={(open) => { if (open) reload(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="relative" aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}>
          <BellIcon className="size-5" aria-hidden="true" />
          {unread > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-xs leading-none text-brand-foreground tabular-nums">{unread > 99 ? '99+' : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(24rem,calc(100vw-1rem))]">
        <DropdownMenuLabel className="text-base">Thông báo</DropdownMenuLabel>
        {(error || actionError) && <Alert onRetry={reload} className="m-2">{error || actionError}</Alert>}
        {loading && items.length === 0 && <ListSkeleton rows={2} label="Đang tải thông báo…" className="px-3" />}
        {!loading && !error && items.length === 0 && <p className="px-3 pt-1 pb-6 text-sm text-muted-foreground">Chưa có thông báo nào.</p>}
        {items.map((item) => (
          <DropdownMenuItem key={item.id} className="items-start border-t py-3" disabled={busy} onSelect={(event) => { event.preventDefault(); markRead(item); }}>
            <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', !item.isRead && 'bg-brand')} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className={cn(!item.isRead && 'font-semibold')}>{item.title}{!item.isRead && <span className="sr-only"> (chưa đọc)</span>}</span>
              <span className="line-clamp-2 text-muted-foreground">{item.content}</span>
              <time className="text-xs text-muted-foreground" dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
            </span>
          </DropdownMenuItem>
        ))}
        {unread > 0 && <><DropdownMenuSeparator /><DropdownMenuItem className="justify-center font-semibold" disabled={busy} onSelect={(event) => { event.preventDefault(); markAllRead(); }}>Đánh dấu tất cả đã đọc</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
