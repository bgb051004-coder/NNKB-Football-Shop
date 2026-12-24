import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import { getAdminOrder, listAdminOrders, performAdminOrderAction } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/format';

const ORDER_STATUS_LABELS = { PENDING_CONFIRMATION: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy', SHIPPING: 'Đang giao', DELIVERED: 'Đã giao' };

const PAYMENT_STATUS_LABELS = { UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán' };

const ORDER_ACTIONS = {
  confirm: { label: 'Xác nhận đơn', endpoint: 'confirm', reason: false },
  reject: { label: 'Từ chối đơn', endpoint: 'reject', reason: true },
  ship: { label: 'Bàn giao vận chuyển', endpoint: 'ship', reason: false },
  deliver: { label: 'Xác nhận đã giao', endpoint: 'deliver', reason: false },
  failure: { label: 'Ghi nhận giao thất bại', endpoint: 'delivery-failures', reason: true },
  cancel: { label: 'Hủy đơn', endpoint: 'cancel', reason: true },
  payment: { label: 'Xác nhận đã thu COD', endpoint: 'confirm-payment', reason: false },
};

function orderStatusClass(status) {
  if (status === 'DELIVERED' || status === 'CONFIRMED') return 'is-active';
  if (status === 'REJECTED' || status === 'CANCELLED') return 'is-inactive';
  return 'is-warning';
}

function AdminOrdersWorkspace({ account, onLogout }) {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [actionDraft, setActionDraft] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrders = useCallback(async (signal) => {
    setLoading(true); setError('');
    try {
      const data = await listAdminOrders({
        page, limit: 10, keyword: keyword.trim(), status, paymentStatus,
        dateFrom: dateFrom ? new Date(dateFrom + 'T00:00:00.000Z').toISOString() : '',
        dateTo: dateTo ? new Date(dateTo + 'T23:59:59.999Z').toISOString() : '',
        sortBy, sortOrder,
      }, { signal });
      setResult(data);
    } catch (loadError) {
      if (loadError.name !== 'AbortError') setError(loadError.message);
    } finally {
      if (!signal?.aborted) { setLoading(false); refreshLockRef.current = false; }
    }
  }, [page, keyword, status, paymentStatus, dateFrom, dateTo, sortBy, sortOrder]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadOrders(controller.signal), 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadOrders, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true; setLoading(true); setRefreshKey(value => value + 1);
  }

  async function openOrder(orderId) {
    setSelectedOrder(null); setDetailError(''); setDetailLoading(true);
    try { const data = await getAdminOrder(orderId); setSelectedOrder(data.order); }
    catch (loadError) { setDetailError(loadError.message); }
    finally { setDetailLoading(false); }
  }

  function openAction(key) {
    setActionDraft({ key, orderId: selectedOrder.id }); setActionReason(''); setActionError('');
  }

  async function submitAction(event) {
    event.preventDefault();
    if (!actionDraft) return;
    const action = ORDER_ACTIONS[actionDraft.key];
    if (action.reason && !actionReason.trim()) { setActionError('Vui lòng nhập lý do xử lý.'); return; }
    setActionBusy(true); setActionError('');
    try {
      await performAdminOrderAction(actionDraft.orderId, action.endpoint, action.reason ? { reason: actionReason.trim() } : undefined);
      const id = actionDraft.orderId;
      setActionDraft(null); setActionReason('');
      await openOrder(id);
      setRefreshKey(value => value + 1);
    } catch (actionErrorValue) { setActionError(actionErrorValue.message); }
    finally { setActionBusy(false); }
  }

  const pagination = result.pagination;
  const order = selectedOrder;
  const failures = order?.deliveryFailures || [];
  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Đơn hàng</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">ORDER / FULFILLMENT</p><h1>Quản lý đơn hàng</h1><p className="muted">Theo dõi đơn đặt hàng, xử lý giao vận và xác nhận thanh toán COD.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /></div></div>
          <div className="summary-strip orders-summary">
            <div><span>TỔNG ĐƠN PHÙ HỢP</span><strong>{pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Theo bộ lọc hiện tại</small></div>
            <div><span>TRANG HIỆN TẠI</span><strong>{page} <i>/ {Math.max(pagination.totalPages, 1)}</i></strong><small>10 đơn hàng mỗi trang</small></div>
            <div><span>ĐANG HIỂN THỊ</span><strong>{result.items.length}</strong><small>Đơn hàng trên trang này</small></div>
          </div>
          <section className="table-panel">
            <div className="toolbar orders-toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={event => { setKeyword(event.target.value); setPage(1); }} placeholder="Mã đơn, tên, email hoặc SĐT khách…" aria-label="Tìm kiếm đơn hàng" /></div>
              <select className="form-select filter-select" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }} aria-label="Lọc trạng thái đơn"><option value="">Mọi trạng thái đơn</option>{Object.entries(ORDER_STATUS_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
              <select className="form-select filter-select" value={paymentStatus} onChange={event => { setPaymentStatus(event.target.value); setPage(1); }} aria-label="Lọc thanh toán"><option value="">Mọi trạng thái thanh toán</option><option value="UNPAID">Chưa thanh toán</option><option value="PAID">Đã thanh toán</option></select>
              <select className="form-select filter-select" value={sortBy} onChange={event => setSortBy(event.target.value)} aria-label="Sắp xếp đơn hàng"><option value="createdAt">Ngày đặt</option><option value="totalAmount">Giá trị đơn</option><option value="orderCode">Mã đơn</option></select>
              <button className="btn btn-light border" type="button" onClick={() => setSortOrder(value => value === 'asc' ? 'desc' : 'asc')} aria-label="Đổi chiều sắp xếp">{sortOrder === 'asc' ? '↑' : '↓'}</button>
              <label className="orders-date-filter"><span>Từ</span><input className="form-control" type="date" value={dateFrom} max={dateTo || undefined} onChange={event => { setDateFrom(event.target.value); setPage(1); }} /></label>
              <label className="orders-date-filter"><span>Đến</span><input className="form-control" type="date" value={dateTo} min={dateFrom || undefined} onChange={event => { setDateTo(event.target.value); setPage(1); }} /></label>
            </div>
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày đặt</th><th>Trạng thái</th><th>Thanh toán</th><th className="text-end">Tổng tiền</th><th className="text-end">Chi tiết</th></tr></thead><tbody>
              {loading && result.items.length === 0 && <tr><td colSpan="7" className="empty-state">Đang tải đơn hàng…</td></tr>}
              {!loading && result.items.length === 0 && <tr><td colSpan="7" className="empty-state">Không tìm thấy đơn hàng phù hợp.</td></tr>}
              {result.items.map(item => <tr key={item.id}><td><strong className="code-text">{item.orderCode}</strong></td><td><span className="product-name">{item.customer.fullName}</span><small className="order-subline">{item.customer.email || item.customer.phone || '—'}</small></td><td>{formatDate(item.createdAt)}</td><td><span className={'status-pill ' + orderStatusClass(item.status)}>{ORDER_STATUS_LABELS[item.status] || item.status}</span></td><td><span className={'status-pill ' + (item.paymentStatus === 'PAID' ? 'is-active' : 'is-warning')}>{PAYMENT_STATUS_LABELS[item.paymentStatus] || item.paymentStatus}</span></td><td className="text-end"><strong className="order-money">{formatPrice(item.totalAmount)}</strong></td><td className="text-end"><button className="btn btn-sm btn-outline-secondary order-detail-button" type="button" onClick={() => openOrder(item.id)}>Xem đơn</button></td></tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {pagination.totalItems} đơn hàng</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage(value => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage(value => value + 1)}>Sau</button></div></footer>
          </section>
        </section>
      </main>
      {(detailLoading || detailError || order) && <div className="modal-backdrop-custom order-overlay" role="presentation" onClick={() => !actionBusy && (setSelectedOrder(null), setDetailError(''))}><section className="order-dialog" role="dialog" aria-modal="true" aria-labelledby="order-detail-title" onClick={event => event.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">ORDER DETAIL</span><h2 id="order-detail-title">{order ? order.orderCode : 'Chi tiết đơn hàng'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={actionBusy} onClick={() => { setSelectedOrder(null); setDetailError(''); }} /></div>
        {detailLoading && <div className="dashboard-loading">Đang tải chi tiết đơn hàng…</div>}
        {detailError && <div className="alert alert-danger" role="alert">{detailError}</div>}
        {order && <>
          <div className="order-detail-badges"><span className={'status-pill ' + orderStatusClass(order.status)}>{ORDER_STATUS_LABELS[order.status] || order.status}</span><span className={'status-pill ' + (order.paymentStatus === 'PAID' ? 'is-active' : 'is-warning')}>{PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}</span><span className="order-detail-date">{formatDate(order.createdAt)}</span></div>
          <div className="order-detail-grid">
            <section><h3>NGƯỜI NHẬN</h3><strong>{order.recipientNameSnapshot}</strong><span>{order.recipientPhoneSnapshot}</span><span>{[order.detailAddressSnapshot,order.wardSnapshot,order.provinceSnapshot].filter(Boolean).join(', ')}</span></section>
            <section><h3>KHÁCH HÀNG</h3><strong>{order.customer?.fullName || '—'}</strong><span>{order.customer?.email || '—'}</span><span>{order.customer?.phone || '—'}</span></section>
          </div>
          <div className="order-detail-table-wrap"><table className="table product-table align-middle mb-0"><thead><tr><th>Sản phẩm</th><th>Size</th><th>SL</th><th className="text-end">Thành tiền</th></tr></thead><tbody>{order.orderItems.map(item => <tr key={item.id}><td><strong className="product-name">{item.productNameSnapshot}</strong><small className="order-subline">{item.productCodeSnapshot} · {item.shirtTypeSnapshot}</small></td><td>{item.sizeSnapshot}</td><td>{item.quantity}</td><td className="text-end">{formatPrice(item.lineTotal)}</td></tr>)}</tbody></table></div>
          <div className="order-totals"><div><span>Tạm tính</span><strong>{formatPrice(order.subtotal)}</strong></div>{Number(order.discountAmount) > 0 && <div><span>Giảm giá {order.couponCodeSnapshot ? '(' + order.couponCodeSnapshot + ')' : ''}</span><strong>−{formatPrice(order.discountAmount)}</strong></div>}<div><span>Phí vận chuyển</span><strong>{formatPrice(order.shippingFee)}</strong></div><div className="order-grand-total"><span>Tổng thanh toán</span><strong>{formatPrice(order.totalAmount)}</strong></div></div>
          {order.codPayment && <p className="order-payment-note">Đã xác nhận COD: {formatPrice(order.codPayment.amount)} · {formatDate(order.codPayment.paidAt)}</p>}
          <div className="order-history"><h3>LỊCH SỬ TRẠNG THÁI</h3>{order.statusHistories.length ? order.statusHistories.map(history => <div className="order-history-row" key={history.id}><span>{formatDate(history.createdAt)}</span><strong>{ORDER_STATUS_LABELS[history.newStatus] || history.newStatus}</strong><small>{history.changedByNameSnapshot || 'Hệ thống'}{history.reason ? ' · ' + history.reason : ''}</small></div>) : <p className="muted">Chưa có lịch sử trạng thái.</p>}</div>
          {failures.length > 0 && <div className="order-history"><h3>LỊCH SỬ GIAO THẤT BẠI ({failures.length}/3)</h3>{failures.map((failure,index) => <div className="order-history-row" key={failure.id}><span>{formatDate(failure.attemptedAt)}</span><strong>Lần {index + 1}</strong><small>{failure.reason}</small></div>)}</div>}
          <div className="order-actions">
            {order.status === 'PENDING_CONFIRMATION' && <><button type="button" className="btn btn-primary" onClick={() => openAction('confirm')}>Xác nhận đơn</button><button type="button" className="btn btn-outline-danger" onClick={() => openAction('reject')}>Từ chối</button></>}
            {order.status === 'CONFIRMED' && <button type="button" className="btn btn-primary" onClick={() => openAction('ship')}>Bàn giao vận chuyển</button>}
            {order.status === 'SHIPPING' && failures.length < 3 && <button type="button" className="btn btn-outline-warning" onClick={() => openAction('failure')}>Ghi nhận giao thất bại</button>}
            {order.status === 'SHIPPING' && failures.length === 3 && <button type="button" className="btn btn-outline-danger" onClick={() => openAction('cancel')}>Hủy đơn sau 3 lần giao thất bại</button>}
            {order.status === 'SHIPPING' && <button type="button" className="btn btn-primary" onClick={() => openAction('deliver')}>Xác nhận đã giao</button>}
            {order.status === 'DELIVERED' && order.paymentStatus === 'UNPAID' && <button type="button" className="btn btn-primary" onClick={() => openAction('payment')}>Xác nhận đã thu COD</button>}
          </div>
        </>}
      </section></div>}
      {actionDraft && <div className="modal-backdrop-custom order-action-overlay" role="presentation"><section className="catalog-dialog order-action-dialog" role="dialog" aria-modal="true" aria-labelledby="order-action-title"><div className="dialog-heading"><h2 id="order-action-title">{ORDER_ACTIONS[actionDraft.key].label}</h2></div><form onSubmit={submitAction}>{ORDER_ACTIONS[actionDraft.key].reason ? <><label htmlFor="order-action-reason">Lý do xử lý</label><textarea id="order-action-reason" className="form-control" rows="4" maxLength="1000" value={actionReason} onChange={event => setActionReason(event.target.value)} placeholder="Nhập lý do (tối đa 1.000 ký tự)…" required /></> : <p className="muted">Xác nhận thực hiện thao tác này cho đơn hàng {order?.orderCode}?</p>}{actionError && <div className="alert alert-danger mt-3" role="alert">{actionError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => !actionBusy && setActionDraft(null)} disabled={actionBusy}>Quay lại</button><button type="submit" className="btn btn-primary" disabled={actionBusy}>{actionBusy ? 'Đang xử lý…' : 'Xác nhận'}</button></div></form></section></div>}
    </div>
  );
}

export default function OrdersPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminOrdersWorkspace account={account} onLogout={handleLogout} />; }
