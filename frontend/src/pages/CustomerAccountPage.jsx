import { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPinIcon, PackageIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { ListSkeleton } from '../components/Skeletons';
import {
  cancelCustomerOrder,
  createCustomerAddress,
  deleteCustomerAddress,
  getCustomerOrder,
  getCustomerOrderStatusHistory,
  getCustomerProfile,
  listCustomerAddresses,
  listCustomerOrders,
  updateCustomerAddress,
  updateCustomerProfile,
} from '../services/api';

const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));
const dateTime = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
const statusText = {
  PENDING_CONFIRMATION: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', REJECTED: 'Bị từ chối',
  CANCELLED: 'Đã hủy', SHIPPING: 'Đang giao', DELIVERED: 'Đã giao',
};
const statusClass = {
  PENDING_CONFIRMATION: 'pending', CONFIRMED: 'confirmed', REJECTED: 'cancelled',
  CANCELLED: 'cancelled', SHIPPING: 'shipping', DELIVERED: 'delivered',
};
const blankAddress = { recipientName: '', recipientPhone: '', province: '', ward: '', detailAddress: '', isDefault: false };

function AccountField({ label, value, onChange, type = 'text', required = false, placeholder = '', error = '', inputMode }) {
  return <label className="account-field"><span>{label}</span><input className={'form-control' + (error ? ' is-invalid' : '')} type={type} value={value} onChange={onChange} required={required} placeholder={placeholder} inputMode={inputMode} aria-invalid={Boolean(error)} />{error && <small className="account-field-error" role="alert">{error}</small>}</label>;
}

export default function CustomerAccountPage({ account, signOut }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [orderFilter, setOrderFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderHistory, setOrderHistory] = useState([]);
  const [profileDraft, setProfileDraft] = useState({ fullName: '', phone: '' });
  const [profilePhoneError, setProfilePhoneError] = useState('');
  const [addressPhoneError, setAddressPhoneError] = useState('');
  const [addressDraft, setAddressDraft] = useState(blankAddress);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAccountData = useCallback(async () => {
    try {
      const [profileResult, addressResult] = await Promise.all([getCustomerProfile(), listCustomerAddresses()]);
      setProfile(profileResult.customer);
      setProfileDraft({ fullName: profileResult.customer.fullName || '', phone: profileResult.customer.phone || '' });
      setAddresses(addressResult.addresses || []);
    } catch (e) { setError(e.message || 'Không thể tải thông tin tài khoản.'); }
    finally { setLoading(false); }
  }, []);

  const loadOrders = useCallback(async (page = 1, status = orderFilter) => {
    setOrdersLoading(true); setError('');
    try {
      const result = await listCustomerOrders({ page, limit: 8, ...(status ? { status } : {}) });
      setOrders(result.items || []);
      setPagination(result.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch (e) { setError(e.message || 'Không thể tải lịch sử đơn hàng.'); }
    finally { setOrdersLoading(false); }
  }, [orderFilter]);

  useEffect(() => { const timer = window.setTimeout(() => loadAccountData(), 0); return () => window.clearTimeout(timer); }, [loadAccountData]);

  async function handleLogout() {
    try { await signOut(); navigate('/home', { replace: true }); }
    catch (e) { setError(e.message || 'Không thể đăng xuất.'); }
  }

  function validatePhone(value, required = false) {
    const phone = String(value || '').trim();
    if (!phone && !required) return '';
    if (!/^0\d{9}$/.test(phone)) return 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0 (ví dụ: 0912345678).';
    return '';
  }

  async function saveProfile(event) {
    event.preventDefault();
    const phoneError = validatePhone(profileDraft.phone);
    setProfilePhoneError(phoneError);
    if (phoneError) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const result = await updateCustomerProfile({ fullName: profileDraft.fullName.trim(), phone: profileDraft.phone.trim() || null });
      setProfile(result.customer);
      setProfileDraft({ fullName: result.customer.fullName || '', phone: result.customer.phone || '' });
      setNotice('Thông tin cá nhân đã được cập nhật.');
    } catch (e) { setError(e.message || 'Không thể cập nhật thông tin.'); }
    finally { setSaving(false); }
  }

  function startAddAddress() {
    setEditingAddressId(null); setAddressDraft({ ...blankAddress, recipientName: profile?.fullName || '', recipientPhone: profile?.phone || '' });
    setAddressPhoneError(''); setShowAddressForm(true); setError(''); setNotice('');
  }
  function startEditAddress(address) {
    setEditingAddressId(address.id);
    setAddressDraft({ recipientName: address.recipientName, recipientPhone: address.recipientPhone, province: address.province, ward: address.ward, detailAddress: address.detailAddress, isDefault: address.isDefault });
    setAddressPhoneError(''); setShowAddressForm(true); setError(''); setNotice('');
  }
  async function saveAddress(event) {
    event.preventDefault();
    const phoneError = validatePhone(addressDraft.recipientPhone, true);
    setAddressPhoneError(phoneError);
    if (phoneError) return;
    setSaving(true); setError(''); setNotice('');
    try {
      if (editingAddressId) await updateCustomerAddress(editingAddressId, addressDraft);
      else await createCustomerAddress(addressDraft);
      const result = await listCustomerAddresses();
      setAddresses(result.addresses || []);
      setShowAddressForm(false); setEditingAddressId(null); setNotice(editingAddressId ? 'Địa chỉ đã được cập nhật.' : 'Đã thêm địa chỉ giao hàng.');
    } catch (e) { setError(e.message || 'Không thể lưu địa chỉ.'); }
    finally { setSaving(false); }
  }
  async function removeAddress(address) {
    if (!window.confirm('Bạn có chắc muốn xóa địa chỉ này?')) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await deleteCustomerAddress(address.id);
      const result = await listCustomerAddresses(); setAddresses(result.addresses || []);
      setNotice('Địa chỉ đã được xóa.');
    } catch (e) { setError(e.message || 'Không thể xóa địa chỉ.'); }
    finally { setSaving(false); }
  }

  async function openOrder(order) {
    setSelectedOrder({ loading: true, order });
    setCancelReason(''); setError('');
    try {
      const [detail, history] = await Promise.all([getCustomerOrder(order.id), getCustomerOrderStatusHistory(order.id)]);
      setSelectedOrder({ loading: false, order: detail.order });
      setOrderHistory(history.history || []);
    } catch (e) { setSelectedOrder(null); setError(e.message || 'Không thể tải chi tiết đơn hàng.'); }
  }
  async function submitCancelOrder(event) {
    event.preventDefault();
    if (!selectedOrder?.order?.id || !cancelReason.trim()) return;
    if (!window.confirm('Xác nhận hủy đơn hàng ' + selectedOrder.order.orderCode + '?')) return;
    setSaving(true); setError('');
    try {
      await cancelCustomerOrder(selectedOrder.order.id, cancelReason.trim());
      setNotice('Đơn hàng đã được hủy.');
      await loadOrders(pagination.page, orderFilter);
      await openOrder({ id: selectedOrder.order.id, orderCode: selectedOrder.order.orderCode });
    } catch (e) { setError(e.message || 'Không thể hủy đơn hàng.'); }
    finally { setSaving(false); }
  }

  const orderCount = pagination.totalItems || 0;
  const initials = (profile?.fullName || account?.fullName || account?.email || '12').trim().slice(0, 1).toUpperCase();
  const tabs = useMemo(() => [
    { id: 'profile', number: '01', label: 'Thông tin cá nhân' },
    { id: 'addresses', number: '02', label: 'Địa chỉ giao hàng' },
    { id: 'orders', number: '03', label: 'Đơn hàng của tôi' },
  ], []);

  const loadFailed = !loading && !profile;
  const ordersFailed = tab === 'orders' && !ordersLoading && Boolean(error) && orders.length === 0;

  return <main className="customer-account-page">
    <div className="account-page-top"><div><span className="section-kicker">12SPORT / MEMBER AREA</span><h1>TÀI KHOẢN<br/><em>CỦA BẠN.</em></h1></div><Link to="/shop" className="account-back-shop">TIẾP TỤC MUA SẮM ↗</Link></div>
    <section className="account-hero">
      <div className="account-avatar">{initials}</div>
      <div className="account-hero-copy"><span>THÀNH VIÊN 12SPORT</span><h2>{profile?.fullName || account?.fullName || 'Xin chào!'}</h2><p>{profile?.email || account?.email}</p></div>
      <div className="account-member-since"><span>ĐỒNG HÀNH TỪ</span><strong>{profile?.createdAt ? new Date(profile.createdAt).getFullYear() : '12SPORT'}</strong></div>
    </section>
    <div className="account-layout">
      <aside className="account-sidebar">
        <span className="account-sidebar-label">QUẢN LÝ TÀI KHOẢN</span>
        {tabs.map((item) => <button key={item.id} type="button" className={'account-tab ' + (tab === item.id ? 'active' : '')} onClick={() => { setTab(item.id); setError(''); setNotice(''); setSelectedOrder(null); if (item.id === 'orders') loadOrders(1, orderFilter); }}><span>{item.number}</span>{item.label}<b>↗</b></button>)}
        <div className="account-sidebar-bottom"><Link to="/cart">GIỎ HÀNG ↗</Link><button type="button" onClick={handleLogout}>ĐĂNG XUẤT <span>↗</span></button></div>
      </aside>
      <section className="account-main">
        {error && !loadFailed && !ordersFailed && <ErrorState inline message={error} className="mb-6" />}
        {notice && <div className="account-feedback success" role="status">{notice}</div>}
        {loading ? <ListSkeleton label="Đang tải thông tin tài khoản…" /> : loadFailed ? <ErrorState title="Không tải được thông tin tài khoản" message={error} onRetry={() => { setError(''); setLoading(true); loadAccountData(); }} /> : <>
          {tab === 'profile' && <div className="account-section">
            <div className="account-section-heading"><div><span className="section-kicker">YOUR DETAILS</span><h2>THÔNG TIN CÁ NHÂN</h2></div><span className="account-section-index">01 / 03</span></div>
            <p className="account-section-intro">Cập nhật thông tin liên hệ để 12SPORT hỗ trợ bạn tốt hơn trong mỗi đơn hàng.</p>
            <form className="account-form-grid" onSubmit={saveProfile}>
              <AccountField label="HỌ VÀ TÊN" value={profileDraft.fullName} onChange={(e) => setProfileDraft((v) => ({ ...v, fullName: e.target.value }))} required placeholder="Tên người nhận"/>
              <AccountField label="SỐ ĐIỆN THOẠI" value={profileDraft.phone} onChange={(e) => { setProfileDraft((v) => ({ ...v, phone: e.target.value })); if (profilePhoneError) setProfilePhoneError(validatePhone(e.target.value)); }} placeholder="0912345678" error={profilePhoneError} inputMode="numeric"/>
              <label className="account-field full"><span>ĐỊA CHỈ EMAIL</span><input className="form-control" value={profile?.email || ''} disabled/><small>Email đăng nhập hiện chưa hỗ trợ thay đổi.</small></label>
              <div className="account-form-actions"><button className="account-primary-button" type="submit" disabled={saving}>{saving ? 'ĐANG LƯU…' : 'LƯU THAY ĐỔI'} <span>↗</span></button></div>
            </form>
            <div className="account-info-note"><strong>LƯU Ý</strong><p>Thông tin cá nhân không thay thế địa chỉ nhận hàng. Bạn có thể lưu tối đa 5 địa chỉ giao hàng riêng biệt ở mục Địa chỉ giao hàng.</p></div>
          </div>}
          {tab === 'addresses' && <div className="account-section">
            <div className="account-section-heading"><div><span className="section-kicker">DELIVERY DESTINATIONS</span><h2>ĐỊA CHỈ GIAO HÀNG</h2></div><span className="account-section-index">{addresses.length} / 05</span></div>
            <div className="account-address-toolbar"><p>Lưu tối đa 5 địa chỉ để thuận tiện hơn khi đặt hàng.</p><button type="button" className="account-outline-button" onClick={startAddAddress} disabled={addresses.length >= 5 || saving}>+ THÊM ĐỊA CHỈ</button></div>
            {showAddressForm && <form className="account-address-form" onSubmit={saveAddress}>
              <div className="account-section-heading compact"><h3>{editingAddressId ? 'CHỈNH SỬA ĐỊA CHỈ' : 'ĐỊA CHỈ MỚI'}</h3><button type="button" onClick={() => setShowAddressForm(false)}>ĐÓNG ×</button></div>
              <div className="account-form-grid">
                <AccountField label="TÊN NGƯỜI NHẬN" value={addressDraft.recipientName} onChange={(e) => setAddressDraft((v) => ({ ...v, recipientName: e.target.value }))} required/>
                <AccountField label="SỐ ĐIỆN THOẠI" value={addressDraft.recipientPhone} onChange={(e) => { setAddressDraft((v) => ({ ...v, recipientPhone: e.target.value })); if (addressPhoneError) setAddressPhoneError(validatePhone(e.target.value, true)); }} required placeholder="0912345678" error={addressPhoneError} inputMode="numeric"/>
                <AccountField label="TỈNH / THÀNH PHỐ" value={addressDraft.province} onChange={(e) => setAddressDraft((v) => ({ ...v, province: e.target.value }))} required/>
                <AccountField label="PHƯỜNG / XÃ" value={addressDraft.ward} onChange={(e) => setAddressDraft((v) => ({ ...v, ward: e.target.value }))} required/>
                <AccountField label="ĐỊA CHỈ CHI TIẾT" value={addressDraft.detailAddress} onChange={(e) => setAddressDraft((v) => ({ ...v, detailAddress: e.target.value }))} required placeholder="Số nhà, tên đường…"/>
              </div>
              <label className="account-default-check"><input type="checkbox" checked={addressDraft.isDefault} onChange={(e) => setAddressDraft((v) => ({ ...v, isDefault: e.target.checked }))}/> Đặt làm địa chỉ mặc định</label>
              <div className="account-form-actions"><button className="account-primary-button" type="submit" disabled={saving}>{saving ? 'ĐANG LƯU…' : 'LƯU ĐỊA CHỈ'} <span>↗</span></button><button type="button" className="account-cancel-button" onClick={() => setShowAddressForm(false)}>HỦY</button></div>
            </form>}
            {addresses.length === 0 ? <EmptyState icon={MapPinIcon} title="Bạn chưa lưu địa chỉ" description="Thêm địa chỉ nhận hàng để dùng khi đặt hàng." /> : <div className="account-address-list">{addresses.map((address) => <article className="account-address-card" key={address.id}>
              <div className="account-address-card-top"><strong>{address.recipientName}</strong>{address.isDefault && <span>ĐỊA CHỈ MẶC ĐỊNH</span>}</div>
              <p>{address.recipientPhone}</p><p>{address.detailAddress}, {address.ward}, {address.province}</p>
              <div className="account-address-actions"><button type="button" onClick={() => startEditAddress(address)}>CHỈNH SỬA</button><button type="button" onClick={() => removeAddress(address)} disabled={saving}>XÓA</button></div>
            </article>)}</div>}
          </div>}
          {tab === 'orders' && <div className="account-section">
            <div className="account-section-heading"><div><span className="section-kicker">YOUR PURCHASES</span><h2>ĐƠN HÀNG CỦA TÔI</h2></div><span className="account-section-index">{orderCount} ĐƠN</span></div>
            <div className="account-orders-toolbar"><p>Theo dõi trạng thái và thông tin các đơn hàng của bạn.</p><select className="form-select" value={orderFilter} onChange={(e) => { setOrderFilter(e.target.value); loadOrders(1, e.target.value); }}><option value="">Tất cả trạng thái</option><option value="PENDING_CONFIRMATION">Chờ xác nhận</option><option value="CONFIRMED">Đã xác nhận</option><option value="SHIPPING">Đang giao</option><option value="DELIVERED">Đã giao</option><option value="REJECTED">Bị từ chối</option><option value="CANCELLED">Đã hủy</option></select></div>
            {ordersLoading ? <ListSkeleton label="Đang tải đơn hàng…" /> : ordersFailed ? <ErrorState title="Không tải được đơn hàng" message={error} onRetry={() => loadOrders(1, orderFilter)} /> : orders.length === 0 ? <EmptyState icon={PackageIcon} title="Chưa có đơn hàng nào" description="Đơn hàng của bạn sẽ xuất hiện ở đây sau khi đặt."><Button asChild><Link to="/shop">Xem cửa hàng</Link></Button></EmptyState> : <div className="account-order-list">{orders.map((order) => <article className="account-order-row" key={order.id}>
              <div><span className="account-order-code">{order.orderCode}</span><small>{dateTime(order.createdAt)}</small></div><div><span className={'account-status ' + (statusClass[order.status] || '')}>{statusText[order.status] || order.status}</span><small>{order.itemCount} sản phẩm · COD</small></div><strong>{money(order.totalAmount)}</strong><button type="button" onClick={() => openOrder(order)}>CHI TIẾT ↗</button>
            </article>)}</div>}
            {pagination.totalPages > 1 && <div className="account-pagination"><button type="button" disabled={pagination.page <= 1 || ordersLoading} onClick={() => loadOrders(pagination.page - 1)}>← TRƯỚC</button><span>{pagination.page} / {pagination.totalPages}</span><button type="button" disabled={pagination.page >= pagination.totalPages || ordersLoading} onClick={() => loadOrders(pagination.page + 1)}>SAU →</button></div>}
          </div>}
        </>}
      </section>
    </div>
    {selectedOrder && <div className="account-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedOrder(null); }}>
      <section className="account-order-modal" role="dialog" aria-modal="true" aria-label="Chi tiết đơn hàng">
        <div className="account-modal-heading"><div><span className="section-kicker">ORDER DETAILS</span><h2>{selectedOrder.order.orderCode}</h2></div><button type="button" onClick={() => setSelectedOrder(null)}>×</button></div>
        {selectedOrder.loading ? <ListSkeleton rows={2} label="Đang tải chi tiết đơn hàng…" /> : <>
          <div className="account-order-meta"><span className={'account-status ' + (statusClass[selectedOrder.order.status] || '')}>{statusText[selectedOrder.order.status] || selectedOrder.order.status}</span><span>{dateTime(selectedOrder.order.createdAt)}</span><span>Thanh toán khi nhận hàng (COD)</span></div>
          <div className="account-order-lines">{(selectedOrder.order.orderItems || []).map((item) => <div key={item.id}><div><strong>{item.productNameSnapshot}</strong><small>{item.productCodeSnapshot} · {item.sizeSnapshot} · SL {item.quantity}</small></div><b>{money(item.lineTotal)}</b></div>)}</div>
          <div className="account-order-totals"><p><span>Tạm tính</span><strong>{money(selectedOrder.order.subtotal)}</strong></p><p><span>Giảm giá</span><strong>−{money(selectedOrder.order.discountAmount)}</strong></p><p><span>Phí vận chuyển</span><strong>{money(selectedOrder.order.shippingFee)}</strong></p><p className="grand"><span>TỔNG THANH TOÁN</span><strong>{money(selectedOrder.order.totalAmount)}</strong></p></div>
          <div className="account-order-history"><h3>TIẾN TRÌNH ĐƠN HÀNG</h3>{orderHistory.map((item, index) => <div key={index}><span className="history-dot"/><p><strong>{statusText[item.newStatus] || item.newStatus}</strong><small>{dateTime(item.createdAt)}{item.reason ? ' · ' + item.reason : ''}</small></p></div>)}</div>
          {selectedOrder.order.canCancel && <form className="account-cancel-order" onSubmit={submitCancelOrder}><label>LÝ DO HỦY ĐƠN<textarea className="form-control" rows="2" maxLength="1000" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} required placeholder="Nhập lý do hủy đơn hàng…"/></label><button className="account-danger-button" type="submit" disabled={saving || !cancelReason.trim()}>{saving ? 'ĐANG XỬ LÝ…' : 'HỦY ĐƠN HÀNG'}</button></form>}
        </>}
      </section>
    </div>}
  </main>;
}
