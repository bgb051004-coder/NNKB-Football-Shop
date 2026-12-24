import { useCallback, useEffect, useState } from 'react';
import {
  listCustomerNotifications,
  markCustomerNotificationRead,
  markCustomerNotificationsRead,
} from '../services/api';

export default function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listCustomerNotifications({ page: 1, limit: 5 });
      setItems(result.items || []);
      setUnreadCount(result.unreadCount || 0);
    } catch (requestError) {
      setError(requestError.message || 'Không thể tải thông báo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadNotifications(), 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  async function markRead(notification) {
    if (notification.isRead || busyId) return;
    setBusyId(notification.id);
    try {
      await markCustomerNotificationRead(notification.id);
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
      await markCustomerNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(requestError.message || 'Không thể đánh dấu đã đọc.');
    } finally {
      setBusyId('');
    }
  }

  return <div className="notification-menu">
    <button className="header-notification-button" type="button" onClick={() => { const nextOpen = !open; setOpen(nextOpen); if (nextOpen) loadNotifications(); }} aria-expanded={open} aria-haspopup="dialog">
      Thông báo
      {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    {open && <section className="notification-popover" role="dialog" aria-label="Thông báo của bạn">
      <div className="notification-popover-heading"><strong>THÔNG BÁO</strong><button type="button" onClick={() => setOpen(false)} aria-label="Đóng thông báo">×</button></div>
      {unreadCount > 0 && <button className="notification-mark-all" type="button" onClick={markAllRead} disabled={busyId !== ''}>ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC</button>}
      {error && <p className="notification-error" role="alert">{error}</p>}
      {loading ? <p className="notification-empty">ĐANG TẢI THÔNG BÁO…</p>
        : items.length === 0 ? <p className="notification-empty">Bạn chưa có thông báo nào.</p>
          : <div className="notification-list">{items.map((item) => <button className={'notification-item' + (item.isRead ? '' : ' is-unread')} type="button" key={item.id} onClick={() => markRead(item)} disabled={busyId !== ''}>
            <span className="notification-item-title">{item.title}</span>
            <span className="notification-item-content">{item.content}</span>
            <time>{new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.createdAt))}</time>
          </button>)}</div>}
      <button className="notification-refresh" type="button" onClick={loadNotifications} disabled={loading}>LÀM MỚI</button>
    </section>}
  </div>;
}
