import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { getCurrentAccount, listAdminNotifications, markAdminNotificationRead, deleteAdminNotification, listCustomerNotifications, markCustomerNotificationRead, markCustomerNotificationsRead, getPublicProductById, getPublicProductTryOnAssets, listAdminTryOnAssets, getAdminProductTryOnAssets, replaceAdminProductTryOnAssets, addCustomerCartItem, getCustomerCart, updateCustomerCartItem, deleteCustomerCartItem, clearCustomerCart, syncCustomerCart, searchPublicProductsByImage, adjustAdminVariantStock, bulkDeleteAdminProducts, createAdminCatalogEntry, createAdminCoupon, createAdminProduct, exportAdminAuditLogs, exportAdminProducts, getAdminAuditLog, getAdminCoupon, getAdminCustomer, getAdminDashboard, getAdminOrder, getAdminProduct, getAdminProductImageHistory, getAdminSettings, clearAdminShippingFee, listPublicProducts, listPublicCatalog, importAdminProducts, listAdminAuditLogs, listAdminCatalog, listAdminCoupons, listAdminCustomerOrders, listAdminCustomers, listAdminInventory, listAdminInventoryAdjustments, listAdminOrders, listAdminProducts, login, logout, registerCustomer, performAdminOrderAction, resolveApiAssetUrl, retryAdminProductImageEmbedding, updateAdminCatalogEntry, updateAdminCatalogStatus, updateAdminCoupon, updateAdminCouponStatus, updateAdminCustomerStatus, updateAdminProduct, updateAdminProductStatus, updateAdminSettings, updateAdminVariantStatus, createAdminVariant, deleteAdminVariant } from './services/api';
import './App.css';
import { addGuestCartItem, clearGuestCart, getGuestCartSnapshot, readGuestCart, removeGuestCartItem, updateGuestCartItem } from './services/guest-cart';
import StoreFooter from './components/StoreFooter';

const CustomerAccountPage = lazy(() => import('./pages/CustomerAccountPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const LiveTryOnPrototype = lazy(() => import('./features/live-try-on/LiveTryOnPrototype'));

function emitCartUpdated() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('12sport:cart-updated'));
}

const DEFAULT_COLUMNS = [
  { key: 'productCode', label: 'Mã sản phẩm', visible: true },
  { key: 'name', label: 'Tên sản phẩm', visible: true },
  { key: 'category', label: 'Danh mục', visible: true },
  { key: 'team', label: 'Đội bóng', visible: true },
  { key: 'season', label: 'Mùa giải', visible: false },
  { key: 'shirtType', label: 'Loại áo', visible: true },
  { key: 'price', label: 'Giá bán', visible: true },
  { key: 'status', label: 'Trạng thái', visible: true },
  { key: 'updatedAt', label: 'Cập nhật', visible: false },
];
const COLUMN_STORAGE_KEY = 'nnkb.admin.products.columns';
const adminProductCache = new Map();
const adminDashboardCache = new Map();
function rememberAdminProductResult(key, value) {
  if (adminProductCache.size >= 20 && !adminProductCache.has(key)) {
    adminProductCache.delete(adminProductCache.keys().next().value);
  }
  adminProductCache.set(key, value);
}

function readColumns() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMN_STORAGE_KEY));
    if (Array.isArray(saved)) {
      const visibleKeys = new Set(saved);
      return DEFAULT_COLUMNS.map((column) => ({ ...column, visible: visibleKeys.has(column.key) }));
    }
  } catch {
    // Invalid local preferences are ignored.
  }
  return DEFAULT_COLUMNS;
}

function formatCompactNumber(value) {
  return new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0));
}

function formatPrice(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));
}

const VND_INPUT_STEP = 1000;
function isValidVndAmount(value) {
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 && amount % VND_INPUT_STEP === 0;
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—';
}

function CustomerRegisterPage({ onRegister, onClearError, busy, error }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!busy) submitLockRef.current = false;
  }, [busy]);

  const errorMessage = error ? String(error) : '';
  const normalizedError = errorMessage.toLocaleLowerCase('vi');
  const errorField = /email|e-mail|địa chỉ/.test(normalizedError) ? 'email'
    : /mật khẩu|password/.test(normalizedError) ? 'password'
      : /điện thoại|phone/.test(normalizedError) ? 'phone'
        : /họ tên|họ và tên|name/.test(normalizedError) ? 'fullName' : '';
  const displayFieldErrors = errorField
    ? { ...fieldErrors, [errorField]: errorMessage }
    : fieldErrors;
  const displayFormError = errorMessage && !errorField ? errorMessage : '';

  function updateField(field, value, setter) {
    setter(value);
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    onClearError();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy || submitLockRef.current) return;
    const nextErrors = {};
    if (!fullName.trim() || fullName.trim().length > 100) nextErrors.fullName = 'Họ và tên phải có từ 1 đến 100 ký tự.';
    if (!email.trim()) nextErrors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Địa chỉ email không hợp lệ.';
    if (phone && !/^0\d{9}$/.test(phone.trim())) nextErrors.phone = 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng 0.';
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) nextErrors.password = 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ cái và chữ số.';
    if (password !== confirmPassword) nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      const firstInvalid = Object.keys(nextErrors).find((field) => nextErrors[field]);
      const inputId = firstInvalid === 'fullName' ? 'register-full-name' : firstInvalid === 'confirmPassword' ? 'register-confirm-password' : 'register-' + firstInvalid;
      document.getElementById(inputId)?.focus();
      return;
    }
    submitLockRef.current = true;
    Promise.resolve(onRegister({ fullName: fullName.trim(), email: email.trim(), password, ...(phone.trim() ? { phone: phone.trim() } : {}) }))
      .catch(() => { submitLockRef.current = false; });
  }

  return (
    <main className="auth-page auth-page-register">
      <section className="auth-visual">
        <Link className="auth-brand" to="/home"><span>12SPORT <small>FOOTBALL APPAREL</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-kicker">THE BEAUTIFUL GAME, WORN WITH PRIDE</span><h2>Mặc màu áo.<br/>Sống trọn đam mê.</h2><p>Tạo tài khoản để lưu giỏ hàng, theo dõi đơn hàng và tiếp tục hành trình cùng đội bóng bạn yêu thích.</p></div>
        <div className="auth-visual-foot"><span>EST. 2026</span><span>MADE FOR FOOTBALL FANS</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <Link className="auth-back" to="/home">← Trở về cửa hàng</Link>
          <span className="auth-overline">THÀNH VIÊN 12SPORT</span>
          <h1>Tạo tài khoản</h1>
          <p className="auth-subtitle">Đăng ký tài khoản khách hàng hoàn toàn miễn phí.</p>
          {displayFormError && <div className="auth-form-error" role="alert" aria-live="assertive">{displayFormError}</div>}
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <label htmlFor="register-full-name">Họ và tên</label>
            <input className={'form-control' + (displayFieldErrors.fullName ? ' is-invalid' : '')} id="register-full-name" type="text" autoComplete="name" maxLength="100" placeholder="Nguyễn Văn A" value={fullName} onChange={(event) => updateField('fullName', event.target.value, setFullName)} aria-invalid={Boolean(displayFieldErrors.fullName)} aria-describedby={displayFieldErrors.fullName ? 'register-fullName-error' : undefined} required />
            {displayFieldErrors.fullName && <p className="register-field-error" id="register-fullName-error" role="alert">{displayFieldErrors.fullName}</p>}
            <label htmlFor="register-email">Địa chỉ email</label>
            <input className={'form-control' + (displayFieldErrors.email ? ' is-invalid' : '')} id="register-email" type="email" autoComplete="email" maxLength="254" placeholder="you@example.com" value={email} onChange={(event) => updateField('email', event.target.value, setEmail)} aria-invalid={Boolean(displayFieldErrors.email)} aria-describedby={displayFieldErrors.email ? 'register-email-error' : undefined} required />
            {displayFieldErrors.email && <p className="register-field-error" id="register-email-error" role="alert">{displayFieldErrors.email}</p>}
            <label htmlFor="register-phone">Số điện thoại <span>(không bắt buộc)</span></label>
            <input className={'form-control' + (displayFieldErrors.phone ? ' is-invalid' : '')} id="register-phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength="10" placeholder="0912345678" value={phone} onChange={(event) => updateField('phone', event.target.value.replace(/\D/g, '').slice(0, 10), setPhone)} aria-invalid={Boolean(displayFieldErrors.phone)} aria-describedby={displayFieldErrors.phone ? 'register-phone-error' : undefined} />
            {displayFieldErrors.phone && <p className="register-field-error" id="register-phone-error" role="alert">{displayFieldErrors.phone}</p>}
            <label htmlFor="register-password">Mật khẩu</label>
            <input className={'form-control' + (displayFieldErrors.password ? ' is-invalid' : '')} id="register-password" type="password" autoComplete="new-password" placeholder="Tối thiểu 8 ký tự, gồm chữ và số" value={password} onChange={(event) => updateField('password', event.target.value, setPassword)} aria-invalid={Boolean(displayFieldErrors.password)} aria-describedby={displayFieldErrors.password ? 'register-password-error' : undefined} required />
            {displayFieldErrors.password && <p className="register-field-error" id="register-password-error" role="alert">{displayFieldErrors.password}</p>}
            <label htmlFor="register-confirm-password">Xác nhận mật khẩu</label>
            <input className={'form-control' + (displayFieldErrors.confirmPassword ? ' is-invalid' : '')} id="register-confirm-password" type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu" value={confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value, setConfirmPassword)} aria-invalid={Boolean(displayFieldErrors.confirmPassword)} aria-describedby={displayFieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined} required />
            {displayFieldErrors.confirmPassword && <p className="register-field-error" id="register-confirm-password-error" role="alert">{displayFieldErrors.confirmPassword}</p>}
            <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>{busy ? 'ĐANG TẠO TÀI KHOẢN…' : 'ĐĂNG KÝ TÀI KHOẢN'} <span>→</span></button>
          </form>
          <p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
          <p className="auth-legal">Thông tin được sử dụng để quản lý tài khoản và hỗ trợ đơn hàng của bạn.</p>
        </div>
      </section>
    </main>
  );
}

function LoginPage({ onLogin, busy, error, adminOnly = true }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  function handleSubmit(event) { event.preventDefault(); onLogin({ email: email.trim(), password }); }
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link className="auth-brand" to="/home"><span>12SPORT <small>FOOTBALL APPAREL</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-kicker">THE BEAUTIFUL GAME, WORN WITH PRIDE</span><h2>Mặc màu áo.<br/>Sống trọn đam mê.</h2><p>Không chỉ là một chiếc áo. Đó là câu chuyện của đội bóng bạn yêu.</p></div>
        <div className="auth-visual-foot"><span>EST. 2026</span><span>MADE FOR FOOTBALL FANS</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <Link className="auth-back" to="/home">← Trở về cửa hàng</Link>
          <span className="auth-overline">{adminOnly ? 'KHU VỰC QUẢN TRỊ' : 'CHÀO MỪNG TRỞ LẠI'}</span>
          <h1>{adminOnly ? 'Đăng nhập Admin' : 'Đăng nhập'}</h1>
          <p className="auth-subtitle">{adminOnly ? 'Đăng nhập bằng tài khoản quản trị được cấp.' : 'Tiếp tục hành trình cùng đội bóng bạn yêu thích.'}</p>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="email">Địa chỉ email</label>
            <input className="form-control" id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="password">Mật khẩu</label>
            <input className="form-control" id="password" type="password" autoComplete="current-password" placeholder="Nhập mật khẩu" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <span>→</span></button>
          </form>
          {!adminOnly && <p className="auth-switch">Bạn chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>}
          <p className="auth-legal">Bằng việc tiếp tục, bạn đồng ý với các điều khoản sử dụng của 12SPORT.</p>
        </div>
      </section>
    </main>
  );
}
function AdminRefreshButton({ loading, onRefresh }) {
  const [locked, setLocked] = useState(false);
  const lockRef = useRef(false);
  const wasLoadingRef = useRef(loading);

  useEffect(() => {
    if (wasLoadingRef.current && !loading) {
      lockRef.current = false;
      setLocked(false);
    }
    wasLoadingRef.current = loading;
  }, [loading]);

  function handleClick() {
    if (lockRef.current || loading) return;
    lockRef.current = true;
    setLocked(true);
    try {
      onRefresh();
    } catch (error) {
      lockRef.current = false;
      setLocked(false);
      throw error;
    }
  }

  const isBusy = loading || locked;
  return (
    <button
      className={"btn btn-outline-secondary admin-refresh" + (isBusy ? " is-refreshing" : "")}
      type="button"
      onClick={handleClick}
      disabled={isBusy}
      aria-busy={isBusy}
    >
      <span className="admin-refresh-icon" aria-hidden="true">↻</span>
      {isBusy ? "Đang làm mới…" : "Làm mới"}
    </button>
  );
}

function AdminSidebar({ account }) {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const refreshNotificationCount = useCallback(async () => {
    try {
      const result = await listAdminNotifications({ page: 1, limit: 1 });
      const notificationData = result?.data || result;
      setUnreadCount(Math.max(0, Number(notificationData?.unreadCount ?? result?.unreadCount ?? 0) || 0));
    } catch {
      // Keep the last known count if notifications are temporarily unavailable.
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(refreshNotificationCount, 0);
    const interval = window.setInterval(refreshNotificationCount, 60000);
    const handleUpdated = () => refreshNotificationCount();
    window.addEventListener('12sport:admin-notifications-updated', handleUpdated);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener('12sport:admin-notifications-updated', handleUpdated);
    };
  }, [refreshNotificationCount]);

  const isActive = (path) => path === '/admin'
    ? location.pathname === path
    : location.pathname.startsWith(path);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="admin-wordmark">12SPORT <b>CONTROL</b><small>FOOTBALL COMMERCE</small></span></div>
      <div className="sidebar-caption">WORKSPACE</div>
      <Link className={`sidebar-link ${isActive('/admin') ? 'active' : ''}`} to="/admin"><span aria-hidden="true">▤</span> Tổng quan</Link>
      <Link className={`sidebar-link ${isActive('/admin/products') ? 'active' : ''}`} to="/admin/products"><span aria-hidden="true">▦</span> Sản phẩm</Link>
      <Link className={`sidebar-link ${isActive('/admin/catalog') ? 'active' : ''}`} to="/admin/catalog"><span aria-hidden="true">◇</span> Danh mục &amp; đội bóng</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/inventory') ? 'active' : '')} to="/admin/inventory"><span aria-hidden="true">▤</span> Kho hàng</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/orders') ? 'active' : '')} to="/admin/orders"><span aria-hidden="true">▣</span> Đơn hàng</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/customers') ? 'active' : '')} to="/admin/customers"><span aria-hidden="true">♙</span> Khách hàng</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/coupons') ? 'active' : '')} to="/admin/coupons"><span aria-hidden="true">％</span> Mã giảm giá</Link>
      <Link className={'sidebar-link admin-notification-nav-link ' + (isActive('/admin/notifications') ? 'active' : '')} to="/admin/notifications">
        <span className="admin-sidebar-bell" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg></span>
        <span className="admin-notification-nav-label">Thông báo</span>
        {unreadCount > 0 && <span className="admin-notification-count" aria-label={unreadCount + ' thông báo chưa đọc'}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </Link>
      <Link className={'sidebar-link ' + (isActive('/admin/audit-logs') ? 'active' : '')} to="/admin/audit-logs"><span aria-hidden="true">≡</span> Nhật ký hoạt động</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/settings') ? 'active' : '')} to="/admin/settings"><span aria-hidden="true">⚙</span> Cài đặt</Link>
      <div className="sidebar-foot">
        <div className="avatar">{(account.fullName || 'A').slice(0, 1).toUpperCase()}</div>
        <div className="account-meta"><strong>{account.fullName || 'Admin'}</strong><small>{account.email}</small></div>
      </div>
    </aside>
  );
}

function AdminProductEditorDialog({ productId, catalogOptions, onClose, onSaved }) {
  const [loading, setLoading] = useState(Boolean(productId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ name: '', description: '', categoryId: '', teamId: '', seasonId: '', shirtType: 'HOME', price: '0' });
  const [originalProduct, setOriginalProduct] = useState(null);
  const [originalPrimaryImageId, setOriginalPrimaryImageId] = useState('');
  const [variants, setVariants] = useState([{ size: 'S', stockQuantity: '0' }]);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [primaryImageId, setPrimaryImageId] = useState('');
  const [stockDrafts, setStockDrafts] = useState({});
  const [variantBusyId, setVariantBusyId] = useState(null);
  const [newVariantSize, setNewVariantSize] = useState('');
  const [imageHistory, setImageHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [tryOnCatalog, setTryOnCatalog] = useState([]);
  const [selectedTryOnAssets, setSelectedTryOnAssets] = useState([]);
  const [tryOnLoading, setTryOnLoading] = useState(Boolean(productId));
  const [tryOnSaving, setTryOnSaving] = useState(false);
  const [tryOnError, setTryOnError] = useState('');
  const [tryOnSuccess, setTryOnSuccess] = useState('');
  const [tryOnClubFilter, setTryOnClubFilter] = useState('');
  const [tryOnKitFilter, setTryOnKitFilter] = useState('');
  const [tryOnViewFilter, setTryOnViewFilter] = useState('');


  useEffect(() => {
    if (!productId) return undefined;
    let active = true;
    getAdminProduct(productId).then((data) => {
      if (!active) return;
      const product = data.product;
      setOriginalProduct(product);
      setDraft({
        name: product.name || '',
        description: product.description || '',
        categoryId: product.categoryId,
        teamId: product.teamId,
        seasonId: product.seasonId || '',
        shirtType: product.shirtType,
        price: String(product.price)
      });
      setVariants(data.variants || []);
      setStockDrafts(Object.fromEntries((data.variants || []).map((variant) => [variant.id, String(variant.stockQuantity)])));
      setExistingImages(data.images || []);
      const primaryId = data.images?.find((image) => image.isPrimary)?.id || '';
      setPrimaryImageId(primaryId);
      setOriginalPrimaryImageId(primaryId);
    }).catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);


  useEffect(() => {
    if (!productId) return undefined;
    let active = true;
    Promise.all([
      listAdminTryOnAssets({ page: 1, limit: 100 }),
      getAdminProductTryOnAssets(productId),
    ]).then(([catalog, linked]) => {
      if (!active) return;
      const linkedItems = linked.map((asset) => ({ ...asset, assetId: asset.id }));
      const activeDefault = linkedItems.find((asset) => asset.isDefault && asset.isActive)
        || linkedItems.find((asset) => asset.isActive);
      setTryOnCatalog(catalog.items || []);
      setSelectedTryOnAssets(linkedItems.map((asset) => ({
        ...asset,
        isDefault: asset.isActive && asset.assetId === activeDefault?.assetId,
      })));
    }).catch((loadError) => {
      if (active) setTryOnError(loadError.message || 'Không thể tải dữ liệu Try-On.');
    }).finally(() => {
      if (active) setTryOnLoading(false);
    });
    return () => { active = false; };
  }, [productId]);

  function toggleTryOnAsset(asset) {
    setTryOnError('');
    setTryOnSuccess('');
    setSelectedTryOnAssets((current) => {
      const exists = current.some((item) => item.assetId === asset.id);
      if (exists) {
        const next = current.filter((item) => item.assetId !== asset.id);
        if (!current.find((item) => item.assetId === asset.id)?.isDefault) return next;
        const nextDefault = next.find((item) => item.isActive);
        return next.map((item) => ({ ...item, isDefault: item.assetId === nextDefault?.assetId }));
      }
      if (!asset.isActive || current.length >= 20) return current;
      const hasActiveDefault = current.some((item) => item.isDefault && item.isActive);
      return [...current, { ...asset, assetId: asset.id, isDefault: !hasActiveDefault, displayOrder: current.length }];
    });
  }

  function setTryOnDefault(assetId) {
    setTryOnError('');
    setTryOnSuccess('');
    setSelectedTryOnAssets((current) => current.map((item) => ({
      ...item,
      isDefault: item.assetId === assetId && item.isActive,
    })));
  }

  async function saveTryOnAssets() {
    const defaultCount = selectedTryOnAssets.filter((item) => item.isDefault && item.isActive).length;
    if (selectedTryOnAssets.length > 0 && defaultCount !== 1) {
      setTryOnError('Cần chọn đúng một ảnh Try-On mặc định đang hoạt động.');
      return;
    }
    setTryOnSaving(true);
    setTryOnError('');
    setTryOnSuccess('');
    try {
      const saved = await replaceAdminProductTryOnAssets(productId, selectedTryOnAssets.map((item, index) => ({
        assetId: item.assetId, isDefault: item.isDefault, displayOrder: index,
      })));
      setSelectedTryOnAssets(saved.map((asset) => ({ ...asset, assetId: asset.id })));
      setTryOnSuccess('Đã lưu liên kết ' + saved.length + ' ảnh Try-On cho sản phẩm.');
    } catch (saveError) {
      setTryOnError(saveError.message || 'Không thể lưu liên kết Try-On.');
    } finally {
      setTryOnSaving(false);
    }
  }

  const filteredTryOnCatalog = tryOnCatalog.filter((asset) =>
    (!tryOnClubFilter || asset.clubCode === tryOnClubFilter)
    && (!tryOnKitFilter || asset.kitType === tryOnKitFilter)
    && (!tryOnViewFilter || asset.viewType === tryOnViewFilter)
  );

  function setField(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function saveVariantStock(variant) {
    const quantity = Number(stockDrafts[variant.id]);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 2147483647) {
      setError('Tồn kho phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    if (quantity === variant.stockQuantity) return;
    setVariantBusyId(variant.id); setError('');
    try {
      await adjustAdminVariantStock(productId, variant.id, quantity);
      setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, stockQuantity: quantity } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }
  async function addExistingProductVariant() {
    const size = newVariantSize.trim().toUpperCase();
    if (!['S', 'M', 'L', 'XL', 'XXL'].includes(size)) { setError('Kích cỡ chỉ được chọn S, M, L, XL hoặc XXL.'); return; }
    if (variants.some((item) => item.size.toUpperCase() === size)) { setError('Kích cỡ này đã tồn tại.'); return; }
    if (variants.length >= 5) { setError('Mỗi sản phẩm chỉ được tối đa 5 size.'); return; }
    setVariantBusyId('create'); setError('');
    try { const result = await createAdminVariant(productId, size); setVariants((current) => [...current, result.variant].sort((a, b) => a.size.localeCompare(b.size))); setStockDrafts((current) => ({ ...current, [result.variant.id]: '0' })); setNewVariantSize(''); }
    catch (e) { setError(e.message); } finally { setVariantBusyId(null); }
  }
  async function removeExistingProductVariant(variant) {
    if (!window.confirm(`Xóa biến thể size ${variant.size}? Chỉ xóa được biến thể chưa có lịch sử kho, giỏ hàng hoặc đơn hàng và tồn kho bằng 0.`)) return;
    setVariantBusyId(variant.id); setError('');
    try { await deleteAdminVariant(productId, variant.id); setVariants((current) => current.filter((item) => item.id !== variant.id)); setStockDrafts((current) => { const next = { ...current }; delete next[variant.id]; return next; }); }
    catch (e) { setError(e.message); } finally { setVariantBusyId(null); }
  }
  async function toggleVariantStatus(variant) {
    setVariantBusyId(variant.id); setError('');
    try {
      const next = variant.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await updateAdminVariantStatus(productId, variant.id, next);
      setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, status: next } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }
  async function openImageHistory(image) {
    setHistoryLoading(true); setImageHistory(null); setError('');
    try {
      const data = await getAdminProductImageHistory(productId, image.id, { page: 1, limit: 10 });
      setImageHistory({ image, ...data });
    } catch (e) { setError(e.message); }
    finally { setHistoryLoading(false); }
  }
  async function retryImageEmbedding(image) {
    setVariantBusyId(image.id); setError('');
    try {
      await retryAdminProductImageEmbedding(productId, image.id);
      setExistingImages((current) => current.map((item) => item.id === image.id ? { ...item, embeddingStatus: 'PROCESSING' } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }

  function addVariant() {
    if (variants.length >= 5) return;
    setVariants((current) => [...current, { size: '', stockQuantity: '0' }]);
  }
  function updateVariant(index, key, value) {
    setVariants((current) => current.map((variant, i) => i === index ? { ...variant, [key]: value } : variant));
  }
  function removeVariant(index) {
    setVariants((current) => current.filter((_, i) => i !== index));
  }
  function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const total = (productId ? existingImages.length - removeImageIds.length : 0) + newFiles.length + files.length;
    if (total > 10 || newFiles.length + files.length > 10) {
      setError('Mỗi sản phẩm được quản lý tối đa 10 ảnh.');
      return;
    }
    const invalid = files.find((file) => !['image/jpeg', 'image/png'].includes(file.type) || file.size > 10 * 1024 * 1024);
    if (invalid) {
      setError('Ảnh phải là JPG/PNG và không vượt quá 10 MB mỗi file.');
      return;
    }
    setError('');
    const next = files.map((file, index) => ({ file, clientId: 'upload-' + Date.now() + '-' + newFiles.length + '-' + index }));
    setNewFiles((current) => [...current, ...next]);
    if (!primaryImageId && (existingImages.length - removeImageIds.length === 0)) setPrimaryImageId(next[0].clientId);
  }
  function toggleRemoveImage(image) {
    const removing = !removeImageIds.includes(image.id);
    const next = removing ? [...removeImageIds, image.id] : removeImageIds.filter((id) => id !== image.id);
    setRemoveImageIds(next);
    if (removing && primaryImageId === image.id) {
      const replacement = existingImages.find((item) => item.id !== image.id && !next.includes(item.id));
      setPrimaryImageId(replacement?.id || newFiles[0]?.clientId || '');
    }
    if (!removing && !primaryImageId) setPrimaryImageId(image.id);
  }
  function removeNewFile(clientId) {
    setNewFiles((current) => current.filter((item) => item.clientId !== clientId));
    if (primaryImageId === clientId) {
      const nextFile = newFiles.find((item) => item.clientId !== clientId);
      const nextImage = existingImages.find((item) => !removeImageIds.includes(item.id));
      setPrimaryImageId(nextFile?.clientId || nextImage?.id || '');
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    const price = Number(draft.price);
    if (!isValidVndAmount(price) || price > 2147483647) {
      setError('Giá bán phải là bội số của 1.000 VND và không vượt quá 2.147.483.647.');
      return;
    }
    if (!draft.categoryId || !draft.teamId || !draft.seasonId) {
      setError('Vui lòng chọn danh mục, đội bóng và mùa giải.');
      return;
    }
    const form = new FormData();
    if (!productId) {
      form.append('description', draft.description);
      form.append('categoryId', draft.categoryId);
      form.append('teamId', draft.teamId);
      form.append('seasonId', draft.seasonId);
      form.append('shirtType', draft.shirtType);
      form.append('price', String(price));
      if (!newFiles.length) { setError('Cần tải lên ít nhất một ảnh sản phẩm.'); return; }
      if (!variants.length || variants.length > 5) { setError('Sản phẩm cần từ 1 đến 5 size.'); return; }
      const normalizedVariants = variants.map((variant) => ({
        size: String(variant.size || '').trim().toUpperCase(),
        stockQuantity: variant.stockQuantity === '' ? Number.NaN : Number(variant.stockQuantity)
      }));
      if (normalizedVariants.some((variant) => !variant.size || !['S', 'M', 'L', 'XL', 'XXL'].includes(variant.size) || !Number.isSafeInteger(variant.stockQuantity) || variant.stockQuantity < 0 || variant.stockQuantity > 2147483647)
        || new Set(normalizedVariants.map((variant) => variant.size)).size !== normalizedVariants.length) {
        setError('Kiểm tra lại kích cỡ (không trùng) và số lượng tồn của từng biến thể.');
        return;
      }
      form.append('variants', JSON.stringify(normalizedVariants));
      const selectedPrimary = primaryImageId || newFiles[0].clientId;
      form.append('imageMetadata', JSON.stringify(newFiles.map((item, index) => ({
        clientId: item.clientId, displayOrder: index, isPrimary: item.clientId === selectedPrimary
      }))));
    } else {
      if (!originalProduct) { setError('Chưa tải được dữ liệu sản phẩm để cập nhật.'); return; }
      const changed = [];
      if (draft.description !== (originalProduct.description || '')) changed.push(['description', draft.description]);
      if (draft.categoryId !== originalProduct.categoryId) changed.push(['categoryId', draft.categoryId]);
      if (draft.teamId !== originalProduct.teamId) changed.push(['teamId', draft.teamId]);
      if (draft.seasonId !== (originalProduct.seasonId || '')) changed.push(['seasonId', draft.seasonId]);
      if (draft.shirtType !== originalProduct.shirtType) changed.push(['shirtType', draft.shirtType]);
      if (price !== Number(originalProduct.price)) changed.push(['price', String(price)]);
      changed.forEach(([key, value]) => form.append(key, value));
      const remainingCount = existingImages.length - removeImageIds.length + newFiles.length;
      if (remainingCount < 1) { setError('Sản phẩm phải còn ít nhất một ảnh.'); return; }
      const primaryChanged = primaryImageId !== originalPrimaryImageId;
      if (!changed.length && !newFiles.length && !removeImageIds.length && !primaryChanged) {
        setError('Không có thay đổi nào để lưu.');
        return;
      }
      form.append('removeImageIds', JSON.stringify(removeImageIds));
      if (newFiles.length) {
        form.append('imageMetadata', JSON.stringify(newFiles.map((item) => ({ clientId: item.clientId }))));
      }
      if (primaryChanged && primaryImageId) form.append('primaryImageId', primaryImageId);
    }
    newFiles.forEach((item) => form.append('images', item.file));
    setSaving(true);
    try {
      if (productId) await updateAdminProduct(productId, form);
      else await createAdminProduct(form);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const activeTeams = catalogOptions.teams.filter((item) => item.status === 'ACTIVE' || item.id === draft.teamId);
  const selectedTeam = activeTeams.find((item) => item.id === draft.teamId);
  const activeCategories = catalogOptions.categories.filter((item) =>
    item.status === 'ACTIVE' || item.id === draft.categoryId
  );
  const activeSeasons = catalogOptions.seasons.filter((item) =>
    (item.status === 'ACTIVE' || item.id === draft.seasonId)
    && (!selectedTeam || item.seasonType === selectedTeam.teamType)
  );
  const selectedSeason = activeSeasons.find((item) => item.id === draft.seasonId);
  const generatedProductName = selectedTeam && selectedSeason
    ? `${selectedTeam.name} ${selectedSeason.name} ${draft.shirtType}`
    : '';
  return (
    <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && onClose()}>
      <section className="catalog-dialog product-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="product-editor-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">PRODUCT MANAGEMENT</span><h2 id="product-editor-title">{productId ? 'Chỉnh sửa sản phẩm' : 'Tạo sản phẩm mới'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={saving} onClick={onClose} /></div>
        {loading ? <div className="dashboard-loading">Đang tải dữ liệu sản phẩm…</div> : <form onSubmit={submit}>
          <div className="product-editor-grid">
            <div className="product-editor-wide"><label htmlFor="product-edit-name">Tên sản phẩm (tự động)</label><input id="product-edit-name" className="form-control" value={generatedProductName} readOnly /><small className="product-editor-note">Tên được tạo từ đội bóng + mùa giải + loại áo.</small></div>
            <div><label htmlFor="product-edit-category">Danh mục</label><select id="product-edit-category" className="form-select" required value={draft.categoryId} onChange={(e) => setField('categoryId', e.target.value)}><option value="">Chọn danh mục</option>{activeCategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.status === 'INACTIVE' ? ' (đã ngừng)' : ''}</option>)}</select></div>
            <div><label htmlFor="product-edit-team">Đội bóng</label><select id="product-edit-team" className="form-select" required value={draft.teamId} onChange={(e) => { const teamId = e.target.value; setDraft((current) => ({ ...current, teamId, seasonId: '' })); }}><option value="">Chọn đội bóng</option>{activeTeams.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.teamType === 'NATIONAL' ? 'ĐTQG' : 'CLB'}</option>)}</select></div>
            <div><label htmlFor="product-edit-season">Mùa giải</label><select id="product-edit-season" className="form-select" required value={draft.seasonId} onChange={(e) => setField('seasonId', e.target.value)}><option value="">Chọn mùa giải</option>{activeSeasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            <div><label htmlFor="product-edit-shirt">Loại áo</label><select id="product-edit-shirt" className="form-select" value={draft.shirtType} onChange={(e) => setField('shirtType', e.target.value)}><option value="HOME">Sân nhà</option><option value="AWAY">Sân khách</option><option value="THIRD">Áo thứ ba</option></select></div>
            <div><label htmlFor="product-edit-price">Giá bán (VND)</label><input id="product-edit-price" className="form-control" type="number" min="0" max="2147483647" step={VND_INPUT_STEP} required value={draft.price} onChange={(e) => setField('price', e.target.value)} /><small className="product-editor-note">Nhập theo bội số 1.000 VND (ví dụ: 150000).</small></div>
            <div className="product-editor-wide"><label htmlFor="product-edit-description">Mô tả</label><textarea id="product-edit-description" className="form-control" rows="3" maxLength="2000" value={draft.description} onChange={(e) => setField('description', e.target.value)} /></div>
          </div>
          {!productId && <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Biến thể kích cỡ và tồn kho</h3><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variants.length >= 5} onClick={addVariant}>＋ Thêm kích cỡ</button></div>
            {variants.map((variant, index) => <div className="product-variant-row" key={index}><select className="form-select" aria-label="Kích cỡ" value={variant.size} onChange={(e) => updateVariant(index, 'size', e.target.value)}><option value="">Chọn size</option>{['S', 'M', 'L', 'XL', 'XXL'].filter((size) => size === variant.size || !variants.some((item, itemIndex) => itemIndex !== index && item.size === size)).map((size) => <option key={size} value={size}>{size}</option>)}</select><input className="form-control" aria-label="Số lượng tồn" type="number" min="0" max="2147483647" step="1" value={variant.stockQuantity} onChange={(e) => updateVariant(index, 'stockQuantity', e.target.value)} /><button className="btn btn-sm btn-outline-danger" type="button" disabled={variants.length <= 1} onClick={() => removeVariant(index)}>Xóa</button></div>)}
          </div>}
          {productId && <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Biến thể hiện có</h3><span className="product-editor-note">{variants.length}/5 size</span></div><p className="product-editor-note">Có thể thêm size mới trong danh sách S, M, L, XL, XXL. Chỉ xóa cứng biến thể chưa có đơn hàng, giỏ hàng hoặc lịch sử tồn kho và đang có tồn kho bằng 0; biến thể đã phát sinh dữ liệu chỉ có thể tắt để bảo toàn lịch sử.</p><div className="product-variant-row"><select className="form-select" value={newVariantSize} onChange={(e) => setNewVariantSize(e.target.value)} aria-label="Kích cỡ mới" disabled={variantBusyId==='create' || variants.length>=5}><option value="">Chọn size mới</option>{['S', 'M', 'L', 'XL', 'XXL'].filter((size) => !variants.some((item) => item.size === size)).map((size) => <option key={size} value={size}>{size}</option>)}</select><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variantBusyId==='create' || variants.length>=5 || !newVariantSize.trim()} onClick={addExistingProductVariant}>{variantBusyId==='create'?'Đang thêm…':'＋ Thêm size'}</button></div><div className="product-variant-management">{sortProductVariants(variants).map((variant) => <div className="product-variant-manage-row" key={variant.id}><strong>{variant.size}</strong><input className="form-control" type="number" min="0" max="2147483647" step="1" aria-label={'Tồn kho '+variant.size} value={stockDrafts[variant.id] ?? String(variant.stockQuantity)} onChange={(e) => setStockDrafts((current) => ({ ...current, [variant.id]: e.target.value }))} /><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variantBusyId===variant.id} onClick={() => saveVariantStock(variant)}>Lưu tồn</button><button className={'btn btn-sm '+(variant.status==='ACTIVE'?'btn-outline-danger':'btn-outline-success')} type="button" disabled={variantBusyId===variant.id} onClick={() => toggleVariantStatus(variant)}>{variant.status==='ACTIVE'?'Tắt':'Bật'}</button><button className="btn btn-sm btn-outline-danger" type="button" disabled={variantBusyId===variant.id} onClick={() => removeExistingProductVariant(variant)}>Xóa</button></div>)}</div></div>}
          <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Hình ảnh sản phẩm</h3><label className="btn btn-sm btn-outline-secondary product-file-label">＋ Thêm ảnh<input type="file" accept="image/jpeg,image/png" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} /></label></div>
            <p className="product-editor-note">JPG/PNG, tối đa 10 MB mỗi ảnh và tối đa 10 ảnh/sản phẩm. Ảnh mới sẽ được tạo embedding tự động sau khi lưu.</p>
            <div className="product-image-editor-grid">
              {existingImages.map((image) => <div className={'product-image-editor-card ' + (removeImageIds.includes(image.id) ? 'is-removed' : '')} key={image.id}>
                <img src={resolveApiAssetUrl(image.imageUrl)} alt="Ảnh sản phẩm" />
                <div><strong>{image.isPrimary ? 'Ảnh chính hiện tại' : 'Ảnh sản phẩm'}</strong><small>{image.embeddingStatus}{image.pendingReplacement ? ' · Đang thay ảnh' : ''}</small></div>
                <label><input type="radio" name="product-primary-image" checked={primaryImageId === image.id} disabled={removeImageIds.includes(image.id)} onChange={() => setPrimaryImageId(image.id)} /> Ảnh chính</label>
                <label><input type="checkbox" checked={removeImageIds.includes(image.id)} onChange={() => toggleRemoveImage(image)} /> Xóa ảnh</label>
                <div className="product-image-card-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openImageHistory(image)}>Lịch sử</button>{image.embeddingStatus === 'FAILED' && !image.pendingReplacement && <button type="button" className="btn btn-sm btn-outline-warning" disabled={variantBusyId===image.id} onClick={() => retryImageEmbedding(image)}>Thử lại embedding</button>}</div>
              </div>)}
              {newFiles.map((item) => <div className="product-image-editor-card is-new" key={item.clientId}>
                <div className="product-image-file-icon">IMG</div><div><strong>{item.file.name}</strong><small>{(item.file.size / 1024 / 1024).toFixed(1)} MB · Ảnh mới</small></div>
                <label><input type="radio" name="product-primary-image" checked={primaryImageId === item.clientId} onChange={() => setPrimaryImageId(item.clientId)} /> Ảnh chính</label>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeNewFile(item.clientId)}>Bỏ ảnh</button>
              </div>)}
              {!existingImages.length && !newFiles.length && <p className="muted">Chưa có ảnh. Tải lên ít nhất một ảnh.</p>}
            </div>
            {historyLoading && <p className="product-editor-note">Đang tải lịch sử embedding…</p>}
            {imageHistory && <div className="product-embedding-history"><div><strong>LỊCH SỬ EMBEDDING · {imageHistory.image.id.slice(0,8)}…</strong><button type="button" className="btn btn-sm btn-link" onClick={() => setImageHistory(null)}>Đóng</button></div>{imageHistory.items.length ? imageHistory.items.map((entry) => <section key={entry.id}><span>{entry.status} · {entry.source}</span><small>Bắt đầu {formatDate(entry.startedAt)} · Hoàn tất {formatDate(entry.completedAt)}</small>{entry.errorMessage && <p>{entry.errorMessage}</p>}</section>) : <small>Chưa có lịch sử xử lý.</small>}</div>}
          </div>

          {productId && <div className="product-editor-section product-try-on-admin">
            <div className="product-editor-section-heading">
              <div><h3>Ảnh Try-On</h3><p className="product-editor-note">Chọn tối đa 20 ảnh phù hợp với sản phẩm. Khách hàng sẽ xem được các ảnh đang hoạt động.</p></div>
              <span className="product-editor-note">{selectedTryOnAssets.length}/20 đã chọn</span>
            </div>
            {tryOnLoading ? <p className="product-editor-note">Đang tải thư viện Try-On…</p> : <>
              <div className="product-try-on-admin-filters">
                <select className="form-select form-select-sm" value={tryOnClubFilter} onChange={(event) => setTryOnClubFilter(event.target.value)} aria-label="Lọc câu lạc bộ Try-On">
                  <option value="">Tất cả CLB</option>{Array.from(new Set(tryOnCatalog.map((asset) => asset.clubCode))).sort().map((code) => <option key={code} value={code}>{code}</option>)}
                </select>
                <select className="form-select form-select-sm" value={tryOnKitFilter} onChange={(event) => setTryOnKitFilter(event.target.value)} aria-label="Lọc loại áo Try-On">
                  <option value="">Tất cả loại áo</option><option value="HOME">HOME · Sân nhà</option><option value="AWAY">AWAY · Sân khách</option><option value="THIRD">THIRD · Áo thứ ba</option><option value="UNKNOWN">UNKNOWN</option>
                </select>
                <select className="form-select form-select-sm" value={tryOnViewFilter} onChange={(event) => setTryOnViewFilter(event.target.value)} aria-label="Lọc góc ảnh Try-On">
                  <option value="">Tất cả góc ảnh</option><option value="FRONT">FRONT · Mặt trước</option><option value="BACK">BACK · Mặt sau</option><option value="SIDE">SIDE · Mặt bên</option><option value="UNKNOWN">UNKNOWN</option>
                </select>
              </div>
              <div className="product-try-on-admin-grid">
                {filteredTryOnCatalog.map((asset) => {
                  const selected = selectedTryOnAssets.find((item) => item.assetId === asset.id);
                  return <article className={'product-try-on-admin-card' + (selected ? ' is-selected' : '') + (!asset.isActive ? ' is-inactive' : '')} key={asset.id}>
                    <img src={resolveApiAssetUrl(asset.assetUrl)} alt={asset.assetCode} loading="lazy" />
                    <div className="product-try-on-admin-card-info"><strong>{asset.assetCode}</strong><small>{asset.clubCode} · {asset.kitType} · {asset.viewType}</small><small>{asset.isActive ? 'Đang hoạt động' : 'Đã tắt'}</small></div>
                    <label className="product-try-on-admin-select"><input type="checkbox" checked={Boolean(selected)} disabled={tryOnSaving || (!asset.isActive && !selected) || (!selected && selectedTryOnAssets.length >= 20)} onChange={() => toggleTryOnAsset(asset)} /> Chọn</label>
                    {selected && <label className="product-try-on-admin-default"><input type="radio" name="product-try-on-default" checked={selected.isDefault} disabled={tryOnSaving || !asset.isActive} onChange={() => setTryOnDefault(asset.id)} /> Mặc định</label>}
                  </article>;
                })}
                {!filteredTryOnCatalog.length && <p className="product-editor-note">Không có asset phù hợp với bộ lọc.</p>}
              </div>
              <div className="product-try-on-admin-footer">
                <span>{tryOnCatalog.length} asset trong thư viện · {selectedTryOnAssets.length} asset liên kết</span>
                <button className="btn btn-sm btn-primary" type="button" disabled={tryOnSaving || (selectedTryOnAssets.length > 0 && selectedTryOnAssets.filter((item) => item.isDefault && item.isActive).length !== 1)} onClick={saveTryOnAssets}>{tryOnSaving ? 'Đang lưu…' : 'Lưu ảnh Try-On'}</button>
              </div>
            </>}
            {tryOnError && <div className="alert alert-danger mt-3" role="alert">{tryOnError}</div>}
            {tryOnSuccess && <div className="alert alert-success mt-3" role="status">{tryOnSuccess}</div>}
          </div>}

          {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
          <div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" disabled={saving} onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : productId ? 'Lưu sản phẩm' : 'Tạo sản phẩm'}</button></div>
        </form>}
      </section>
    </div>
  );
}

function ProductWorkspace({ account, onLogout }) {
  const searchRef = useRef(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [shirtType, setShirtType] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(readColumns);
  const [showColumns, setShowColumns] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const initialQueryKey = JSON.stringify({ page: 1, limit: 10, keyword: '', status: '', categoryId: '', teamId: '', seasonId: '', shirtType: '', sortBy: 'createdAt', sortOrder: 'desc' });
  const [result, setResult] = useState(() => adminProductCache.get(initialQueryKey) || { items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(() => !adminProductCache.has(initialQueryKey));
  const refreshLockRef = useRef(false);
  const forceRefreshRef = useRef(false);
  const [error, setError] = useState('');
  const [catalogOptions, setCatalogOptions] = useState({ categories: [], teams: [], seasons: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorProductId, setEditorProductId] = useState(null);
  const [operationBusy, setOperationBusy] = useState(false);
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [operationMessage, setOperationMessage] = useState('');
  const importInputRef = useRef(null);
  const visibleColumns = useMemo(() => columns.filter((column) => column.visible), [columns]);

  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    const query = { page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder };
    const cacheKey = JSON.stringify(query);
    try {
      const data = await listAdminProducts(query, { signal });
      rememberAdminProductResult(cacheKey, data);
      setResult(data);
    } catch (loadError) {
      if (loadError.name !== 'AbortError') setError(loadError.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder]);

  useEffect(() => {
    let active = true;
    Promise.all([listAdminCatalog('categories', { page: 1, limit: 100 }), listAdminCatalog('teams', { page: 1, limit: 100 }), listAdminCatalog('seasons', { page: 1, limit: 100 })])
      .then(([categories, teams, seasons]) => { if (active) setCatalogOptions({ categories: categories.items || [], teams: teams.items || [], seasons: seasons.items || [] }); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const query = { page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder };
    const cached = adminProductCache.get(JSON.stringify(query));
    if (cached && !forceRefreshRef.current) {
      setResult(cached);
      setError('');
      setLoading(false);
      refreshLockRef.current = false;
      return undefined;
    }
    forceRefreshRef.current = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadProducts(controller.signal), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadProducts, refreshKey, page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder]);

  useEffect(() => {
    localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(columns.filter((column) => column.visible).map((column) => column.key)));
  }, [columns]);

  useEffect(() => {
    function closeColumnMenu(event) {
      if (event.key === 'Escape') setShowColumns(false);
    }
    window.addEventListener('keydown', closeColumnMenu);
    return () => window.removeEventListener('keydown', closeColumnMenu);
  }, []);


  function handleRefresh() {
    if (refreshLockRef.current || loading || operationBusy) return;
    refreshLockRef.current = true;
    forceRefreshRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }


  async function handleProductStatus(product) {
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { await updateAdminProductStatus(product.id, product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'); adminProductCache.clear(); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleBulkDelete() {
    if (selectedIds.length > 100) { setError('Chỉ có thể xóa tối đa 100 sản phẩm mỗi lần.'); return; }
    if (!selectedIds.length || !window.confirm('Xóa ' + selectedIds.length + ' sản phẩm? Sản phẩm có lịch sử đơn hàng hoặc điều chỉnh kho sẽ bị từ chối xóa.')) return;
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { const data = await bulkDeleteAdminProducts(selectedIds); setOperationMessage('Xóa hoàn tất: ' + data.summary.deletedCount + ' đã xóa, ' + data.summary.failedCount + ' không thể xóa do ràng buộc dữ liệu.'); setSelectedIds([]); adminProductCache.clear(); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleExportProducts() {
    setOperationBusy(true); setError(''); setOperationMessage('');
    try {
      const file = await exportAdminProducts({ keyword: keyword.trim(), status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder, format: exportFormat });
      const url = window.URL.createObjectURL(file.blob); const anchor = document.createElement('a');
      anchor.href = url; anchor.download = file.filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      setOperationMessage('Đã xuất ' + file.filename + '. Giới hạn 5.000 sản phẩm mỗi lần xuất.');
    } catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleImportProducts(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('File nhập không được vượt quá 10 MB.'); return; }
    setOperationBusy(true); setError(''); setOperationMessage('');
    try {
      const form = new FormData(); form.append('file', file);
      const data = await importAdminProducts(form);
      setOperationMessage('Nhập hoàn tất: ' + data.summary.importedCount + '/' + data.summary.totalRecords + ' thành công, ' + data.summary.failedCount + ' thất bại. Biến thể nhập vào được khởi tạo tồn kho 0.');
      if (data.failedRecordsDownload?.content) {
        const blob = new Blob([data.failedRecordsDownload.content], { type: data.failedRecordsDownload.contentType || 'application/json' });
        const url = window.URL.createObjectURL(blob); const anchor = document.createElement('a');
        anchor.href = url; anchor.download = data.failedRecordsDownload.fileName || 'product-import-errors.json';
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
      adminProductCache.clear(); setRefreshKey((value) => value + 1);
    } catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }

  function toggleColumn(key) {
    setColumns((current) => current.map((column) => column.key === key ? { ...column, visible: !column.visible } : column));
  }

  function renderCell(product, key) {
    switch (key) {
      case 'productCode': return <span className="code-text">{product.productCode}</span>;
      case 'name': return <span className="product-name">{product.name}</span>;
      case 'category': return product.category?.name || '—';
      case 'team': return product.team?.name || '—';
      case 'season': return product.season?.name || '—';
      case 'shirtType': return product.shirtType || '—';
      case 'price': return <strong>{formatPrice(product.price)}</strong>;
      case 'status': return <span className={`status-pill ${product.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>{product.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}</span>;
      case 'updatedAt': return formatDate(product.updatedAt);
      default: return '—';
    }
  }

  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar">
          <div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Sản phẩm</strong></div>
          <div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div>
        </header>
        <section className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">CATALOG / INVENTORY</p><h1>Quản lý sản phẩm</h1><p className="muted">Quản lý danh mục áo đấu, thông tin bán hàng và trạng thái kinh doanh.</p></div>
            <div className="heading-actions product-heading-actions">
              <div className="product-heading-primary">
                <AdminRefreshButton loading={loading || operationBusy} onRefresh={handleRefresh} />
                <button className="btn btn-primary catalog-create" type="button" onClick={() => { setEditorProductId(null); setEditorOpen(true); }}>＋ Thêm sản phẩm</button>
              </div>
              <div className="product-heading-tools" aria-label="Công cụ nhập xuất dữ liệu">
                <span className="product-heading-tools-label">DỮ LIỆU</span>
                <div className="product-heading-tool-group">
                  <select className="form-select form-select-sm" aria-label="Định dạng xuất sản phẩm" value={exportFormat} onChange={(event) => setExportFormat(event.target.value)} disabled={operationBusy}><option value="xlsx">Excel (.xlsx)</option><option value="json">JSON (.json)</option><option value="xml">XML (.xml)</option></select>
                  <button className="btn btn-sm btn-outline-secondary" type="button" disabled={operationBusy} onClick={handleExportProducts}>↓ Xuất file</button>
                </div>
                <span className="product-heading-tools-divider" aria-hidden="true" />
                <button className="btn btn-sm btn-outline-secondary product-import-button" type="button" disabled={operationBusy} onClick={() => importInputRef.current?.click()}>↑ Nhập dữ liệu</button>
                <input ref={importInputRef} type="file" accept=".xlsx,.json,.xml" hidden onChange={handleImportProducts} />
              </div>
            </div>
          </div>
          <div className="summary-strip">
            <div><span>KẾT QUẢ PHÙ HỢP</span><strong>{result.pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Sản phẩm theo bộ lọc hiện tại</small></div>
            <div><span>TRANG HIỆN TẠI</span><strong>{result.pagination.page} <i>/ {Math.max(result.pagination.totalPages, 1)}</i></strong><small>Điều hướng danh sách</small></div>
            <div><span>HIỂN THỊ MỖI TRANG</span><strong>{limit}</strong><small>Số sản phẩm mỗi trang</small></div>
          </div>
          <section className="table-panel">
            <div className="toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input ref={searchRef} value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Tìm tên, mã, đội bóng…" aria-label="Tìm kiếm sản phẩm" /><kbd>/</kbd></div>
              <select className="form-select filter-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Lọc trạng thái">
                <option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option>
              </select>
              <select className="form-select filter-select" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }} aria-label="Lọc danh mục"><option value="">Mọi danh mục</option>{catalogOptions.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={teamId} onChange={(event) => { setTeamId(event.target.value); setPage(1); }} aria-label="Lọc đội bóng"><option value="">Mọi đội bóng</option>{catalogOptions.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={seasonId} onChange={(event) => { setSeasonId(event.target.value); setPage(1); }} aria-label="Lọc mùa giải"><option value="">Mọi mùa giải</option>{catalogOptions.seasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={shirtType} onChange={(event) => { setShirtType(event.target.value); setPage(1); }} aria-label="Lọc loại áo"><option value="">Mọi loại áo</option><option value="HOME">Sân nhà</option><option value="AWAY">Sân khách</option><option value="THIRD">Áo thứ ba</option></select>
              <select className="form-select filter-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sắp xếp theo">
                <option value="createdAt">Ngày tạo</option><option value="name">Tên sản phẩm</option><option value="productCode">Mã sản phẩm</option><option value="price">Giá bán</option><option value="updatedAt">Ngày cập nhật</option>
              </select>
              <button className="btn btn-light border" type="button" onClick={() => setSortOrder((value) => value === 'asc' ? 'desc' : 'asc')} title="Đổi chiều sắp xếp">{sortOrder === 'asc' ? '↑' : '↓'}</button>
              <div className="column-menu-wrap">
                <button className="btn btn-light border" type="button" onClick={() => setShowColumns((value) => !value)} aria-expanded={showColumns}>☷ Cột</button>
                {showColumns && <div className="column-menu"><strong>Hiển thị cột</strong>
                  {columns.map((column) => <label key={column.key} className="column-option"><input type="checkbox" checked={column.visible} onChange={() => toggleColumn(column.key)} />{column.label}</label>)}
                  <button className="btn btn-sm btn-link px-0" type="button" onClick={() => setColumns(DEFAULT_COLUMNS)}>Khôi phục mặc định</button>
                </div>}
              </div>
            </div>
            {operationMessage && <div className="alert alert-info m-3" role="status">{operationMessage}</div>}
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            {selectedIds.length > 0 && <div className="product-bulk-toolbar"><strong>Đã chọn {selectedIds.length} sản phẩm</strong><button className="btn btn-sm btn-outline-danger" type="button" disabled={operationBusy} onClick={handleBulkDelete}>Xóa hàng loạt</button><button className="btn btn-sm btn-link" type="button" onClick={() => setSelectedIds([])}>Bỏ chọn</button></div>}
            <div className="table-responsive">
              <table className="table product-table align-middle mb-0">
                <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả sản phẩm trên trang" checked={result.items.length > 0 && result.items.every((item) => selectedIds.includes(item.id))} onChange={(event) => setSelectedIds((current) => event.target.checked ? Array.from(new Set([...current, ...result.items.map((item) => item.id)])) : current.filter((id) => !result.items.some((item) => item.id === id)))} /></th>{visibleColumns.map((column) => <th key={column.key}>{column.label}</th>)}<th className="text-end">THAO TÁC</th></tr></thead>
                <tbody>
                  {loading && result.items.length === 0 && <tr><td colSpan={visibleColumns.length + 2} className="empty-state">Đang tải dữ liệu sản phẩm…</td></tr>}
                  {!loading && result.items.length === 0 && <tr><td colSpan={visibleColumns.length + 2} className="empty-state">Không tìm thấy sản phẩm phù hợp.</td></tr>}
                  {result.items.map((product) => <tr key={product.id}>
                    <td><input type="checkbox" aria-label={'Chọn ' + product.name} checked={selectedIds.includes(product.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /></td>
                    {visibleColumns.map((column) => <td key={column.key}>{renderCell(product, column.key)}</td>)}
                    <td><div className="product-row-actions"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => { setEditorProductId(product.id); setEditorOpen(true); }}>Sửa</button><button className={'btn btn-sm ' + (product.status === 'ACTIVE' ? 'btn-outline-danger' : 'btn-outline-success')} type="button" disabled={operationBusy} onClick={() => handleProductStatus(product)}>{product.status === 'ACTIVE' ? 'Ngừng bán' : 'Kích hoạt'}</button></div></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <footer className="table-footer">
              <span>Hiển thị {result.items.length} / {result.pagination.totalItems} sản phẩm</span>
              <div className="pagination-controls">
                <select className="form-select form-select-sm page-size" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }}><option value={10}>10 / trang</option><option value={15}>15 / trang</option></select>
                <button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button>
                <span className="page-number">{page}</span>
                <button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= result.pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button>
              </div>
            </footer>
          </section>
          <p className="keyboard-hint">Phím tắt toàn website: <kbd>/</kbd> tìm kiếm <kbd>G</kbd> rồi <kbd>H/S/C</kbd> điều hướng <kbd>?</kbd> trợ giúp.</p>
        </section>
      </main>
      {editorOpen && <AdminProductEditorDialog productId={editorProductId} catalogOptions={catalogOptions} onClose={() => setEditorOpen(false)} onSaved={() => { setEditorOpen(false); adminProductCache.clear(); setSelectedIds([]); setRefreshKey((value) => value + 1); }} />}
    </div>
  );
}



function AdminCatalogWorkspace({ account, onLogout }) {
  const [entity, setEntity] = useState('categories');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', teamType: 'CLUB', seasonType: 'CLUB', startYear: '', endYear: '' });
  const [formError, setFormError] = useState('');

  const isCategory = entity === 'categories';
  const isTeam = entity === 'teams';
  const isSeason = entity === 'seasons';
  const title = isCategory ? 'Danh mục áo' : isTeam ? 'Đội bóng' : 'Mùa giải';
  const columnCount = isSeason || isTeam ? 6 : 5;
  const seasonPreview = form.seasonType === 'CLUB'
    ? (form.startYear && form.endYear ? `${form.startYear}/${String(form.endYear).slice(-2)}` : '')
    : form.startYear;

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      listAdminCatalog(entity, { page, limit: 10, keyword, status }, { signal: controller.signal })
        .then(setResult)
        .catch((loadError) => { if (loadError.name !== 'AbortError') setError(loadError.message); })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
            refreshLockRef.current = false;
          }
        });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [entity, page, keyword, status, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function openCreate() {
    setEditing({ id: null });
    setForm({ name: '', description: '', teamType: 'CLUB', seasonType: 'CLUB', startYear: '', endYear: '' });
    setFormError('');
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description || '',
      teamType: item.teamType || 'CLUB',
      seasonType: item.seasonType || 'CLUB',
      startYear: item.startYear === undefined ? '' : String(item.startYear),
      endYear: item.endYear === undefined ? '' : String(item.endYear),
    });
    setFormError('');
  }

  async function saveEntry(event) {
    event.preventDefault();
    const payload = { description: form.description.trim() || null };

    if (isSeason) {
      const startYear = Number(form.startYear);
      const endYear = form.seasonType === 'NATIONAL' ? startYear : Number(form.endYear);
      if (!form.startYear.trim() || !Number.isInteger(startYear) || !Number.isInteger(endYear)) {
        setFormError('Vui lòng nhập năm hợp lệ.');
        return;
      }
      if (form.seasonType === 'CLUB' && endYear !== startYear + 1) {
        setFormError('Mùa giải CLB phải kéo dài qua hai năm liên tiếp, ví dụ 2025/26.');
        return;
      }
      if (form.seasonType === 'NATIONAL' && endYear !== startYear) {
        setFormError('Mùa giải đội tuyển quốc gia chỉ dùng một năm, ví dụ 2026.');
        return;
      }
      payload.seasonType = form.seasonType;
      payload.startYear = startYear;
      payload.endYear = endYear;
    } else {
      if (!form.name.trim()) {
        setFormError(isCategory ? 'Vui lòng nhập tên danh mục.' : 'Vui lòng nhập tên đội bóng.');
        return;
      }
      payload.name = form.name.trim();
      if (isTeam) payload.teamType = form.teamType;
    }

    setSaving(true);
    setFormError('');
    try {
      if (editing.id) await updateAdminCatalogEntry(entity, editing.id, payload);
      else await createAdminCatalogEntry(entity, payload);
      setEditing(null);
      setRefreshKey((value) => value + 1);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateAdminCatalogStatus(entity, item.id, nextStatus);
      setResult((current) => ({ ...current, items: current.items.map((entry) => entry.id === item.id ? { ...entry, status: nextStatus } : entry) }));
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>{title}</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">CATALOG MANAGEMENT</p><h1>{title}</h1><p className="muted">Quản lý dữ liệu nền được sử dụng khi tạo và phân loại sản phẩm.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><button className="btn btn-primary catalog-create" type="button" onClick={openCreate}>＋ Thêm mới</button></div></div>
          <div className="catalog-tabs" role="tablist" aria-label="Loại dữ liệu">
            <button type="button" className={isCategory ? 'active' : ''} aria-selected={isCategory} role="tab" onClick={() => { setEntity('categories'); setPage(1); }}>Danh mục áo</button>
            <button type="button" className={isTeam ? 'active' : ''} aria-selected={isTeam} role="tab" onClick={() => { setEntity('teams'); setPage(1); }}>Đội bóng</button>
            <button type="button" className={isSeason ? 'active' : ''} aria-selected={isSeason} role="tab" onClick={() => { setEntity('seasons'); setPage(1); }}>Mùa giải</button>
          </div>
          <div className="summary-strip catalog-summary"><div><span>TỔNG BẢN GHI</span><strong>{result.pagination.totalItems.toLocaleString('vi-VN')}</strong><small>{title} theo điều kiện hiện tại</small></div><div><span>TRANG HIỆN TẠI</span><strong>{result.pagination.page} <i>/ {Math.max(result.pagination.totalPages, 1)}</i></strong><small>Phân trang dữ liệu</small></div><div><span>ĐANG HIỂN THỊ</span><strong>{result.items.length}</strong><small>Bản ghi trên trang này</small></div></div>
          <section className="table-panel">
            <div className="toolbar catalog-toolbar"><div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder={isCategory ? 'Tìm tên danh mục…' : isTeam ? 'Tìm tên đội bóng…' : 'Tìm tên mùa giải…'} aria-label="Tìm kiếm" /></div><select className="form-select filter-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select></div>
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>TÊN</th>{isTeam && <th>PHÂN LOẠI</th>}{isSeason && <th>LOẠI</th>}<th>MÔ TẢ</th><th>TRẠNG THÁI</th><th>CẬP NHẬT</th><th className="text-end">THAO TÁC</th></tr></thead><tbody>
              {loading && result.items.length === 0 && <tr><td colSpan={columnCount} className="empty-state">Đang tải dữ liệu…</td></tr>}
              {!loading && result.items.length === 0 && <tr><td colSpan={columnCount} className="empty-state">Chưa có dữ liệu phù hợp.</td></tr>}
              {result.items.map((item) => <tr key={item.id}><td><span className="product-name">{item.name}</span></td>{isTeam && <td>{item.teamType === 'NATIONAL' ? 'Đội tuyển quốc gia' : 'Câu lạc bộ'}</td>}{isSeason && <td>{item.seasonType === 'NATIONAL' ? 'Đội tuyển quốc gia' : 'Câu lạc bộ'}</td>}<td className="catalog-description">{item.description || '—'}</td><td><span className={`status-pill ${item.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>{item.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}</span></td><td>{formatDate(item.updatedAt)}</td><td><div className="catalog-row-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openEdit(item)}>Sửa</button><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => toggleStatus(item)}>{item.status === 'ACTIVE' ? 'Ngừng' : 'Kích hoạt'}</button></div></td></tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {result.pagination.totalItems} bản ghi</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= result.pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
          </section>
        </section>
      </main>
      {editing && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setEditing(null)}><section className="catalog-dialog" role="dialog" aria-modal="true" aria-labelledby="catalog-dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><h2 id="catalog-dialog-title">{editing.id ? 'Chỉnh sửa' : 'Thêm'} {isCategory ? 'danh mục' : isTeam ? 'đội bóng' : 'mùa giải'}</h2><button type="button" className="btn-close" onClick={() => setEditing(null)} aria-label="Đóng" disabled={saving} /></div><form onSubmit={saveEntry}>
        {isCategory && <><label htmlFor="catalog-name">Tên danh mục</label><input id="catalog-name" className="form-control" maxLength="100" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Nhập tên danh mục áo…" autoFocus required /></>}
        {isTeam && <><label htmlFor="catalog-name">Tên đội bóng</label><input id="catalog-name" className="form-control" maxLength="100" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} autoFocus required /><label htmlFor="team-type">Phân loại đội bóng</label><select id="team-type" className="form-select" value={form.teamType} onChange={(event) => setForm((current) => ({ ...current, teamType: event.target.value }))}><option value="CLUB">Câu lạc bộ</option><option value="NATIONAL">Đội tuyển quốc gia</option></select></>}
        {isSeason && <><label htmlFor="season-type">Loại mùa giải</label><select id="season-type" className="form-select" value={form.seasonType} onChange={(event) => setForm((current) => ({ ...current, seasonType: event.target.value, endYear: event.target.value === 'NATIONAL' ? current.startYear : String(Number(current.startYear || 0) + 1) }))}><option value="CLUB">Câu lạc bộ</option><option value="NATIONAL">Đội tuyển quốc gia</option></select><div className="season-year-fields"><div><label htmlFor="season-start-year">{form.seasonType === 'CLUB' ? 'Năm bắt đầu' : 'Năm'}</label><input id="season-start-year" className="form-control" type="number" min="1900" max="2200" step="1" value={form.startYear} onChange={(event) => setForm((current) => ({ ...current, startYear: event.target.value, endYear: current.seasonType === 'NATIONAL' ? event.target.value : String(Number(event.target.value || 0) + 1) }))} required /></div>{form.seasonType === 'CLUB' && <div><label htmlFor="season-end-year">Năm kết thúc</label><input id="season-end-year" className="form-control" type="number" min="1900" max="2200" step="1" value={form.endYear} onChange={(event) => setForm((current) => ({ ...current, endYear: event.target.value }))} required /></div>}</div><label htmlFor="season-name-preview">Tên mùa giải</label><input id="season-name-preview" className="form-control" value={seasonPreview} readOnly /></>}
        <label htmlFor="catalog-description">Mô tả</label><textarea id="catalog-description" className="form-control" rows="4" maxLength="2000" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />{formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)} disabled={saving}>Hủy</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button></div></form></section></div>}
    </div>
  );
}


function AdminInventoryWorkspace({ account, onLogout }) {
  const [view, setView] = useState('stock');
  const [keyword, setKeyword] = useState('');
  const [size, setSize] = useState('');
  const [variantStatus, setVariantStatus] = useState('');
  const [productStatus, setProductStatus] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [outOfStock, setOutOfStock] = useState(false);
  const [sourceType, setSourceType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [stockResult, setStockResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 }, lowStockThreshold: 5 });
  const [historyResult, setHistoryResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [stockQuantity, setStockQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      const load = view === 'stock'
        ? listAdminInventory({
            page, limit: 10, keyword: keyword.trim(), size,
            variantStatus, productStatus, lowStock, outOfStock,
          }, { signal: controller.signal }).then(setStockResult)
        : listAdminInventoryAdjustments({
            page, limit: 10, sourceType,
            from: from ? new Date(from + 'T00:00:00.000Z').toISOString() : '',
            to: to ? new Date(to + 'T23:59:59.999Z').toISOString() : '',
          }, { signal: controller.signal }).then(setHistoryResult);
      load.catch((loadError) => {
        if (loadError.name !== 'AbortError') setError(loadError.message);
      }).finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          refreshLockRef.current = false;
        }
      });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [view, page, keyword, size, variantStatus, productStatus, lowStock, outOfStock, sourceType, from, to, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function changeView(nextView) {
    if (nextView === view) return;
    setView(nextView);
    setPage(1);
    setError('');
  }

  function openStockEditor(item) {
    setEditing(item);
    setStockQuantity(String(item.stockQuantity));
    setFormError('');
  }

  async function saveStock(event) {
    event.preventDefault();
    const nextQuantity = Number(stockQuantity);
    if (!stockQuantity.trim() || !Number.isSafeInteger(nextQuantity) || nextQuantity < 0 || nextQuantity > 2147483647) {
      setFormError('Số lượng tồn phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await adjustAdminVariantStock(editing.productId, editing.id, nextQuantity);
      setEditing(null);
      setView('stock');
      setPage(1);
      setRefreshKey((value) => value + 1);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  const stockPagination = stockResult.pagination;
  const historyPagination = historyResult.pagination;
  const threshold = 5;
  const sourceLabels = {
    MANUAL: 'Điều chỉnh thủ công',
    ORDER_CREATED: 'Tạo đơn hàng',
    ORDER_CANCELLED: 'Hủy đơn hàng',
    ORDER_REJECTED: 'Từ chối đơn hàng',
    DELIVERY_FAILURE_CANCELLED: 'Giao hàng thất bại',
  };

  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Kho hàng</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">INVENTORY / STOCK CONTROL</p><h1>Quản lý kho hàng</h1><p className="muted">Theo dõi số lượng tồn theo từng kích cỡ và kiểm tra lịch sử biến động kho.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /></div></div>
          <div className="inventory-tabs" role="tablist" aria-label="Chế độ quản lý kho">
            <button type="button" role="tab" aria-selected={view === 'stock'} className={view === 'stock' ? 'active' : ''} onClick={() => changeView('stock')}>Tồn kho hiện tại</button>
            <button type="button" role="tab" aria-selected={view === 'history'} className={view === 'history' ? 'active' : ''} onClick={() => changeView('history')}>Lịch sử điều chỉnh</button>
          </div>
          {view === 'stock' ? <>
            <div className="summary-strip inventory-summary">
              <div><span>TỔNG BIẾN THỂ</span><strong>{stockPagination.totalItems.toLocaleString('vi-VN')}</strong><small>Theo điều kiện lọc hiện tại</small></div>
              <div><span>SẮP HẾT HÀNG</span><strong>1–4</strong><small>Số lượng tồn của mỗi biến thể</small></div>
              <div><span>ĐANG HIỂN THỊ</span><strong>{stockResult.items.length}</strong><small>Biến thể trên trang này</small></div>
            </div>
            <section className="table-panel">
              <div className="toolbar inventory-toolbar">
                <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Tìm tên hoặc mã sản phẩm…" aria-label="Tìm sản phẩm trong kho" /></div>
                <input className="form-control inventory-size-filter" value={size} onChange={(event) => { setSize(event.target.value); setPage(1); }} placeholder="Kích cỡ" aria-label="Lọc kích cỡ" />
                <select className="form-select filter-select" value={variantStatus} onChange={(event) => { setVariantStatus(event.target.value); setPage(1); }} aria-label="Trạng thái biến thể"><option value="">Mọi trạng thái biến thể</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select>
                <select className="form-select filter-select" value={productStatus} onChange={(event) => { setProductStatus(event.target.value); setPage(1); }} aria-label="Trạng thái sản phẩm"><option value="">Mọi trạng thái sản phẩm</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option></select>
                <label className="inventory-check"><input type="checkbox" checked={lowStock} onChange={(event) => { setLowStock(event.target.checked); setOutOfStock(false); setPage(1); }} /> Sắp hết</label>
                <label className="inventory-check"><input type="checkbox" checked={outOfStock} onChange={(event) => { setOutOfStock(event.target.checked); setLowStock(false); setPage(1); }} /> Hết hàng</label>
              </div>
              {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
              <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>SẢN PHẨM</th><th>MÃ</th><th>KÍCH CỠ</th><th>TỒN KHO</th><th>TRẠNG THÁI</th><th>CẬP NHẬT</th><th className="text-end">THAO TÁC</th></tr></thead><tbody>
                {loading && stockResult.items.length === 0 && <tr><td colSpan="7" className="empty-state">Đang tải dữ liệu tồn kho…</td></tr>}
                {!loading && stockResult.items.length === 0 && <tr><td colSpan="7" className="empty-state">Không tìm thấy biến thể phù hợp.</td></tr>}
                {stockResult.items.map((item) => <tr key={item.id}><td><span className="product-name">{item.product.name}</span></td><td><span className="code-text">{item.product.productCode}</span></td><td>{item.size}</td><td><strong className={item.stockQuantity === 0 ? 'inventory-quantity is-empty' : item.stockQuantity < threshold ? 'inventory-quantity is-low' : 'inventory-quantity'}>{item.stockQuantity.toLocaleString('vi-VN')}</strong></td><td><span className={'status-pill ' + (item.status === 'ACTIVE' ? 'is-active' : 'is-inactive')}>{item.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}</span></td><td>{formatDate(item.updatedAt)}</td><td><div className="catalog-row-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openStockEditor(item)}>Điều chỉnh</button></div></td></tr>)}
              </tbody></table></div>
              <footer className="table-footer"><span>Hiển thị {stockResult.items.length} / {stockPagination.totalItems} biến thể</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= stockPagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
            </section>
          </> : <>
            <div className="summary-strip inventory-summary">
              <div><span>TỔNG BẢN GHI</span><strong>{historyPagination.totalItems.toLocaleString('vi-VN')}</strong><small>Lịch sử theo bộ lọc hiện tại</small></div>
              <div><span>TRANG HIỆN TẠI</span><strong>{historyPagination.page} <i>/ {Math.max(historyPagination.totalPages, 1)}</i></strong><small>Phân trang lịch sử</small></div>
              <div><span>ĐANG HIỂN THỊ</span><strong>{historyResult.items.length}</strong><small>Giao dịch trên trang này</small></div>
            </div>
            <section className="table-panel">
              <div className="toolbar inventory-history-toolbar">
                <select className="form-select filter-select" value={sourceType} onChange={(event) => { setSourceType(event.target.value); setPage(1); }} aria-label="Lọc loại điều chỉnh"><option value="">Tất cả nguồn biến động</option>{Object.entries(sourceLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select>
                <label className="inventory-date-filter"><span>Từ ngày</span><input className="form-control" type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
                <label className="inventory-date-filter"><span>Đến ngày</span><input className="form-control" type="date" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
              </div>
              {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
              <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>THỜI GIAN</th><th>SẢN PHẨM</th><th>KÍCH CỠ</th><th>NGUỒN</th><th>TRƯỚC ĐÓ</th><th>SAU ĐÓ</th><th>THAY ĐỔI</th><th>MÃ ĐƠN</th></tr></thead><tbody>
                {loading && historyResult.items.length === 0 && <tr><td colSpan="8" className="empty-state">Đang tải lịch sử kho…</td></tr>}
                {!loading && historyResult.items.length === 0 && <tr><td colSpan="8" className="empty-state">Chưa có lịch sử điều chỉnh phù hợp.</td></tr>}
                {historyResult.items.map((item) => { const delta = item.quantityAfter - item.quantityBefore; return <tr key={item.id}><td>{formatDate(item.createdAt)}</td><td><span className="product-name">{item.product.name}</span><small className="inventory-subline">{item.product.productCode}</small></td><td>{item.size}</td><td><span className="inventory-source">{sourceLabels[item.sourceType] || item.sourceType}</span></td><td>{item.quantityBefore.toLocaleString('vi-VN')}</td><td>{item.quantityAfter.toLocaleString('vi-VN')}</td><td><strong className={'inventory-delta ' + (delta > 0 ? 'is-positive' : delta < 0 ? 'is-negative' : '')}>{delta > 0 ? '+' : ''}{delta.toLocaleString('vi-VN')}</strong></td><td>{item.orderId ? <span className="code-text">{item.orderId.slice(0, 8).toUpperCase()}</span> : '—'}</td></tr>; })}
              </tbody></table></div>
              <footer className="table-footer"><span>Hiển thị {historyResult.items.length} / {historyPagination.totalItems} giao dịch</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= historyPagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
            </section>
          </>}
        </section>
      </main>
      {editing && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setEditing(null)}><section className="catalog-dialog inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="inventory-dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><h2 id="inventory-dialog-title">Điều chỉnh tồn kho</h2><button type="button" className="btn-close" onClick={() => !saving && setEditing(null)} aria-label="Đóng" disabled={saving} /></div><p className="inventory-edit-product">{editing.product.name} <span>{editing.product.productCode} · Size {editing.size}</span></p><div className="inventory-current-stock"><span>SỐ LƯỢNG HIỆN TẠI</span><strong>{editing.stockQuantity.toLocaleString('vi-VN')}</strong></div><form onSubmit={saveStock}><label htmlFor="inventory-stock-quantity">Số lượng tồn mới</label><input id="inventory-stock-quantity" className="form-control" type="number" min="0" max="2147483647" step="1" value={stockQuantity} onChange={(event) => setStockQuantity(event.target.value)} autoFocus required /><p className="inventory-dialog-hint">Hệ thống sẽ ghi nhận biến động loại MANUAL và lưu lịch sử điều chỉnh.</p>{formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)} disabled={saving}>Hủy</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Đang cập nhật…' : 'Xác nhận điều chỉnh'}</button></div></form></section></div>}
    </div>
  );
}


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
  bankPayment: { label: 'Xác nhận đã nhận chuyển khoản', endpoint: 'confirm-bank-transfer', bankTransfer: true },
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
  const [bankConfirmedAmount, setBankConfirmedAmount] = useState('');
  const [bankTransferReference, setBankTransferReference] = useState('');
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
    setActionDraft({ key, orderId: selectedOrder.id }); setActionReason(''); setBankConfirmedAmount(String(selectedOrder.totalAmount || '')); setBankTransferReference(''); setActionError('');
  }

  async function submitAction(event) {
    event.preventDefault();
    if (!actionDraft) return;
    const action = ORDER_ACTIONS[actionDraft.key];
    if (action.reason && !actionReason.trim()) { setActionError('Vui lòng nhập lý do xử lý.'); return; }
    setActionBusy(true); setActionError('');
    try {
      const body = action.bankTransfer
        ? { confirmedAmount: Number(bankConfirmedAmount), ...(bankTransferReference.trim() ? { transferReference: bankTransferReference.trim() } : {}) }
        : action.reason ? { reason: actionReason.trim() } : undefined;
      await performAdminOrderAction(actionDraft.orderId, action.endpoint, body);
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
    <div className="admin-shell">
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
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>MÃ ĐƠN</th><th>KHÁCH HÀNG</th><th>NGÀY ĐẶT</th><th>TRẠNG THÁI</th><th>THANH TOÁN</th><th className="text-end">TỔNG TIỀN</th><th className="text-end">CHI TIẾT</th></tr></thead><tbody>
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
          <div className="order-detail-table-wrap"><table className="table product-table align-middle mb-0"><thead><tr><th>SẢN PHẨM</th><th>SIZE</th><th>SL</th><th className="text-end">THÀNH TIỀN</th></tr></thead><tbody>{order.orderItems.map(item => <tr key={item.id}><td><strong className="product-name">{item.productNameSnapshot}</strong><small className="order-subline">{item.productCodeSnapshot} · {item.shirtTypeSnapshot}</small></td><td>{item.sizeSnapshot}</td><td>{item.quantity}</td><td className="text-end">{formatPrice(item.lineTotal)}</td></tr>)}</tbody></table></div>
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
      {actionDraft && <div className="modal-backdrop-custom order-action-overlay" role="presentation"><section className="catalog-dialog order-action-dialog" role="dialog" aria-modal="true" aria-labelledby="order-action-title"><div className="dialog-heading"><h2 id="order-action-title">{ORDER_ACTIONS[actionDraft.key].label}</h2></div><form onSubmit={submitAction}>{ORDER_ACTIONS[actionDraft.key].bankTransfer ? <><p className="muted">Đối chiếu sao kê ngân hàng trước khi xác nhận. Số tiền phải khớp tổng thanh toán của đơn.</p><label htmlFor="bank-confirmed-amount">Số tiền thực nhận (VND)</label><input id="bank-confirmed-amount" className="form-control" type="number" min="0" step="1" value={bankConfirmedAmount} onChange={event => setBankConfirmedAmount(event.target.value)} required /><label htmlFor="bank-transfer-reference" className="mt-3">Mã tham chiếu giao dịch (không bắt buộc)</label><input id="bank-transfer-reference" className="form-control" maxLength="100" value={bankTransferReference} onChange={event => setBankTransferReference(event.target.value)} /></> : ORDER_ACTIONS[actionDraft.key].reason ? <><label htmlFor="order-action-reason">Lý do xử lý</label><textarea id="order-action-reason" className="form-control" rows="4" maxLength="1000" value={actionReason} onChange={event => setActionReason(event.target.value)} placeholder="Nhập lý do (tối đa 1.000 ký tự)…" required /></> : <p className="muted">Xác nhận thực hiện thao tác này cho đơn hàng {order?.orderCode}?</p>}{actionError && <div className="alert alert-danger mt-3" role="alert">{actionError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => !actionBusy && setActionDraft(null)} disabled={actionBusy}>Quay lại</button><button type="submit" className="btn btn-primary" disabled={actionBusy}>{actionBusy ? 'Đang xử lý…' : 'Xác nhận'}</button></div></form></section></div>}
    </div>
  );
}


const CUSTOMER_STATUS_LABELS={ACTIVE:'Hoạt động',LOCKED:'Đã khóa'};
const CUSTOMER_ORDER_STATUS_LABELS={PENDING_CONFIRMATION:'Chờ xác nhận',CONFIRMED:'Đã xác nhận',REJECTED:'Đã từ chối',CANCELLED:'Đã hủy',SHIPPING:'Đang giao',DELIVERED:'Đã giao'};
function AdminCustomersWorkspace({account,onLogout}){
 const [keyword,setKeyword]=useState(''),[status,setStatus]=useState(''),[sort,setSort]=useState('newest'),[page,setPage]=useState(1),[refreshKey,setRefreshKey]=useState(0);
 const refreshLockRef=useRef(false);
 const [result,setResult]=useState({items:[],pagination:{page:1,limit:10,totalItems:0,totalPages:0}}),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [selected,setSelected]=useState(null),[detailLoading,setDetailLoading]=useState(false),[detailError,setDetailError]=useState('');
 const [orders,setOrders]=useState({items:[],pagination:{page:1,limit:10,totalItems:0,totalPages:0}}),[ordersLoading,setOrdersLoading]=useState(false);
 const [orderStatus,setOrderStatus]=useState(''),[paymentStatus,setPaymentStatus]=useState(''),[orderPage,setOrderPage]=useState(1);
 const [statusDraft,setStatusDraft]=useState(null),[reason,setReason]=useState(''),[statusBusy,setStatusBusy]=useState(false),[statusError,setStatusError]=useState('');
 const loadCustomers=useCallback(async(signal)=>{setLoading(true);setError('');try{setResult(await listAdminCustomers({page,limit:10,keyword:keyword.trim(),status,sort},{signal}));}catch(e){if(e.name!=='AbortError')setError(e.message);}finally{if(!signal?.aborted){setLoading(false);refreshLockRef.current=false;}}},[page,keyword,status,sort]);
 useEffect(()=>{const c=new AbortController(),t=window.setTimeout(()=>loadCustomers(c.signal),220);return()=>{window.clearTimeout(t);c.abort();};},[loadCustomers,refreshKey]);
 function handleRefresh(){if(refreshLockRef.current||loading)return;refreshLockRef.current=true;setLoading(true);setRefreshKey(v=>v+1);}
 async function openCustomer(id){setSelected(null);setDetailError('');setDetailLoading(true);setOrders({items:[],pagination:{page:1,limit:10,totalItems:0,totalPages:0}});setOrderStatus('');setPaymentStatus('');setOrderPage(1);try{setSelected((await getAdminCustomer(id)).customer);}catch(e){setDetailError(e.message);}finally{setDetailLoading(false);}}
 const selectedCustomerId=selected?.id;
 const loadOrders=useCallback(async()=>{if(!selectedCustomerId)return;setOrdersLoading(true);try{setOrders(await listAdminCustomerOrders(selectedCustomerId,{page:orderPage,limit:10,status:orderStatus,paymentStatus}));}catch(e){setDetailError(e.message);}finally{setOrdersLoading(false);}},[selectedCustomerId,orderPage,orderStatus,paymentStatus]);
 useEffect(()=>{if(!selectedCustomerId)return undefined;const timer=window.setTimeout(()=>loadOrders(),0);return()=>window.clearTimeout(timer);},[loadOrders,selectedCustomerId]);
 function startStatusChange(next){setStatusDraft(next);setReason('');setStatusError('');}
 async function submitStatusChange(e){e.preventDefault();if(!selected||!statusDraft)return;if(statusDraft==='LOCKED'&&!reason.trim()){setStatusError('Vui lòng nhập lý do khóa tài khoản.');return;}setStatusBusy(true);setStatusError('');try{await updateAdminCustomerStatus(selected.id,statusDraft,statusDraft==='LOCKED'?reason.trim():undefined);setSelected((await getAdminCustomer(selected.id)).customer);setStatusDraft(null);setReason('');setRefreshKey(v=>v+1);}catch(err){setStatusError(err.message);}finally{setStatusBusy(false);}}
 const p=result.pagination,c=selected,counts=c?.orderCountsByStatus||{};
 return <div className="admin-shell"><AdminSidebar account={account}/><main className="workspace">
 <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Khách hàng</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
 <section className="page-content"><div className="page-heading"><div><p className="eyebrow">CUSTOMER / ACCOUNTS</p><h1>Quản lý khách hàng</h1><p className="muted">Tra cứu hồ sơ, lịch sử mua hàng và trạng thái tài khoản.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh}/></div></div>
 <div className="summary-strip customer-summary"><div><span>TỔNG KHÁCH HÀNG</span><strong>{p.totalItems.toLocaleString('vi-VN')}</strong><small>Theo bộ lọc hiện tại</small></div><div><span>TRANG HIỆN TẠI</span><strong>{page} <i>/ {Math.max(p.totalPages,1)}</i></strong><small>10 khách hàng mỗi trang</small></div><div><span>ĐANG HIỂN THỊ</span><strong>{result.items.length}</strong><small>Khách hàng trên trang này</small></div></div>
 <section className="table-panel"><div className="toolbar customer-toolbar"><div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={e=>{setKeyword(e.target.value);setPage(1);}} placeholder="Tìm theo tên, email hoặc số điện thoại…" aria-label="Tìm khách hàng"/></div><select className="form-select filter-select" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="ACTIVE">Hoạt động</option><option value="LOCKED">Đã khóa</option></select><select className="form-select filter-select" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}} aria-label="Sắp xếp"><option value="newest">Mới tham gia</option><option value="oldest">Cũ nhất</option></select></div>
 {error&&<div className="alert alert-danger m-3" role="alert">{error}</div>}<div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>KHÁCH HÀNG</th><th>LIÊN HỆ</th><th>NGÀY THAM GIA</th><th>ĐƠN HÀNG</th><th>TRẠNG THÁI</th><th className="text-end">CHI TIẾT</th></tr></thead><tbody>
 {loading&&!result.items.length&&<tr><td colSpan="6" className="empty-state">Đang tải khách hàng…</td></tr>}{!loading&&!result.items.length&&<tr><td colSpan="6" className="empty-state">Không tìm thấy khách hàng phù hợp.</td></tr>}
 {result.items.map(x=><tr key={x.id}><td><strong className="product-name">{x.fullName}</strong><small className="customer-subline">ID: {x.id.slice(0,8)}…</small></td><td><span>{x.email}</span><small className="customer-subline">{x.phone||'Chưa cập nhật số điện thoại'}</small></td><td>{formatDate(x.createdAt)}</td><td><strong>{x.orderCount}</strong></td><td><span className={'status-pill '+(x.status==='ACTIVE'?'is-active':'is-inactive')}>{CUSTOMER_STATUS_LABELS[x.status]||x.status}</span></td><td className="text-end"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={()=>openCustomer(x.id)}>Xem hồ sơ</button></td></tr>)}
 </tbody></table></div><footer className="table-footer"><span>Hiển thị {result.items.length} / {p.totalItems} khách hàng</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" disabled={page<=1||loading} onClick={()=>setPage(v=>v-1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" disabled={page>=p.totalPages||loading} onClick={()=>setPage(v=>v+1)}>Sau</button></div></footer></section></section></main>
 {(detailLoading||detailError||c)&&<div className="modal-backdrop-custom customer-overlay" role="presentation" onClick={()=>!statusBusy&&(setSelected(null),setDetailError(''))}><section className="customer-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-detail-title" onClick={e=>e.stopPropagation()}>
 <div className="dialog-heading"><div><span className="dashboard-overline">CUSTOMER PROFILE</span><h2 id="customer-detail-title">{c?.fullName||'Chi tiết khách hàng'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={statusBusy} onClick={()=>{setSelected(null);setDetailError('');}}/></div>
 {detailLoading&&<div className="dashboard-loading">Đang tải hồ sơ khách hàng…</div>}{detailError&&<div className="alert alert-danger" role="alert">{detailError}</div>}
 {c&&<><div className="customer-profile-head"><div><span className={'status-pill '+(c.status==='ACTIVE'?'is-active':'is-inactive')}>{CUSTOMER_STATUS_LABELS[c.status]}</span><small>Tham gia {formatDate(c.createdAt)}</small></div><div>{c.status==='ACTIVE'?<button className="btn btn-sm btn-outline-danger" type="button" onClick={()=>startStatusChange('LOCKED')}>Khóa tài khoản</button>:<button className="btn btn-sm btn-primary" type="button" onClick={()=>startStatusChange('ACTIVE')}>Mở khóa tài khoản</button>}</div></div>
 <div className="customer-profile-grid"><section><span>EMAIL</span><strong>{c.email}</strong></section><section><span>SỐ ĐIỆN THOẠI</span><strong>{c.phone||'Chưa cập nhật'}</strong></section><section><span>TỔNG ĐƠN HÀNG</span><strong>{c.orderCount}</strong></section><section><span>ĐÃ GIAO THÀNH CÔNG</span><strong>{c.deliveredOrderCount}</strong></section><section><span>DOANH THU ĐÃ GIAO</span><strong>{formatPrice(c.deliveredOrderTotal)}</strong></section></div>
 <div className="customer-order-counts"><h3>PHÂN BỔ TRẠNG THÁI ĐƠN</h3><div>{Object.entries(CUSTOMER_ORDER_STATUS_LABELS).map(([k,v])=><span key={k}>{v}<strong>{counts[k]||0}</strong></span>)}</div></div>
 <div className="customer-addresses"><h3>ĐỊA CHỈ GIAO HÀNG ({c.addresses.length})</h3>{c.addresses.length?c.addresses.map(a=><div className="customer-address" key={a.id}><div><strong>{a.recipientName}</strong><span>{a.recipientPhone}</span></div><p>{[a.detailAddress,a.ward,a.province].filter(Boolean).join(', ')}</p>{a.isDefault&&<small>ĐỊA CHỈ MẶC ĐỊNH</small>}</div>):<p className="muted">Khách hàng chưa lưu địa chỉ giao hàng.</p>}</div>
 <div className="customer-orders"><div className="customer-orders-heading"><h3>LỊCH SỬ ĐƠN HÀNG</h3><span>{orders.pagination.totalItems} đơn</span></div><div className="customer-order-filters"><select className="form-select" value={orderStatus} onChange={e=>{setOrderStatus(e.target.value);setOrderPage(1);}} aria-label="Lọc trạng thái đơn"><option value="">Mọi trạng thái đơn</option>{Object.entries(CUSTOMER_ORDER_STATUS_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><select className="form-select" value={paymentStatus} onChange={e=>{setPaymentStatus(e.target.value);setOrderPage(1);}} aria-label="Lọc thanh toán"><option value="">Mọi thanh toán</option><option value="UNPAID">Chưa thanh toán</option><option value="PAID">Đã thanh toán</option></select></div>
 <div className="table-responsive customer-orders-table"><table className="table product-table align-middle mb-0"><thead><tr><th>MÃ ĐƠN</th><th>NGÀY ĐẶT</th><th>TRẠNG THÁI</th><th>THANH TOÁN</th><th className="text-end">TỔNG TIỀN</th></tr></thead><tbody>{ordersLoading&&!orders.items.length&&<tr><td colSpan="5" className="empty-state">Đang tải đơn hàng…</td></tr>}{!ordersLoading&&!orders.items.length&&<tr><td colSpan="5" className="empty-state">Chưa có đơn hàng phù hợp.</td></tr>}{orders.items.map(o=><tr key={o.id}><td><strong className="code-text">{o.orderCode}</strong><small className="customer-subline">{o.itemCount} sản phẩm</small></td><td>{formatDate(o.createdAt)}</td><td><span className={'status-pill '+(o.status==='DELIVERED'?'is-active':o.status==='REJECTED'||o.status==='CANCELLED'?'is-inactive':'is-warning')}>{CUSTOMER_ORDER_STATUS_LABELS[o.status]||o.status}</span></td><td>{o.paymentStatus==='PAID'?'Đã thanh toán':'Chưa thanh toán'}</td><td className="text-end"><strong>{formatPrice(o.totalAmount)}</strong></td></tr>)}</tbody></table></div><div className="customer-order-pagination"><span>Trang {orderPage}/{Math.max(orders.pagination.totalPages,1)}</span><div><button className="btn btn-sm btn-outline-secondary" disabled={orderPage<=1||ordersLoading} onClick={()=>setOrderPage(v=>v-1)}>Trước</button><button className="btn btn-sm btn-outline-secondary" disabled={orderPage>=orders.pagination.totalPages||ordersLoading} onClick={()=>setOrderPage(v=>v+1)}>Sau</button></div></div></div></>}
 </section></div>}
 {statusDraft&&<div className="modal-backdrop-custom customer-action-overlay" role="presentation"><section className="catalog-dialog customer-action-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-status-title"><div className="dialog-heading"><h2 id="customer-status-title">{statusDraft==='LOCKED'?'Khóa tài khoản khách hàng':'Mở khóa tài khoản khách hàng'}</h2></div><form onSubmit={submitStatusChange}>{statusDraft==='LOCKED'?<><label htmlFor="customer-lock-reason">Lý do khóa tài khoản</label><textarea id="customer-lock-reason" className="form-control" rows="4" maxLength="500" required value={reason} onChange={e=>setReason(e.target.value)} placeholder="Nhập lý do (tối đa 500 ký tự)…"/></>:<p className="muted">Xác nhận mở khóa tài khoản khách hàng này?</p>}{statusError&&<div className="alert alert-danger mt-3" role="alert">{statusError}</div>}<div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" disabled={statusBusy} onClick={()=>setStatusDraft(null)}>Quay lại</button><button className="btn btn-primary" type="submit" disabled={statusBusy}>{statusBusy?'Đang cập nhật…':'Xác nhận'}</button></div></form></section></div>}
 </div>;
}

const COUPON_STATUS_LABELS = { ACTIVE: 'Đang hoạt động', INACTIVE: 'Đã tắt' };
const COUPON_TYPE_LABELS = { PERCENTAGE: 'Phần trăm', FIXED_AMOUNT: 'Số tiền cố định' };
function couponDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}
function newCouponDraft() {
  const start = new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    code: '', description: '', discountType: 'PERCENTAGE', discountValue: '10',
    minOrderAmount: '0', maxDiscountAmount: '', startAt: couponDateInput(start),
    endAt: couponDateInput(end), usageLimit: ''
  };
}
function AdminCouponsWorkspace({ account, onLogout }) {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [discountType, setDiscountType] = useState('');
  const [sort, setSort] = useState('endingSoon');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(newCouponDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState(null);

  const loadCoupons = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminCoupons({ page, limit: 10, keyword: keyword.trim(), status, discountType, sort }, { signal });
      setResult(data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [page, keyword, status, discountType, sort]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadCoupons(controller.signal), 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadCoupons, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }
  function openCreate() {
    setEditingId(null);
    setDraft(newCouponDraft());
    setFormError('');
    setDialogOpen(true);
  }
  async function openEdit(id) {
    setEditLoading(true);
    setFormError('');
    try {
      const data = await getAdminCoupon(id);
      const coupon = data.coupon;
      setEditingId(id);
      setDraft({
        code: coupon.code,
        description: coupon.description || '',
        discountType: coupon.discountType,
        discountValue: String(coupon.discountValue),
        minOrderAmount: String(coupon.minOrderAmount),
        maxDiscountAmount: coupon.maxDiscountAmount == null ? '' : String(coupon.maxDiscountAmount),
        startAt: couponDateInput(coupon.startAt),
        endAt: couponDateInput(coupon.endAt),
        usageLimit: coupon.usageLimit == null ? '' : String(coupon.usageLimit)
      });
      setDialogOpen(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setEditLoading(false);
    }
  }
  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value, ...(field === 'discountType' && value === 'FIXED_AMOUNT' ? { maxDiscountAmount: '' } : {}) }));
  }
  async function submitCoupon(event) {
    event.preventDefault();
    setFormError('');
    const discountValue = Number(draft.discountValue);
    const minOrderAmount = Number(draft.minOrderAmount);
    const maxDiscountAmount = draft.maxDiscountAmount === '' ? null : Number(draft.maxDiscountAmount);
    const usageLimit = draft.usageLimit === '' ? null : Number(draft.usageLimit);
    if (!editingId && !/^[A-Za-z0-9_-]{1,50}$/.test(draft.code.trim())) {
      setFormError('Mã chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới (tối đa 50 ký tự).');
      return;
    }
    if (!Number.isSafeInteger(discountValue) || discountValue <= 0 ||
        (draft.discountType === 'PERCENTAGE' && discountValue > 100) ||
        (draft.discountType === 'FIXED_AMOUNT' && discountValue % VND_INPUT_STEP !== 0)) {
      setFormError('Giá trị giảm không hợp lệ. Phần trăm từ 1 đến 100; số tiền phải là bội số của 1.000 VND.');
      return;
    }
    if (!isValidVndAmount(minOrderAmount) ||
        (maxDiscountAmount !== null && !isValidVndAmount(maxDiscountAmount)) ||
        (usageLimit !== null && (!Number.isSafeInteger(usageLimit) || usageLimit < 1))) {
      setFormError('Vui lòng kiểm tra giá trị đơn tối thiểu, giảm tối đa và giới hạn lượt dùng.');
      return;
    }
    if (maxDiscountAmount !== null && draft.discountType !== 'PERCENTAGE') {
      setFormError('Chỉ áp dụng mức giảm tối đa cho mã giảm theo phần trăm.');
      return;
    }
    const startAt = new Date(draft.startAt);
    const endAt = new Date(draft.endAt);
    if (!draft.startAt || !draft.endAt || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || startAt >= endAt) {
      setFormError('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }
    const body = {
      description: draft.description.trim() || null,
      discountType: draft.discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      usageLimit
    };
    if (!editingId) body.code = draft.code.trim().toUpperCase();
    setSaving(true);
    try {
      if (editingId) await updateAdminCoupon(editingId, body);
      else await createAdminCoupon(body);
      setDialogOpen(false);
      setRefreshKey((value) => value + 1);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function toggleStatus(coupon) {
    const nextStatus = coupon.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusBusyId(coupon.id);
    setError('');
    try {
      await updateAdminCouponStatus(coupon.id, nextStatus);
      setRefreshKey((value) => value + 1);
      if (detail?.id === coupon.id) setDetail({ ...detail, status: nextStatus });
    } catch (e) {
      setError(e.message);
    } finally {
      setStatusBusyId(null);
    }
  }
  async function showDetail(id) {
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await getAdminCoupon(id);
      setDetail(data.coupon);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  }
  const pagination = result.pagination;
  const activeCount = result.items.filter((coupon) => coupon.status === 'ACTIVE').length;
  const formatDiscount = (coupon) => coupon.discountType === 'PERCENTAGE'
    ? (coupon.discountValue + '%')
    : formatPrice(coupon.discountValue);
  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Mã giảm giá</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">PROMOTION / COUPONS</p><h1>Quản lý mã giảm giá</h1><p className="muted">Tạo ưu đãi, theo dõi lượt sử dụng và kiểm soát thời gian hiệu lực.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><button className="btn btn-primary catalog-create" type="button" onClick={openCreate}>＋ Tạo mã giảm giá</button></div></div>
          <div className="summary-strip coupon-summary">
            <div><span>TỔNG MÃ THEO BỘ LỌC</span><strong>{pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Trang hiện tại có {result.items.length} mã</small></div>
            <div><span>ĐANG HOẠT ĐỘNG</span><strong>{activeCount}</strong><small>Trong danh sách đang hiển thị</small></div>
            <div><span>TRANG HIỆN TẠI</span><strong>{page} <i>/ {Math.max(pagination.totalPages, 1)}</i></strong><small>10 mã mỗi trang</small></div>
          </div>
          <section className="table-panel">
            <div className="toolbar coupon-toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1); }} placeholder="Tìm theo mã giảm giá…" aria-label="Tìm mã giảm giá" /></div>
              <select className="form-select filter-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Đã tắt</option></select>
              <select className="form-select filter-select" value={discountType} onChange={(e) => { setDiscountType(e.target.value); setPage(1); }} aria-label="Lọc loại giảm"><option value="">Mọi loại giảm</option><option value="PERCENTAGE">Phần trăm</option><option value="FIXED_AMOUNT">Số tiền cố định</option></select>
              <select className="form-select filter-select" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sắp xếp"><option value="endingSoon">Sắp hết hạn</option><option value="newest">Mới tạo</option><option value="oldest">Cũ nhất</option></select>
            </div>
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>MÃ / MÔ TẢ</th><th>MỨC GIẢM</th><th>ĐƠN TỐI THIỂU</th><th>LƯỢT DÙNG</th><th>HIỆU LỰC</th><th>TRẠNG THÁI</th><th className="text-end">THAO TÁC</th></tr></thead><tbody>
              {loading && !result.items.length && <tr><td colSpan="7" className="empty-state">Đang tải mã giảm giá…</td></tr>}
              {!loading && !result.items.length && <tr><td colSpan="7" className="empty-state">Chưa có mã giảm giá phù hợp.</td></tr>}
              {result.items.map((coupon) => <tr key={coupon.id}>
                <td><strong className="code-text">{coupon.code}</strong><small className="coupon-subline">{coupon.description || 'Không có mô tả'}</small></td>
                <td><strong className="coupon-discount">{formatDiscount(coupon)}</strong><small className="coupon-subline">{COUPON_TYPE_LABELS[coupon.discountType]}</small></td>
                <td>{formatPrice(coupon.minOrderAmount)}</td>
                <td><strong>{coupon.usedCount}</strong><small className="coupon-subline">{coupon.usageLimit == null ? 'Không giới hạn' : 'Tối đa ' + coupon.usageLimit}</small></td>
                <td><span>{formatDate(coupon.startAt)}</span><small className="coupon-subline">Đến {formatDate(coupon.endAt)}</small></td>
                <td><span className={'status-pill ' + (coupon.status === 'ACTIVE' ? 'is-active' : 'is-inactive')}>{COUPON_STATUS_LABELS[coupon.status]}</span></td>
                <td><div className="coupon-row-actions"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => showDetail(coupon.id)}>Chi tiết</button><button className="btn btn-sm btn-outline-secondary" type="button" disabled={editLoading} onClick={() => openEdit(coupon.id)}>Sửa</button><button className={'btn btn-sm ' + (coupon.status === 'ACTIVE' ? 'btn-outline-danger' : 'btn-outline-success')} type="button" disabled={statusBusyId === coupon.id} onClick={() => toggleStatus(coupon)}>{statusBusyId === coupon.id ? 'Đang lưu…' : coupon.status === 'ACTIVE' ? 'Tắt' : 'Bật'}</button></div></td>
              </tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {pagination.totalItems} mã giảm giá</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
          </section>
        </section>
      </main>
      {dialogOpen && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setDialogOpen(false)}><section className="catalog-dialog coupon-dialog" role="dialog" aria-modal="true" aria-labelledby="coupon-dialog-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">PROMOTION MANAGEMENT</span><h2 id="coupon-dialog-title">{editingId ? 'Chỉnh sửa mã giảm giá' : 'Tạo mã giảm giá mới'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={saving} onClick={() => setDialogOpen(false)} /></div>
        <form onSubmit={submitCoupon}>
          {!editingId && <><label htmlFor="coupon-code">Mã giảm giá</label><input id="coupon-code" className="form-control" required maxLength="50" value={draft.code} onChange={(e) => updateDraft('code', e.target.value.toUpperCase())} placeholder="VD: 12SPORT10" /></>}
          <label htmlFor="coupon-description">Mô tả</label><textarea id="coupon-description" className="form-control" rows="2" maxLength="2000" value={draft.description} onChange={(e) => updateDraft('description', e.target.value)} placeholder="Điều kiện hoặc nội dung ưu đãi…" />
          <div className="coupon-form-grid">
            <div><label htmlFor="coupon-type">Loại giảm</label><select id="coupon-type" className="form-select" value={draft.discountType} onChange={(e) => updateDraft('discountType', e.target.value)}><option value="PERCENTAGE">Phần trăm (%)</option><option value="FIXED_AMOUNT">Số tiền (VND)</option></select></div>
            <div><label htmlFor="coupon-value">Giá trị giảm</label><input id="coupon-value" className="form-control" type="number" min={draft.discountType === 'PERCENTAGE' ? '1' : String(VND_INPUT_STEP)} max={draft.discountType === 'PERCENTAGE' ? '100' : undefined} step={draft.discountType === 'PERCENTAGE' ? '1' : VND_INPUT_STEP} required value={draft.discountValue} onChange={(e) => updateDraft('discountValue', e.target.value)} /></div>
            <div><label htmlFor="coupon-min">Đơn tối thiểu (VND)</label><input id="coupon-min" className="form-control" type="number" min="0" step={VND_INPUT_STEP} required value={draft.minOrderAmount} onChange={(e) => updateDraft('minOrderAmount', e.target.value)} /></div>
            <div><label htmlFor="coupon-max">Giảm tối đa (VND)</label><input id="coupon-max" className="form-control" type="number" min="0" step={VND_INPUT_STEP} disabled={draft.discountType !== 'PERCENTAGE'} value={draft.discountType === 'PERCENTAGE' ? draft.maxDiscountAmount : ''} onChange={(e) => updateDraft('maxDiscountAmount', e.target.value)} placeholder="Không giới hạn" /></div>
            <div><label htmlFor="coupon-start">Bắt đầu</label><input id="coupon-start" className="form-control" type="datetime-local" required value={draft.startAt} onChange={(e) => updateDraft('startAt', e.target.value)} /></div>
            <div><label htmlFor="coupon-end">Kết thúc</label><input id="coupon-end" className="form-control" type="datetime-local" required value={draft.endAt} onChange={(e) => updateDraft('endAt', e.target.value)} /></div>
            <div><label htmlFor="coupon-limit">Giới hạn lượt dùng</label><input id="coupon-limit" className="form-control" type="number" min="1" step="1" value={draft.usageLimit} onChange={(e) => updateDraft('usageLimit', e.target.value)} placeholder="Để trống = không giới hạn" /></div>
          </div>
          <small className="product-editor-note">Các trường số tiền nhập theo bội số 1.000 VND; mức giảm phần trăm nhập số nguyên.</small>
           {editingId && <p className="coupon-edit-note">Không thể đổi mã giảm giá sau khi tạo. Trạng thái được quản lý riêng tại danh sách.</p>}
          {formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}
          <div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" disabled={saving} onClick={() => setDialogOpen(false)}>Hủy</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Tạo mã'}</button></div>
        </form>
      </section></div>}
      {(detailLoading || detail) && <div className="modal-backdrop-custom" role="presentation" onClick={() => !detailLoading && setDetail(null)}><section className="catalog-dialog coupon-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="coupon-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">COUPON DETAILS</span><h2 id="coupon-detail-title">{detail?.code || 'Đang tải…'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" onClick={() => setDetail(null)} /></div>
        {detailLoading && <div className="dashboard-loading">Đang tải chi tiết mã giảm giá…</div>}
        {detail && <div className="coupon-detail-grid"><section><span>TRẠNG THÁI</span><strong>{COUPON_STATUS_LABELS[detail.status]}</strong></section><section><span>LOẠI / GIÁ TRỊ</span><strong>{formatDiscount(detail)}</strong></section><section><span>ĐÃ SỬ DỤNG</span><strong>{detail.usedCount} / {detail.usageLimit == null ? '∞' : detail.usageLimit}</strong></section><section><span>ĐƠN TỐI THIỂU</span><strong>{formatPrice(detail.minOrderAmount)}</strong></section><section><span>GIẢM TỐI ĐA</span><strong>{detail.maxDiscountAmount == null ? 'Không giới hạn' : formatPrice(detail.maxDiscountAmount)}</strong></section><section><span>THỜI GIAN</span><strong>{formatDate(detail.startAt)} – {formatDate(detail.endAt)}</strong></section><section className="coupon-detail-description"><span>MÔ TẢ</span><strong>{detail.description || 'Không có mô tả'}</strong></section></div>}
      </section></div>}
    </div>
  );
}


const AUDIT_RESULT_LABELS = { SUCCESS: 'Thành công', FAILURE: 'Thất bại', DENIED: 'Bị từ chối' };
const AUDIT_ENTITY_LABELS = {
  PRODUCT: 'Sản phẩm', ORDER: 'Đơn hàng', ACCOUNT: 'Tài khoản', CUSTOMER: 'Khách hàng',
  INVENTORY: 'Kho hàng', COUPON: 'Mã giảm giá', CATEGORY: 'Danh mục', TEAM: 'Đội bóng',
  SEASON: 'Mùa giải', SYSTEM_CONFIGURATION: 'Cấu hình hệ thống', AUDIT_LOG: 'Nhật ký'
};
function auditActionLabel(action) {
  return String(action || '').replaceAll('_', ' ').toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}
function AdminAuditLogsWorkspace({ account, onLogout }) {
  const [filters, setFilters] = useState({ keyword: '', action: '', entityType: '', result: '', from: '', to: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [filterError, setFilterError] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [exportError, setExportError] = useState('');

  const loadLogs = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminAuditLogs({ ...appliedFilters, page, limit }, { signal });
      setResult(data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [appliedFilters, page, limit]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadLogs(controller.signal), 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadLogs, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }
  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }
  function applyFilters(event) {
    event.preventDefault();
    setFilterError('');
    if (Boolean(filters.from) !== Boolean(filters.to)) {
      setFilterError('Vui lòng chọn cả ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (filters.from && filters.from > filters.to) {
      setFilterError('Ngày bắt đầu không được sau ngày kết thúc.');
      return;
    }
    setPage(1);
    setAppliedFilters({
      keyword: filters.keyword.trim(),
      action: filters.action.trim(),
      entityType: filters.entityType,
      result: filters.result,
      from: filters.from,
      to: filters.to
    });
    setRefreshKey((value) => value + 1);
  }
  async function openDetail(id) {
    setSelected(null);
    setDetailLoading(true);
    try {
      const data = await getAdminAuditLog(id);
      setSelected(data.auditLog);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  }
  async function exportLogs() {
    setExporting(true);
    setExportError('');
    try {
      const file = await exportAdminAuditLogs(appliedFilters, exportFormat);
      const url = window.URL.createObjectURL(file.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setExportError(e.message);
    } finally {
      setExporting(false);
    }
  }
  const pagination = result.pagination;
  const successCount = result.items.filter((item) => item.result === 'SUCCESS').length;
  const failureCount = result.items.filter((item) => item.result !== 'SUCCESS').length;
  const jsonText = (value) => value == null ? 'Không có dữ liệu' : JSON.stringify(value, null, 2);
  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Nhật ký hoạt động</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">SECURITY / AUDIT TRAIL</p><h1>Nhật ký hoạt động</h1><p className="muted">Theo dõi thao tác quản trị, kết quả xử lý và dữ liệu thay đổi.</p></div><div className="heading-actions audit-heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><div className="audit-export-tools"><span className="audit-export-label">XUẤT DỮ LIỆU</span><select className="form-select audit-export-format" aria-label="Định dạng xuất nhật ký" value={exportFormat} onChange={(event) => setExportFormat(event.target.value)} disabled={exporting}><option value="xlsx">Excel (.xlsx)</option><option value="json">JSON (.json)</option><option value="xml">XML (.xml)</option></select><button className="btn btn-primary catalog-create audit-export-button" type="button" disabled={exporting} onClick={exportLogs}>{exporting ? 'Đang xuất…' : '↓ Xuất file'}</button></div></div></div>
          <div className="summary-strip audit-summary"><div><span>TỔNG BẢN GHI PHÙ HỢP</span><strong>{pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Theo bộ lọc đã áp dụng</small></div><div><span>THÀNH CÔNG TRÊN TRANG</span><strong>{successCount}</strong><small>Trong {result.items.length} bản ghi hiện tại</small></div><div><span>LỖI / TỪ CHỐI TRÊN TRANG</span><strong>{failureCount}</strong><small>Trong {result.items.length} bản ghi hiện tại</small></div></div>
          <section className="table-panel">
            <form className="toolbar audit-toolbar" onSubmit={applyFilters}>
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={filters.keyword} onChange={(e) => updateFilter('keyword', e.target.value)} placeholder="Tìm tên hoặc mã sản phẩm…" aria-label="Tìm nhật ký theo sản phẩm" /></div>
              <input className="form-control audit-action-filter" value={filters.action} onChange={(e) => updateFilter('action', e.target.value)} placeholder="Mã hành động chính xác" aria-label="Lọc theo mã hành động" />
              <select className="form-select filter-select" value={filters.entityType} onChange={(e) => updateFilter('entityType', e.target.value)} aria-label="Lọc loại đối tượng"><option value="">Mọi đối tượng</option>{Object.entries(AUDIT_ENTITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
              <select className="form-select filter-select" value={filters.result} onChange={(e) => updateFilter('result', e.target.value)} aria-label="Lọc kết quả"><option value="">Mọi kết quả</option><option value="SUCCESS">Thành công</option><option value="FAILURE">Thất bại</option><option value="DENIED">Bị từ chối</option></select>
              <label className="audit-date-filter">Từ <input className="form-control" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} /></label>
              <label className="audit-date-filter">Đến <input className="form-control" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} /></label>
              <button className="btn btn-primary audit-apply" type="submit">Áp dụng lọc</button>
              <button className="btn btn-outline-secondary audit-reset" type="button" onClick={() => { const empty = { keyword: '', action: '', entityType: '', result: '', from: '', to: '' }; setFilters(empty); setAppliedFilters({}); setFilterError(''); setPage(1); setRefreshKey((value) => value + 1); }}>Xóa lọc</button>
            </form>
            {filterError && <div className="alert alert-warning m-3" role="alert">{filterError}</div>}
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            {exportError && <div className="alert alert-danger m-3" role="alert">{exportError}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>THỜI GIAN</th><th>NGƯỜI THỰC HIỆN</th><th>HÀNH ĐỘNG</th><th>ĐỐI TƯỢNG</th><th>KẾT QUẢ</th><th className="text-end">CHI TIẾT</th></tr></thead><tbody>
              {loading && !result.items.length && <tr><td colSpan="6" className="empty-state">Đang tải nhật ký hoạt động…</td></tr>}
              {!loading && !result.items.length && <tr><td colSpan="6" className="empty-state">Không có bản ghi phù hợp.</td></tr>}
              {result.items.map((item) => <tr key={item.id}>
                <td><strong>{formatDate(item.createdAt)}</strong><small className="audit-subline">{item.id.slice(0, 8)}…</small></td>
                <td><strong className="product-name">{item.actorNameSnapshot || 'Hệ thống'}</strong><small className="audit-subline">{item.actorAccountId ? item.actorAccountId.slice(0, 8) + '…' : 'Không có tài khoản'}</small></td>
                <td><strong className="audit-action-name">{auditActionLabel(item.action)}</strong><small className="audit-subline">{item.action}</small></td>
                <td><strong>{AUDIT_ENTITY_LABELS[item.entityType] || item.entityType}</strong><small className="audit-subline">{item.entityLabelSnapshot || item.entityId || '—'}</small></td>
                <td><span className={'status-pill ' + (item.result === 'SUCCESS' ? 'is-active' : item.result === 'FAILURE' ? 'is-inactive' : 'is-warning')}>{AUDIT_RESULT_LABELS[item.result] || item.result}</span></td>
                <td className="text-end"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => openDetail(item.id)}>Xem</button></td>
              </tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {pagination.totalItems} bản ghi</span><div className="audit-pagination"><select className="form-select" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} aria-label="Số dòng mỗi trang"><option value={10}>10 / trang</option><option value={15}>15 / trang</option></select><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></div></footer>
          </section>
        </section>
      </main>
      {(detailLoading || selected) && <div className="modal-backdrop-custom" role="presentation" onClick={() => !detailLoading && setSelected(null)}><section className="catalog-dialog audit-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">AUDIT EVENT</span><h2 id="audit-detail-title">{selected ? auditActionLabel(selected.action) : 'Đang tải chi tiết…'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={detailLoading} onClick={() => setSelected(null)} /></div>
        {detailLoading && <div className="dashboard-loading">Đang tải nội dung bản ghi…</div>}
        {selected && <div className="audit-detail-content">
          <div className="audit-detail-meta"><section><span>NGƯỜI THỰC HIỆN</span><strong>{selected.actorNameSnapshot || 'Hệ thống'}</strong></section><section><span>THỜI GIAN</span><strong>{formatDate(selected.createdAt)}</strong></section><section><span>ĐỐI TƯỢNG</span><strong>{AUDIT_ENTITY_LABELS[selected.entityType] || selected.entityType} · {selected.entityLabelSnapshot || selected.entityId || '—'}</strong></section><section><span>KẾT QUẢ</span><strong>{AUDIT_RESULT_LABELS[selected.result] || selected.result}</strong></section></div>
          {selected.reason && <div className="audit-reason"><strong>LÝ DO / GHI CHÚ</strong><p>{selected.reason}</p></div>}
          <div className="audit-json-grid"><section><h3>DỮ LIỆU CŨ</h3><pre>{jsonText(selected.oldData)}</pre></section><section><h3>DỮ LIỆU MỚI</h3><pre>{jsonText(selected.newData)}</pre></section><section className="audit-json-meta"><h3>METADATA</h3><pre>{jsonText(selected.metadata)}</pre></section></div>
        </div>}
      </section></div>}
    </div>
  );
}


function AdminSettingsWorkspace({ account, onLogout }) {
  const [settings, setSettings] = useState({ shippingFee: null, lowStockThreshold: 5 });
  const [draft, setDraft] = useState({ shippingFee: '', lowStockThreshold: '5' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [clearingShipping, setClearingShipping] = useState(false);

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminSettings({ signal });
      if (signal?.aborted) return;
      setSettings(data.settings);
      setDraft({
        shippingFee: data.settings.shippingFee == null ? '' : String(data.settings.shippingFee),
        lowStockThreshold: String(data.settings.lowStockThreshold)
      });
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadSettings(controller.signal), 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadSettings, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading || saving) return;
    refreshLockRef.current = true;
    setLoading(true);
    setMessage('');
    setRefreshKey((value) => value + 1);
  }
  async function clearShippingFee() {
    if (settings.shippingFee == null || clearingShipping || saving || loading) return;
    if (!window.confirm('Xóa cấu hình phí vận chuyển mặc định? Đơn hàng đã tạo sẽ giữ nguyên phí vận chuyển snapshot.')) return;
    setClearingShipping(true); setError(''); setMessage('');
    try { const result = await clearAdminShippingFee(); setSettings(result.settings); setDraft((current) => ({ ...current, shippingFee: '' })); setMessage(result.changed ? 'Đã xóa cấu hình phí vận chuyển. Đơn hàng đã tạo không bị thay đổi.' : 'Phí vận chuyển hiện chưa được cấu hình.'); }
    catch (e) { setError(e.message); } finally { setClearingShipping(false); }
  }
  async function saveSettings(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    const body = {};
    if (draft.shippingFee !== '') {
      const shippingFee = Number(draft.shippingFee);
      if (!isValidVndAmount(shippingFee)) {
        setError('Phí vận chuyển phải là bội số của 1.000 VND.');
        return;
      }
      body.shippingFee = shippingFee;
    }
    const lowStockThreshold = Number(draft.lowStockThreshold);
    if (draft.lowStockThreshold === '' || !Number.isSafeInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 2147483647) {
      setError('Ngưỡng tồn kho phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    body.lowStockThreshold = lowStockThreshold;
    setSaving(true);
    try {
      const result = await updateAdminSettings(body);
      setSettings(result.settings);
      setDraft({
        shippingFee: result.settings.shippingFee == null ? '' : String(result.settings.shippingFee),
        lowStockThreshold: String(result.settings.lowStockThreshold)
      });
      setMessage(result.changed ? 'Đã lưu cấu hình. Thay đổi đã được ghi vào nhật ký hoạt động.' : 'Cấu hình không thay đổi; hệ thống giữ nguyên giá trị hiện tại.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Cài đặt</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">SYSTEM / BUSINESS RULES</p><h1>Cài đặt hệ thống</h1><p className="muted">Điều chỉnh các thông số vận hành được áp dụng cho đơn hàng mới và cảnh báo kho.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /></div></div>
          <div className="summary-strip settings-summary">
            <div><span>PHÍ VẬN CHUYỂN HIỆN TẠI</span><strong>{settings.shippingFee == null ? 'Chưa cấu hình' : formatPrice(settings.shippingFee)}</strong><small>Áp dụng cho đơn hàng tạo mới</small></div>
            <div><span>NGƯỠNG CẢNH BÁO TỒN KHO</span><strong>{Number(settings.lowStockThreshold).toLocaleString('vi-VN')}</strong><small>Đơn vị: sản phẩm / biến thể</small></div>
            <div><span>TRẠNG THÁI</span><strong>{loading ? 'Đang tải…' : 'Đã đồng bộ'}</strong><small>Cấu hình lấy trực tiếp từ Backend</small></div>
          </div>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {message && <div className="alert alert-success settings-success" role="status">{message}</div>}
          <form className="settings-panel" onSubmit={saveSettings}>
            <div className="settings-panel-heading"><div><span className="dashboard-overline">CHECKOUT</span><h2>Vận chuyển</h2><p>Phí này được chụp vào đơn hàng tại thời điểm tạo đơn. Đơn hàng đã tồn tại không bị thay đổi.</p></div><span className="settings-index">01</span></div>
            <div className="settings-field">
              <label htmlFor="admin-shipping-fee">Phí vận chuyển mặc định (VND)</label>
              <div className="settings-input-wrap"><input id="admin-shipping-fee" className="form-control" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step={VND_INPUT_STEP} value={draft.shippingFee} onChange={(e) => setDraft((current) => ({ ...current, shippingFee: e.target.value }))} placeholder="Chưa cấu hình" disabled={loading || saving} /><span>VND</span></div>
              <small>Chỉ nhập bội số của 1.000 VND. Dùng thao tác bên dưới để xóa cấu hình phí đã lưu.</small><div className="mt-2"><button className="btn btn-sm btn-outline-danger" type="button" onClick={clearShippingFee} disabled={settings.shippingFee == null || loading || saving || clearingShipping}>{clearingShipping ? 'Đang xóa…' : 'Xóa cấu hình phí vận chuyển'}</button></div>
            </div>
            <div className="settings-divider" />
            <div className="settings-panel-heading"><div><span className="dashboard-overline">INVENTORY</span><h2>Cảnh báo tồn kho</h2><p>Ngưỡng dùng để xác định biến thể sắp hết hàng trong khu vực quản trị.</p></div><span className="settings-index">02</span></div>
            <div className="settings-field">
              <label htmlFor="admin-low-stock">Ngưỡng tồn kho thấp</label>
              <div className="settings-input-wrap"><input id="admin-low-stock" className="form-control" type="number" min="0" max="2147483647" step="1" required value={draft.lowStockThreshold} onChange={(e) => setDraft((current) => ({ ...current, lowStockThreshold: e.target.value }))} disabled={loading || saving} /><span>đơn vị</span></div>
              <small>Giá trị 0 tắt cảnh báo theo ngưỡng; giới hạn tối đa 2.147.483.647.</small>
            </div>
            <div className="settings-actions"><span>Thay đổi thành công sẽ được ghi vào Audit Log.</span><button className="btn btn-primary" type="submit" disabled={loading || saving || clearingShipping}>{saving ? 'Đang lưu…' : 'Lưu cấu hình'}</button></div>
          </form>
        </section>
      </main>
    </div>
  );
}

function AdminDashboardWorkspace({ account, onLogout }) {
  const [period, setPeriod] = useState('day');
  const [refreshKey, setRefreshKey] = useState(0);
  const [dashboard, setDashboard] = useState(() => adminDashboardCache.get('day') || null);
  const [loading, setLoading] = useState(() => !adminDashboardCache.has('day'));
  const [error, setError] = useState('');
  const refreshLockRef = useRef(false);
  const forceRefreshRef = useRef(false);
  useEffect(() => {
    const cached = adminDashboardCache.get(period);
    if (cached && !forceRefreshRef.current) {
      setDashboard(cached);
      setError('');
      setLoading(false);
      refreshLockRef.current = false;
      return undefined;
    }
    forceRefreshRef.current = false;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      getAdminDashboard({ period }, { signal: controller.signal })
        .then((data) => {
          adminDashboardCache.set(period, data.dashboard);
          setDashboard(data.dashboard);
        })
        .catch((loadError) => { if (loadError.name !== 'AbortError') setError(loadError.message); })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
            refreshLockRef.current = false;
          }
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [period, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    forceRefreshRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }
  const trends = dashboard?.trends || [];
  const maxRevenue = Math.max(1, ...trends.map((item) => Number(item.revenue || 0)));
  const totalRevenue = trends.reduce((sum, item) => sum + Number(item.revenue || 0), 0);
  const totalOrders = trends.reduce((sum, item) => sum + Number(item.orderCount || 0), 0);
  const statusLabels = {
    PENDING_CONFIRMATION: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận',
    REJECTED: 'Bị từ chối', CANCELLED: 'Đã hủy',
    SHIPPING: 'Đang giao', DELIVERED: 'Đã giao',
  };
  const statusCounts = dashboard?.orderStatusCounts || {};
  const statusTotal = Object.values(statusCounts).reduce((sum, value) => sum + Number(value || 0), 0);
  return (
    <div className="admin-shell">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar">
          <div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Tổng quan</strong></div>
          <div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div>
        </header>
        <section className="page-content dashboard-content">
          <div className="page-heading">
            <div><p className="eyebrow">OVERVIEW / BUSINESS PERFORMANCE</p><h1>Tổng quan</h1><p className="muted">Theo dõi hoạt động kinh doanh và tình trạng vận hành cửa hàng.</p></div>
            <div className="heading-actions">
              <select className="form-select dashboard-period" value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Khoảng thời gian">
                <option value="day">7 ngày gần nhất</option><option value="month">6 tháng gần nhất</option>
              </select>
              <AdminRefreshButton loading={loading} onRefresh={handleRefresh} />
            </div>
          </div>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {loading && !dashboard && <div className="dashboard-loading">Đang tải dữ liệu tổng quan…</div>}
          {dashboard && <>
            <div className="dashboard-kpis">
              <article className="dashboard-kpi"><span>DOANH THU GHI NHẬN</span><strong>{formatCompactNumber(totalRevenue)} <small>₫</small></strong><p>Tổng theo thống kê trong kỳ</p></article>
              <article className="dashboard-kpi"><span>ĐƠN HÀNG</span><strong>{totalOrders.toLocaleString('vi-VN')}</strong><p>Số đơn theo thống kê trong kỳ</p></article>
              <article className="dashboard-kpi"><span>BIẾN THỂ ĐANG KINH DOANH</span><strong>{dashboard.inventory.activeVariantCount.toLocaleString('vi-VN')}</strong><p>Thuộc các sản phẩm đang bán</p></article>
              <article className="dashboard-kpi dashboard-kpi-alert"><span>CẢNH BÁO TỒN KHO</span><strong>{(dashboard.inventory.lowStockVariantCount + dashboard.inventory.outOfStockVariantCount).toLocaleString('vi-VN')}</strong><p>{dashboard.inventory.outOfStockVariantCount} hết hàng · {dashboard.inventory.lowStockVariantCount} sắp hết</p></article>
            </div>
            <div className="dashboard-main-grid">
              <section className="dashboard-panel revenue-panel">
                <div className="dashboard-panel-heading"><div><span className="dashboard-overline">BUSINESS TREND</span><h2>Doanh thu & đơn hàng</h2></div><span className="dashboard-period-label">{dashboard.period.from} — {dashboard.period.to}</span></div>
                {trends.length > 0 ? <div className="revenue-chart" role="img" aria-label="Biểu đồ doanh thu theo từng kỳ">
                  {trends.map((item) => <div className="revenue-column" key={item.bucket}><div className="revenue-bar-wrap"><div className="revenue-bar" style={{ height: Math.max(3, Number(item.revenue) / maxRevenue * 100) + '%' }} title={formatPrice(item.revenue)} /></div><strong>{formatCompactNumber(item.revenue)}</strong><span>{item.bucket.slice(5)}</span><small>{item.orderCount} đơn</small></div>)}
                </div> : <div className="dashboard-empty">Chưa có dữ liệu thống kê trong khoảng thời gian này.</div>}
                <div className="chart-legend"><span><i className="legend-dot"/> Doanh thu</span><span>Đơn hàng được hiển thị theo từng kỳ</span></div>
              </section>
              <section className="dashboard-panel inventory-panel">
                <div className="dashboard-panel-heading"><div><span className="dashboard-overline">STOCK HEALTH</span><h2>Tình trạng kho</h2></div></div>
                <div className="inventory-stat"><span>Biến thể đang hoạt động</span><strong>{dashboard.inventory.activeVariantCount}</strong></div>
                <div className="inventory-stat is-warning"><span>Sắp hết hàng <small>(≤ {dashboard.inventory.lowStockThreshold})</small></span><strong>{dashboard.inventory.lowStockVariantCount}</strong></div>
                <div className="inventory-stat is-danger"><span>Hết hàng</span><strong>{dashboard.inventory.outOfStockVariantCount}</strong></div>
                <Link className="dashboard-text-link" to="/admin/products">Đi tới quản lý sản phẩm <span>↗</span></Link>
              </section>
            </div>
            <div className="dashboard-bottom-grid">
              <section className="dashboard-panel">
                <div className="dashboard-panel-heading"><div><span className="dashboard-overline">BEST SELLERS</span><h2>Sản phẩm bán chạy</h2></div></div>
                {dashboard.topProducts.length ? <div className="dashboard-ranked-list">{dashboard.topProducts.map((item, index) => <div className="ranked-product" key={item.productId}><span className="rank-number">{String(index + 1).padStart(2, '0')}</span><strong>{item.productName}</strong><b>{Number(item.quantitySold).toLocaleString('vi-VN')} <small>đã bán</small></b></div>)}</div> : <div className="dashboard-empty">Chưa có dữ liệu sản phẩm bán chạy trong kỳ.</div>}
              </section>
              <section className="dashboard-panel">
                <div className="dashboard-panel-heading"><div><span className="dashboard-overline">ORDER PIPELINE</span><h2>Trạng thái đơn hàng</h2></div><strong className="order-total">{statusTotal.toLocaleString('vi-VN')} <small>đơn</small></strong></div>
                <div className="order-status-list">{Object.entries(statusLabels).map(([key, label]) => <div className="order-status-row" key={key}><span>{label}</span><div className="order-status-track"><i style={{ width: (statusTotal ? Number(statusCounts[key] || 0) / statusTotal * 100 : 0) + '%' }}/></div><strong>{Number(statusCounts[key] || 0).toLocaleString('vi-VN')}</strong></div>)}</div>
              </section>
            </div>
          </>}
        </section>
      </main>
    </div>
  );
}

const AuthContext = createContext(null);
function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth phải được sử dụng bên trong AuthProvider.'); return context; }
function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [cartSyncWarning, setCartSyncWarning] = useState('');

  const syncPendingGuestCart = useCallback(async () => {
    try {
      const guestCart = readGuestCart();
      if (!guestCart.items.length) return '';
      if (!guestCart.syncKey) return 'Giỏ hàng tạm chưa có mã đồng bộ. Hãy mở giỏ hàng và thử đăng nhập lại.';
      const syncResult = await syncCustomerCart(
        guestCart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        guestCart.syncKey
      );
      clearGuestCart();
      emitCartUpdated();
      return syncResult?.warnings?.length
        ? 'Đã đồng bộ giỏ hàng; một số kích cỡ không còn hợp lệ nên đã được bỏ qua. Vui lòng kiểm tra lại giỏ hàng.'
        : '';
    } catch (syncError) {
      return 'Đăng nhập thành công nhưng giỏ hàng tạm chưa đồng bộ. Dữ liệu vẫn được giữ trên trình duyệt; hãy thử lại sau. ' + (syncError.message || '');
    }
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentAccount().then(async (current) => {
      if (!active) return;
      setAccount(current);
      if (current.role === 'CUSTOMER') {
        const warning = await syncPendingGuestCart();
        if (active) setCartSyncWarning(warning);
      }
    }).catch(() => {
      if (active) setAccount(null);
    }).finally(() => {
      if (active) setCheckingSession(false);
    });
    return () => { active = false; };
  }, [syncPendingGuestCart]);

  const signIn = useCallback(async (credentials, allowedRoles) => {
    const current = await login(credentials);
    if (allowedRoles && !allowedRoles.includes(current.role)) {
      try { await logout(); } catch { /* Do not keep a session outside its permitted area. */ }
      throw new Error('Tài khoản này không có quyền truy cập khu vực quản trị.');
    }
    if (current.role === 'CUSTOMER') setCartSyncWarning(await syncPendingGuestCart());
    setAccount(current);
    return current;
  }, [syncPendingGuestCart]);

  const signOut = useCallback(async () => {
    try { await logout(); } finally { setAccount(null); }
  }, []);
  const signUp = useCallback(async (details) => {
    const current = await registerCustomer(details);
    if (current.role !== 'CUSTOMER') throw new Error('Không thể tạo tài khoản khách hàng.');
    setCartSyncWarning(await syncPendingGuestCart());
    setAccount(current);
    return current;
  }, [syncPendingGuestCart]);
  const value = useMemo(() => ({ account, checkingSession, signIn, signUp, signOut, cartSyncWarning }), [account, checkingSession, signIn, signUp, signOut, cartSyncWarning]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
function SessionLoading() { return <main className="loading-shell"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Đang tải</span></div><p>Đang kiểm tra phiên đăng nhập…</p></main>; }
function LazyPageLoading() { return <main className="loading-shell"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Đang tải</span></div><p>Đang tải trang…</p></main>; }
function RequireAuth({ roles }) {
  const { account, checkingSession } = useAuth(); const location = useLocation();
  if (checkingSession) return <SessionLoading />;
  if (!account) return <Navigate to={roles?.includes('ADMIN') ? '/admin/login' : '/login'} replace state={{ from: location }} />;
  if (roles && !roles.includes(account.role)) return <Navigate to={account.role === 'ADMIN' ? '/admin/products' : '/account'} replace />;
  return <Outlet />;
}


function CartCount() {
  const { account, checkingSession } = useAuth();
  const [count, setCount] = useState(0);
  const refreshCount = useCallback(async () => {
    try {
      const snapshot = account?.role === 'CUSTOMER'
        ? await getCustomerCart()
        : getGuestCartSnapshot();
      setCount((snapshot?.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0));
    } catch {
      setCount(0);
    }
  }, [account]);

  useEffect(() => {
    if (checkingSession) return undefined;
    const timer = window.setTimeout(() => refreshCount(), 0);
    const handleCartUpdated = () => refreshCount();
    window.addEventListener('12sport:cart-updated', handleCartUpdated);
    window.addEventListener('storage', handleCartUpdated);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('12sport:cart-updated', handleCartUpdated);
      window.removeEventListener('storage', handleCartUpdated);
    };
  }, [checkingSession, refreshCount]);

  return <span className="header-count-badge" aria-label={count + ' sản phẩm trong giỏ hàng'}>{count > 99 ? '99+' : count}</span>;
}

function NotificationMenu() {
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

function PublicLayout() {
  const { account } = useAuth();
  const customer = account?.role === 'CUSTOMER';
  return <div className="public-layout">
    <header className="public-header">
      <Link className="public-brand" to="/home"><span className="brand-word">12SPORT<small>FOOTBALL APPAREL</small></span></Link>
      <nav className="main-nav" aria-label="Điều hướng chính">
        <Link to="/shop">Cửa hàng</Link>
        <Link className="header-cart-link" to="/cart"><span className="header-count-anchor">Giỏ hàng <CartCount /></span></Link>
        {customer ? <NotificationMenu /> : <a href="/home#story">Câu chuyện</a>}
      </nav>
      <div className="header-actions">
        {customer
          ? <Link className="header-login customer-name-link" to="/account" aria-label="Mở tài khoản">{account.fullName || account.email}</Link>
          : <Link className="header-login" to="/login">Đăng nhập <span>↗</span></Link>}
      </div>
    </header>
    <Outlet />
  </div>;
}
function PublicHomePage() {
  return <div className="storefront">
    <section className="hero-section">
      <div className="hero-copy"><span className="hero-eyebrow"><i/> NEW SEASON / FOOTBALL CULTURE</span><h1>BUILT FOR<br/><em>THE GAME.</em></h1><p>Mỗi màu áo là một niềm tin. Mỗi trận đấu là một ký ức. Chọn chiếc áo kể câu chuyện bóng đá của bạn.</p><div className="hero-actions"><Link className="hero-cta" to="/shop">KHÁM PHÁ CỬA HÀNG <span>↗</span></Link><span className="hero-note">YOUR CLUB. YOUR COLORS. YOUR STORY.</span></div></div>
      <div className="hero-art" aria-label="Sân bóng đá dưới ánh đèn"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-stadium-photo"/><div className="hero-stamp"><strong>90’</strong><span>MINUTES<br/>OF PASSION</span></div><div className="hero-art-caption">THE GAME NEVER STOPS <span>— 12SPORT</span></div></div>
      <div className="hero-index"><span>01</span><span className="hero-index-line"/><span>03</span></div>
    </section>
    <section className="ticker-strip" aria-label="Thông điệp thương hiệu">
      <div className="ticker-track">
        <div className="ticker-group">
          <span>PLAY WITH HEART</span><b aria-hidden="true">✳</b>
          <span>LIVE THE GAME</span><b aria-hidden="true">✳</b>
          <span>REPRESENT YOUR CLUB</span><b aria-hidden="true">✳</b>
          <span>PLAY WITH HEART</span><b aria-hidden="true">✳</b>
          <span>LIVE THE GAME</span><b aria-hidden="true">✳</b>
        </div>
        <div className="ticker-group" aria-hidden="true">
          <span>PLAY WITH HEART</span><b>✳</b>
          <span>LIVE THE GAME</span><b>✳</b>
          <span>REPRESENT YOUR CLUB</span><b>✳</b>
          <span>PLAY WITH HEART</span><b>✳</b>
          <span>LIVE THE GAME</span><b>✳</b>
        </div>
      </div>
    </section>
    <section className="collection-section" id="collections">
      <div className="section-heading"><div><span className="section-kicker">FIND YOUR COLORS / 01</span><h2>THE GAME<br/><em>COLLECTIONS.</em></h2></div><p>Từ những sân cỏ huyền thoại đến từng trận cầu cuối tuần — tìm cảm hứng cho phong cách bóng đá của riêng bạn.</p></div>
      <div className="collection-grid">
        <a className="collection-card collection-club" href="/shop"><div className="collection-image"/><span className="collection-number">01 / CLUB CULTURE</span><div className="collection-info"><div><h3>CLUB<br/>LEGENDS.</h3><p>Khoác lên màu áo bạn yêu.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-match" href="/shop"><div className="collection-image"/><span className="collection-number">02 / MATCH DAY</span><div className="collection-info"><div><h3>MATCH<br/>DAY.</h3><p>Sẵn sàng cho ngày bóng lăn.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-training" href="/shop"><div className="collection-image"/><span className="collection-number">03 / TRAINING GROUND</span><div className="collection-info"><div><h3>TRAINING<br/>MINDSET.</h3><p>Năng lượng trên mọi mặt sân.</p></div><span className="collection-arrow">↗</span></div></a>
      </div>
    </section>
    <section className="manifesto-section" id="story"><div><span className="section-kicker">OUR FOOTBALL DNA / 02</span><h2>IT'S NOT JUST<br/>A <em>SHIRT.</em></h2><p>Đó là màu cờ sắc áo. Là những người xa lạ cùng ăn mừng một bàn thắng. Là cảm xúc không cần lời giải thích. 12SPORT dành cho những người sống cùng bóng đá — trên sân và ngoài sân cỏ.</p><div className="story-benefits"><div className="story-benefit"><span>01 / DISCOVER</span><strong>CHỌN ÁO DỄ DÀNG</strong><p>Tìm kiếm theo đội bóng, mùa giải và phong cách.</p></div><div className="story-benefit"><span>02 / SHOP</span><strong>MUA SẮM THUẬN TIỆN</strong><p>Trải nghiệm chọn áo và quản lý giỏ hàng rõ ràng.</p></div><div className="story-benefit"><span>03 / COMMUNITY</span><strong>ĐỒNG HÀNH ĐAM MÊ</strong><p>Không gian dành riêng cho cộng đồng yêu bóng đá.</p></div></div><Link to="/shop" className="text-link">KHÁM PHÁ BỘ SƯU TẬP <span>↗</span></Link></div><div className="manifesto-side">EST. 2026<br/>BUILT FOR THE LOVE OF FOOTBALL</div></section>

    <StoreFooter />
  </div>;
}

const PRODUCT_PAGE_SIZE = 12;
const SHIRT_TYPE_LABELS = { HOME: 'Sân nhà', AWAY: 'Sân khách', THIRD: 'Áo thứ ba' };
// Keep the uploaded file, preview URL and results alive while ShopPage is temporarily unmounted.
const visualSearchSession = { file: null, preview: '', results: null, error: '' };
function formatStorePrice(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));
}
function ShopPage() {
  const location = useLocation();
  const restoredShopState = location.state?.restoreShopState;
  const [catalog, setCatalog] = useState({ categories: [], teams: [], seasons: [] });
  const [filters, setFilters] = useState(() => restoredShopState?.filters || { keyword: '', categoryId: '', teamId: '', seasonId: '', shirtType: '', sortBy: 'createdAt', sortOrder: 'desc' });
  const [appliedKeyword, setAppliedKeyword] = useState(() => restoredShopState?.filters?.keyword?.trim() || '');
  const [page, setPage] = useState(() => Math.max(1, Number(restoredShopState?.page) || 1));
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [error, setError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const visualInputRef = useRef(null);
  const [visualFile, setVisualFile] = useState(() => visualSearchSession.file);
  const [visualPreview, setVisualPreview] = useState(() => visualSearchSession.preview);
  const [visualResults, setVisualResults] = useState(() => visualSearchSession.results);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualError, setVisualError] = useState(() => visualSearchSession.error);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listPublicCatalog('categories', { signal: controller.signal }),
      listPublicCatalog('teams', { signal: controller.signal }),
      listPublicCatalog('seasons', { signal: controller.signal }),
    ]).then(([categories, teams, seasons]) => {
      setCatalog({ categories: categories.categories || [], teams: teams.teams || [], seasons: seasons.seasons || [] });
      setCatalogError('');
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setCatalogError(requestError.message);
    }).finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedKeyword(filters.keyword.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [filters.keyword]);
  useEffect(() => {
    const controller = new AbortController();
    listPublicProducts({
      page, limit: PRODUCT_PAGE_SIZE, keyword: appliedKeyword,
      categoryId: filters.categoryId, teamId: filters.teamId, seasonId: filters.seasonId,
      shirtType: filters.shirtType, sortBy: filters.sortBy, sortOrder: filters.sortOrder,
    }, { signal: controller.signal }).then((result) => {
      setProducts(result.items || []);
      setPagination(result.pagination || { totalItems: 0, totalPages: 0 });
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, appliedKeyword, filters.categoryId, filters.teamId, filters.seasonId, filters.shirtType, filters.sortBy, filters.sortOrder, refreshKey]);
  function handleVisualFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setVisualError('Vui lòng chọn ảnh JPG, JPEG hoặc PNG.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setVisualError('Ảnh vượt quá dung lượng tối đa 10 MB.');
      return;
    }
    if (visualSearchSession.preview) URL.revokeObjectURL(visualSearchSession.preview);
    const preview = URL.createObjectURL(file);
    visualSearchSession.file = file;
    visualSearchSession.preview = preview;
    visualSearchSession.error = '';
    setVisualFile(file);
    setVisualPreview(preview);
    setVisualError('');
  }
  async function handleVisualSearch(event) {
    event.preventDefault();
    if (!visualFile || visualLoading) return;
    setVisualLoading(true);
    setVisualError('');
    visualSearchSession.error = '';
    try {
      const result = await searchPublicProductsByImage(visualFile);
      const products = Array.isArray(result.products) ? result.products : [];
      visualSearchSession.results = products;
      setVisualResults(products);
    } catch (requestError) {
      const message = requestError.message || 'Không thể tìm kiếm bằng hình ảnh. Vui lòng thử lại.';
      visualSearchSession.error = message;
      setVisualError(message);
    } finally {
      setVisualLoading(false);
    }
  }
  function clearVisualImage() {
    if (visualSearchSession.preview) URL.revokeObjectURL(visualSearchSession.preview);
    visualSearchSession.file = null;
    visualSearchSession.preview = '';
    visualSearchSession.results = null;
    visualSearchSession.error = '';
    setVisualFile(null);
    setVisualPreview('');
    setVisualResults(null);
    setVisualError('');
    if (visualInputRef.current) visualInputRef.current.value = '';
  }
  function updateFilter(key, value) { setFilters((current) => ({ ...current, [key]: value })); setPage(1); }
  function resetFilters() { setFilters({ keyword: '', categoryId: '', teamId: '', seasonId: '', shirtType: '', sortBy: 'createdAt', sortOrder: 'desc' }); setPage(1); }
  return <div className="storefront shop-page">
    <section className="shop-intro"><div><span className="section-kicker">12SPORT STORE / THE COLLECTION</span><h1>FIND YOUR<br/><em>COLORS.</em></h1><p>Khám phá những chiếc áo mang màu sắc và tinh thần của đội bóng bạn yêu.</p></div><div className="shop-intro-index"><strong>01</strong><span>OFFICIAL<br/>STORE EXPERIENCE</span></div></section>
    <section className="visual-search-wrap" aria-labelledby="visual-search-title">
      <div className="visual-search-panel">
        <div className="visual-search-copy"><span className="section-kicker">AI POWERED / CLIP VISUAL MATCH</span><h2 id="visual-search-title">TÌM ÁO BÓNG ĐÁ<br/><em>BẰNG HÌNH ẢNH.</em></h2><p>Tải lên ảnh chiếc áo bạn thích để tìm những sản phẩm có hình ảnh tương đồng trong bộ sưu tập 12SPORT.</p><small>JPG / PNG · TỐI ĐA 10 MB · KHÔNG CẦN ĐĂNG NHẬP</small></div>
        <form className="visual-search-form" onSubmit={handleVisualSearch}>
          <input ref={visualInputRef} className="visual-search-input" type="file" accept="image/jpeg,image/png" capture="environment" onChange={handleVisualFileChange} aria-label="Chọn ảnh để tìm kiếm" />
          {visualPreview ? <div className="visual-search-preview"><img src={visualPreview} alt="Ảnh xem trước để tìm kiếm" /><div><strong>{visualFile?.name}</strong><span>{(visualFile.size / (1024 * 1024)).toFixed(2)} MB</span><button type="button" onClick={clearVisualImage}>XÓA ẢNH</button></div></div> : <button className="visual-search-upload" type="button" onClick={() => visualInputRef.current?.click()}><span className="visual-search-upload-icon">＋</span><strong>CHỌN ẢNH / CHỤP ẢNH</strong><small>Nhấn để tải ảnh từ thiết bị hoặc mở camera trên thiết bị hỗ trợ.</small></button>}
          {visualError && <p className="visual-search-error" role="alert">{visualError}</p>}
          <button className="visual-search-submit" type="submit" disabled={!visualFile || visualLoading}>{visualLoading ? 'ĐANG PHÂN TÍCH HÌNH ẢNH…' : 'TÌM SẢN PHẨM TƯƠNG ĐỒNG ↗'}</button>
        </form>
      </div>
      {visualLoading && <div className="visual-search-status" role="status"><span className="visual-search-spinner"/> AI đang phân tích hình ảnh và đối chiếu với sản phẩm 12SPORT. Vui lòng chờ, tối đa 30 giây.</div>}
      {visualResults !== null && <section className="visual-search-results" aria-live="polite"><div className="shop-heading"><div><span className="section-kicker">VISUAL MATCH RESULTS</span><h2>KẾT QUẢ TÌM KIẾM BẰNG ẢNH</h2></div><span className="shop-result-count">{visualResults.length} SẢN PHẨM</span></div>{visualResults.length ? <div className="shop-product-grid">{visualResults.map((product) => { const imageUrl = product.primaryImage?.imageUrl || product.imageUrl ? resolveApiAssetUrl(product.primaryImage?.imageUrl || product.imageUrl) : ''; return <Link className="shop-product-card" key={product.id} to={`/products/${product.id}`}><div className="shop-product-visual">{imageUrl ? <img src={imageUrl} alt={product.name} loading="lazy" /> : <div className="shop-product-placeholder"><span>12SPORT</span><small>VISUAL MATCH</small></div>}<span className="shop-product-arrow">↗</span></div><div className="shop-product-meta"><span>AI VISUAL SEARCH</span><small>{product.productCode}</small></div><h3>{product.name}</h3><div className="shop-product-bottom"><strong>{formatStorePrice(product.price)}</strong><span>XEM CHI TIẾT</span></div></Link>; })}</div> : <div className="shop-empty"><strong>CHƯA TÌM THẤY SẢN PHẨM PHÙ HỢP</strong><p>Thử một ảnh khác có chiếc áo rõ nét hơn hoặc thay đổi góc chụp.</p><button type="button" onClick={() => visualInputRef.current?.click()}>CHỌN ẢNH KHÁC</button></div>}</section>}
    </section>
    <section className="shop-main">
      <div className="shop-heading"><div><span className="section-kicker">THE LINEUP</span><h2>TẤT CẢ SẢN PHẨM</h2></div><span className="shop-result-count">{loading ? 'ĐANG TẢI…' : `${pagination.totalItems.toLocaleString('vi-VN')} SẢN PHẨM`}</span></div>
      {catalogError && <div className="shop-alert" role="alert">{catalogError} <button type="button" onClick={() => window.location.reload()}>Tải lại</button></div>}
      <div className="shop-layout">
        <aside className="shop-filters" aria-label="Bộ lọc sản phẩm">
          <div className="shop-filter-heading"><strong>BỘ LỌC</strong><button type="button" onClick={resetFilters}>XÓA LỌC ↗</button></div>
          <label className="shop-search-label" htmlFor="shop-keyword">TÌM KIẾM</label>
          <input id="shop-keyword" className="shop-filter-input" type="search" placeholder="Tên áo hoặc mã sản phẩm…" value={filters.keyword} onChange={(event) => updateFilter('keyword', event.target.value)} />
          <label className="shop-search-label" htmlFor="shop-category">DANH MỤC</label>
          <select id="shop-category" className="shop-filter-input" value={filters.categoryId} onChange={(event) => updateFilter('categoryId', event.target.value)}><option value="">Tất cả danh mục</option>{catalog.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-team">ĐỘI BÓNG</label>
          <select id="shop-team" className="shop-filter-input" value={filters.teamId} onChange={(event) => updateFilter('teamId', event.target.value)}><option value="">Tất cả đội bóng</option>{catalog.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-season">MÙA GIẢI</label>
          <select id="shop-season" className="shop-filter-input" value={filters.seasonId} onChange={(event) => updateFilter('seasonId', event.target.value)}><option value="">Tất cả mùa giải</option>{catalog.seasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-shirt-type">LOẠI ÁO</label>
          <select id="shop-shirt-type" className="shop-filter-input" value={filters.shirtType} onChange={(event) => updateFilter('shirtType', event.target.value)}><option value="">Tất cả loại áo</option>{Object.entries(SHIRT_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <div className="shop-filter-note">BỘ LỌC ĐƯỢC ĐỒNG BỘ TRỰC TIẾP VỚI DANH MỤC SẢN PHẨM.</div>
        </aside>
        <div className="shop-results">
          <div className="shop-sortbar"><span>{catalogLoading ? 'Đang đồng bộ bộ lọc…' : 'SẢN PHẨM ĐƯỢC CẬP NHẬT TỪ 12SPORT'}</span><select aria-label="Sắp xếp sản phẩm" value={filters.sortBy + ':' + filters.sortOrder} onChange={(event) => { const [sortBy, sortOrder] = event.target.value.split(':'); setFilters((current) => ({ ...current, sortBy, sortOrder })); setPage(1); }}><option value="createdAt:desc">Mới nhất</option><option value="price:asc">Giá: thấp đến cao</option><option value="price:desc">Giá: cao đến thấp</option><option value="name:asc">Tên: A đến Z</option></select></div>
          {error && <div className="shop-empty" role="alert"><strong>KHÔNG THỂ TẢI SẢN PHẨM</strong><p>{error}</p><button type="button" onClick={() => setRefreshKey((current) => current + 1)}>Thử lại</button></div>}
          {!error && loading && <div className="shop-product-grid">{Array.from({ length: 8 }, (_, index) => <div className="shop-product-skeleton" key={index}><div/><span/><span/></div>)}</div>}
          {!error && !loading && products.length === 0 && <div className="shop-empty"><strong>CHƯA TÌM THẤY SẢN PHẨM</strong><p>Thử thay đổi từ khóa hoặc bộ lọc để khám phá thêm.</p><button type="button" onClick={resetFilters}>XÓA BỘ LỌC</button></div>}
          {!error && !loading && products.length > 0 && <div className="shop-product-grid">{products.map((product, index) => {
            const imageUrl = product.primaryImage?.imageUrl ? resolveApiAssetUrl(product.primaryImage.imageUrl) : '';
            return <Link className="shop-product-card" key={product.id} to={`/products/${product.id}`} state={{ shopState: { page, filters } }}>
              <div className="shop-product-visual">{imageUrl ? <img src={imageUrl} alt={product.name} loading={index > 3 ? 'lazy' : 'eager'} /> : <div className="shop-product-placeholder"><span>12SPORT</span><small>FOOTBALL APPAREL</small></div>}<span className="shop-product-type">{SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType}</span><span className="shop-product-arrow">↗</span></div>
              <div className="shop-product-meta"><span>{product.team?.name || product.category?.name || '12SPORT COLLECTION'}</span><small>{product.productCode}</small></div>
              <h3>{product.name}</h3><div className="shop-product-bottom"><strong>{formatStorePrice(product.price)}</strong><span>{product.variants?.length || 0} SIZE</span></div>
            </Link>;
          })}</div>}
          {!error && pagination.totalPages > 1 && <div className="shop-pagination"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>← TRƯỚC</button><span>TRANG {page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => current + 1)}>TIẾP THEO →</button></div>}
        </div>
      </div>
    </section>
    <StoreFooter />
  </div>;
}


function sortProductVariants(variants) {
  const sizeOrder = ['S', 'M', 'L', 'XL'];
  return [...variants].sort((a, b) => {
    const sizeA = String(a.size || '').trim().toUpperCase();
    const sizeB = String(b.size || '').trim().toUpperCase();
    const indexA = sizeOrder.indexOf(sizeA);
    const indexB = sizeOrder.indexOf(sizeB);
    if (indexA !== -1 || indexB !== -1) {
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    }
    return sizeA.localeCompare(sizeB, 'vi');
  });
}

function ProductDetailPage() {
  const { productId } = useParams();
  const location = useLocation();
  const shopState = location.state?.shopState;
  const { account, checkingSession } = useAuth();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loadedProductId, setLoadedProductId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [cartMessage, setCartMessage] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [tryOnAssets, setTryOnAssets] = useState([]);
  const [activeTryOnAssetId, setActiveTryOnAssetId] = useState('');
  const [loadedTryOnProductId, setLoadedTryOnProductId] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    getPublicProductTryOnAssets(productId, { signal: controller.signal }).then((items) => {
      if (controller.signal.aborted) return;
      const availableAssets = Array.isArray(items) ? items : [];
      const defaultAsset = availableAssets.find((asset) => asset.isDefault) || availableAssets[0];
      setTryOnAssets(availableAssets);
      setActiveTryOnAssetId(defaultAsset?.id || '');
      setLoadedTryOnProductId(productId);
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
        setTryOnAssets([]);
        setActiveTryOnAssetId('');
        setLoadedTryOnProductId(productId);
      }
    });
    return () => controller.abort();
  }, [productId]);
  useEffect(() => {
    const controller = new AbortController();
    getPublicProductById(productId, { signal: controller.signal }).then(async (result) => {
      const current = result.product || result;
      setProduct(current);
      setActiveImage(Math.max(0, (current.images || []).findIndex((image) => image.isPrimary)));
      const variants = sortProductVariants(current.variants || []);
      setSelectedVariant(variants[0]?.id || '');
      const relatedFilter = current.team?.id ? { teamId: current.team.id } : (current.category?.id ? { categoryId: current.category.id } : {});
      if (Object.keys(relatedFilter).length) {
        try {
          const relatedResult = await listPublicProducts({ ...relatedFilter, limit: 5, page: 1, sortBy: 'createdAt', sortOrder: 'desc' }, { signal: controller.signal });
          setRelated((relatedResult.items || []).filter((item) => item.id !== current.id).slice(0, 4));
        } catch (relatedError) {
          if (relatedError.name !== 'AbortError') setRelated([]);
        }
      }
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') { setProduct(null); setError(requestError.status === 404 ? 'Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.' : requestError.message); }
    }).finally(() => { if (!controller.signal.aborted) setLoadedProductId(productId); });
    return () => controller.abort();
  }, [productId]);
  async function handleAddToCart() {
    setCartMessage('');
    if (!selectedVariant) { setError('Sản phẩm hiện chưa có kích cỡ khả dụng.'); return; }
    if (checkingSession) return;
    if (account && account.role !== 'CUSTOMER') {
      setError('Giỏ hàng chỉ dành cho tài khoản khách hàng. Hãy đăng nhập bằng tài khoản khách hàng để tiếp tục.');
      return;
    }
    const selected = (product.variants || []).find((variant) => variant.id === selectedVariant);
    if (!selected) { setError('Kích cỡ đã chọn không còn khả dụng.'); return; }
    setAdding(true); setError('');
    try {
      if (!account) {
        addGuestCartItem({
          variantId: selected.id, productId: product.id, productName: product.name, productCode: product.productCode,
          size: selected.size, quantity, unitPrice: Number(product.price),
          imageUrl: images[0]?.imageUrl ? resolveApiAssetUrl(images[0].imageUrl) : '',
          teamName: product.team?.name || product.category?.name || '', seasonName: product.season?.name || '',
          shirtType: product.shirtType, productStatus: product.status, variantStatus: selected.status, stockQuantity: selected.stockQuantity,
        });
      } else {
        await addCustomerCartItem(selectedVariant, quantity);
      }
      emitCartUpdated();
      setCartMessage('ĐÃ THÊM SẢN PHẨM VÀO GIỎ HÀNG.');
    } catch (requestError) {
      setError(requestError.message || 'Không thể thêm sản phẩm vào giỏ hàng.');
    } finally {
      setAdding(false);
    }
  }
  if (loadedProductId !== productId) return <main className="product-detail-shell"><div className="product-detail-loading"><span/>ĐANG TẢI THÔNG TIN SẢN PHẨM…</div></main>;
  if (error && !product) return <main className="product-detail-shell"><div className="product-detail-state"><strong>KHÔNG THỂ MỞ SẢN PHẨM</strong><p>{error}</p><Link to="/shop">← QUAY LẠI CỬA HÀNG</Link></div></main>;
  if (!product) return null;
  const images = product.images?.length ? product.images : (product.primaryImage ? [product.primaryImage] : []);
  const selectedImage = images[activeImage] || images[0];
  const imageUrl = selectedImage?.imageUrl ? resolveApiAssetUrl(selectedImage.imageUrl) : '';
  const variants = sortProductVariants(product.variants || []);
  const relatedProducts = related;
  const currentTryOnAssets = loadedTryOnProductId === productId ? tryOnAssets : [];
  const activeTryOnAsset = currentTryOnAssets.find((asset) => asset.id === activeTryOnAssetId) || currentTryOnAssets[0];
  const tryOnKitLabels = { HOME: 'HOME KIT', AWAY: 'AWAY KIT', THIRD: 'THIRD KIT', UNKNOWN: 'JERSEY' };
  const tryOnViewLabels = { FRONT: 'MẶT TRƯỚC', BACK: 'MẶT SAU', SIDE: 'GÓC NGHIÊNG', UNKNOWN: 'GÓC KHÁC' };
  return <main className="product-detail-shell">
    <div className="product-detail-breadcrumb"><Link to="/home">TRANG CHỦ</Link><span>/</span><Link to="/shop" state={{ restoreShopState: shopState }}>CỬA HÀNG</Link><span>/</span><strong>{product.productCode}</strong></div>
    <div className="product-detail-back"><Link to="/shop" state={{ restoreShopState: shopState }}>← TIẾP TỤC KHÁM PHÁ CỬA HÀNG</Link></div>
    <section className="product-detail-grid">
      <div className="product-gallery">
        <div className="product-gallery-main">{imageUrl ? <img src={imageUrl} alt={product.name} /> : <div className="product-gallery-placeholder"><strong>12SPORT</strong><span>FOOTBALL APPAREL</span></div>}<span className="product-gallery-mark">12 / MATCHDAY</span></div>
        {images.length > 1 && <div className="product-gallery-thumbs">{images.map((image, index) => <button type="button" key={image.id || image.imageUrl} className={index === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(index)} aria-label={`Xem ảnh ${index + 1}`}><img src={resolveApiAssetUrl(image.imageUrl)} alt={`${product.name} - ảnh ${index + 1}`} /></button>)}</div>}
        {activeTryOnAsset && <section className="product-try-on" aria-label="Ảnh thử áo">
          <div className="product-try-on-heading">
            <div><span>12SPORT / TRY-ON VIEW</span><h2>GÓC NHÌN ÁO ĐẤU</h2></div>
            <small>{tryOnKitLabels[activeTryOnAsset.kitType] || 'JERSEY'}</small>
          </div>
          <div className="product-try-on-preview">
            <img src={resolveApiAssetUrl(activeTryOnAsset.assetUrl)} alt={`${product.name} - ${tryOnViewLabels[activeTryOnAsset.viewType] || 'GÓC KHÁC'}`} loading="lazy" />
            <div><span>{tryOnViewLabels[activeTryOnAsset.viewType] || 'GÓC KHÁC'}</span><strong>{tryOnKitLabels[activeTryOnAsset.kitType] || 'JERSEY'}</strong><small>{activeTryOnAsset.assetCode}</small></div>
          </div>
          {currentTryOnAssets.length > 1 && <div className="product-try-on-options" aria-label="Chọn góc nhìn">
            {currentTryOnAssets.map((asset) => <button type="button" key={asset.id} className={asset.id === activeTryOnAsset.id ? 'is-active' : ''} onClick={() => setActiveTryOnAssetId(asset.id)} aria-pressed={asset.id === activeTryOnAsset.id}>
              <span>{tryOnViewLabels[asset.viewType] || 'GÓC KHÁC'}</span><small>{tryOnKitLabels[asset.kitType] || 'JERSEY'}</small>
            </button>)}
          </div>}
        </section>}
      </div>
      <div className="product-detail-info">
        <span className="product-detail-code">PRODUCT / {product.productCode}</span>
        <h1>{product.name}</h1>
        <strong className="product-detail-price">{formatStorePrice(product.price)}</strong>
        <div className="product-detail-rule"/>
        <div className="product-detail-meta-list">
          <div className="product-detail-meta"><span>ĐỘI BÓNG</span><strong>{product.team?.name || product.category?.name || '12SPORT COLLECTION'}</strong></div>
          <div className="product-detail-meta"><span>LOẠI ÁO</span><strong>{SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType}</strong></div>
          <div className="product-detail-meta"><span>MÙA GIẢI</span><strong>{product.season?.name || 'FOOTBALL COLLECTION'}</strong></div>
        </div>
        {product.description && <div className="product-detail-description"><span>MÔ TẢ SẢN PHẨM</span><p>{product.description}</p></div>}
        <div className="product-size-block"><div><span>CHỌN KÍCH CỠ</span><small>Vui lòng chọn size trước khi thêm vào giỏ.</small></div><div className="product-size-options">{variants.map((variant) => <button type="button" key={variant.id} className={selectedVariant === variant.id ? 'is-selected' : ''} onClick={() => { setSelectedVariant(variant.id); setError(''); }}>{variant.size}</button>)}</div>{variants.length === 0 && <p className="product-no-size">Hiện chưa có kích cỡ khả dụng.</p>}</div>
        <button className="product-size-guide-trigger" type="button" onClick={() => setShowSizeGuide(true)}>XEM BẢNG KÍCH CỠ</button>
        {showSizeGuide && <div className="size-guide-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSizeGuide(false); }}>
          <section className="size-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">
            <div className="size-guide-heading"><div><span className="section-kicker">12SPORT / SIZE GUIDE</span><h2 id="size-guide-title">BẢNG KÍCH CỠ</h2><p>Thông số tham khảo khi chọn áo bóng đá.</p></div><button type="button" className="size-guide-close" onClick={() => setShowSizeGuide(false)} aria-label="Đóng bảng kích cỡ">×</button></div>
            <div className="size-guide-table-wrap"><table className="size-guide-table">
              <thead><tr><th>SIZE</th><th>CHIỀU CAO</th><th>VÒNG NGỰC</th><th>NGANG ÁO</th><th>DÀI ÁO</th></tr></thead>
              <tbody>
                <tr><th>S</th><td>160–165 cm</td><td>84–90 cm</td><td>48 cm</td><td>68 cm</td></tr>
                <tr><th>M</th><td>165–170 cm</td><td>90–96 cm</td><td>50 cm</td><td>70 cm</td></tr>
                <tr><th>L</th><td>170–175 cm</td><td>96–102 cm</td><td>52 cm</td><td>72 cm</td></tr>
                <tr><th>XL</th><td>175–180 cm</td><td>102–108 cm</td><td>54 cm</td><td>74 cm</td></tr>
              </tbody>
            </table></div>
            <div className="size-guide-note"><strong>LƯU Ý</strong><p>Ngang áo được đo khi đặt áo phẳng, từ mép nách bên này sang bên kia. Vòng ngực là số đo cơ thể. Bảng size mang tính tham khảo; số đo thực tế có thể chênh lệch nhẹ tùy mẫu áo và form sản phẩm.</p></div>
            <button type="button" className="size-guide-done" onClick={() => setShowSizeGuide(false)}>ĐÃ HIỂU</button>
          </section>
        </div>}
        <div className="product-buy-row"><div className="product-quantity"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><span>{quantity}</span><button type="button" aria-label="Tăng số lượng" disabled={quantity >= 99} onClick={() => setQuantity((value) => Math.min(99, value + 1))}>+</button></div><button className="product-add-button" type="button" disabled={adding || checkingSession || variants.length === 0} onClick={handleAddToCart}>{adding ? 'ĐANG THÊM…' : 'THÊM VÀO GIỎ HÀNG ↗'}</button></div>
        {error && <p className="product-detail-error" role="alert">{error}</p>}
        {cartMessage && <p className="product-detail-success" role="status">{cartMessage}</p>}
        <div className="product-detail-footnote"><span>01 / 12SPORT FOOTBALL APPAREL</span><span>YOUR CLUB. YOUR COLORS.</span></div>
      </div>
    </section>
    {relatedProducts.length > 0 && <section className="product-related"><div className="shop-heading"><div><span className="section-kicker">KEEP EXPLORING</span><h2>SẢN PHẨM LIÊN QUAN</h2></div><Link to="/shop">XEM TẤT CẢ ↗</Link></div><div className="shop-product-grid">{relatedProducts.map((item) => { const relatedImage = item.primaryImage?.imageUrl ? resolveApiAssetUrl(item.primaryImage.imageUrl) : ''; return <Link className="shop-product-card" key={item.id} to={`/products/${item.id}`} state={{ shopState }}><div className="shop-product-visual">{relatedImage ? <img src={relatedImage} alt={item.name} loading="lazy"/> : <div className="shop-product-placeholder"><span>12SPORT</span><small>FOOTBALL APPAREL</small></div>}<span className="shop-product-type">{SHIRT_TYPE_LABELS[item.shirtType] || item.shirtType}</span><span className="shop-product-arrow">↗</span></div><div className="shop-product-meta"><span>{item.team?.name || item.category?.name || '12SPORT COLLECTION'}</span><small>{item.productCode}</small></div><h3>{item.name}</h3><div className="shop-product-bottom"><strong>{formatStorePrice(item.price)}</strong><span>{item.variants?.length || 0} SIZE</span></div></Link>; })}</div></section>}
  </main>;
}


function CartPage() {
  const navigate = useNavigate();
  const { account, checkingSession, cartSyncWarning } = useAuth();
  const isCustomer = account?.role === 'CUSTOMER';
  const [cart, setCart] = useState({ items: [], subtotal: 0, warnings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyItemId, setBusyItemId] = useState('');
  const [clearing, setClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedItemIds, setSelectedItemIds] = useState([]);

  useEffect(() => {
    if (checkingSession) return undefined;
    const controller = new AbortController();
    if (isCustomer) {
      getCustomerCart({ signal: controller.signal }).then((snapshot) => {
        if (!controller.signal.aborted) {
          const nextCart = snapshot || { items: [], subtotal: 0, warnings: [] };
          setCart(nextCart);
          setSelectedItemIds(nextCart.items.map((item) => item.cartItemId || item.variantId));
        }
      }).catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message || 'Không thể tải giỏ hàng.');
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    } else {
      const timer = window.setTimeout(() => {
        try {
          const nextCart = getGuestCartSnapshot();
          setCart(nextCart);
          setSelectedItemIds(nextCart.items.map((item) => item.cartItemId || item.variantId));
        } catch (storageError) {
          setError(storageError.message || 'Không thể đọc giỏ hàng tạm.');
        } finally {
          setLoading(false);
        }
      }, 0);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    return () => controller.abort();
  }, [checkingSession, isCustomer, refreshKey]);

  const displayNotice = notice || cartSyncWarning;
  const selectedItems = cart.items.filter((item) => selectedItemIds.includes(item.cartItemId || item.variantId));
  const selectedItemCount = selectedItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const selectedSubtotal = selectedItems.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
  const hasBlockedItems = selectedItems.some((item) => !item.canCheckout);

  function toggleCartItemSelection(item) {
    const itemId = item.cartItemId || item.variantId;
    setSelectedItemIds((current) => current.includes(itemId)
      ? current.filter((id) => id !== itemId)
      : [...current, itemId]);
  }

  async function changeQuantity(item, quantity) {
    if (quantity < 1 || quantity > 99 || busyItemId) return;
    const itemId = item.cartItemId || item.variantId;
    setBusyItemId(itemId); setError(''); setNotice('');
    try {
      if (isCustomer) {
        const snapshot = await updateCustomerCartItem(item.cartItemId, quantity);
        setCart(snapshot || { items: [], subtotal: 0, warnings: [] });
      } else setCart(updateGuestCartItem(item.variantId, quantity));
      emitCartUpdated();
    } catch (requestError) { setError(requestError.message || 'Không thể cập nhật số lượng.'); }
    finally { setBusyItemId(''); }
  }

  async function removeItem(item) {
    if (busyItemId) return;
    const itemId = item.cartItemId || item.variantId;
    setBusyItemId(itemId); setError(''); setNotice('');
    try {
      if (isCustomer) {
        await deleteCustomerCartItem(item.cartItemId);
        setCart((current) => {
          const items = current.items.filter((entry) => entry.cartItemId !== item.cartItemId);
          return { ...current, items, subtotal: items.reduce((sum, entry) => sum + Number(entry.lineTotal || 0), 0), warnings: (current.warnings || []).filter((entry) => entry.variantId !== item.variantId) };
        });
      } else setCart(removeGuestCartItem(item.variantId));
      setSelectedItemIds((current) => current.filter((id) => id !== itemId));
      emitCartUpdated();
      setNotice('Đã xóa sản phẩm khỏi giỏ hàng.');
    } catch (requestError) { setError(requestError.message || 'Không thể xóa sản phẩm khỏi giỏ hàng.'); }
    finally { setBusyItemId(''); }
  }

  async function emptyCart() {
    if (!cart.items.length || clearing) return;
    setClearing(true); setConfirmClearOpen(false); setError(''); setNotice('');
    try {
      if (isCustomer) await clearCustomerCart();
      else clearGuestCart();
      emitCartUpdated();
      setCart({ items: [], subtotal: 0, warnings: [] });
      setSelectedItemIds([]);
      setNotice('Đã làm trống giỏ hàng.');
    } catch (requestError) { setError(requestError.message || 'Không thể làm trống giỏ hàng.'); }
    finally { setClearing(false); }
  }

  function handleCheckout() {
    if (!account) {
      setNotice('Để tiếp tục đặt hàng, bạn cần đăng nhập hoặc tạo tài khoản. Giỏ hàng tạm vẫn được giữ nguyên.');
      return;
    }
    if (!selectedItems.length) {
      setNotice('Vui lòng chọn ít nhất một sản phẩm để tiếp tục đặt hàng.');
      return;
    }
    if (hasBlockedItems) {
      setNotice('Vui lòng xử lý các sản phẩm được chọn chưa khả dụng trước khi đặt hàng.');
      return;
    }
    navigate('/checkout', { state: { selectedCartItemIds: selectedItems.map((item) => item.cartItemId).filter(Boolean) } });
  }

  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return <main className="cart-page">
    <div className="cart-page-top"><div><span className="section-kicker">12SPORT / YOUR SELECTION</span><h1>GIỎ HÀNG<br/><em>CỦA BẠN.</em></h1><p>{account ? 'Kiểm tra lựa chọn của bạn trước khi tiếp tục.' : 'Giỏ hàng tạm được lưu trên trình duyệt của bạn.'}</p></div><Link to="/shop">← TIẾP TỤC MUA SẮM</Link></div>
    <div className="cart-page-rule"/>
    {error && <div className="cart-alert cart-alert-error" role="alert">{error}<button type="button" onClick={() => setRefreshKey((value) => value + 1)}>TẢI LẠI</button></div>}
    {displayNotice && <div className="cart-alert cart-alert-success" role="status">{displayNotice}{!account && displayNotice.includes('đăng nhập') && <> <Link to="/login">ĐĂNG NHẬP ↗</Link></>}</div>}
    {loading ? <div className="cart-loading" role="status"><span/> ĐANG TẢI GIỎ HÀNG…</div> : cart.items.length === 0 ? <section className="cart-empty"><span className="cart-empty-mark">12</span><span className="section-kicker">NOTHING IN YOUR LINEUP</span><h2>GIỎ HÀNG ĐANG TRỐNG.</h2><p>Hãy khám phá bộ sưu tập và chọn chiếc áo tiếp theo của bạn.</p><Link to="/shop">KHÁM PHÁ CỬA HÀNG ↗</Link></section> : <>
      <div className="cart-content-grid">
        <section className="cart-items-panel" aria-label="Sản phẩm trong giỏ hàng">
          <div className="cart-items-heading"><strong>SẢN PHẨM TRONG GIỎ</strong><span>{itemCount} MÓN · ĐÃ CHỌN {selectedItems.length}/{cart.items.length}</span><button type="button" onClick={() => { setNotice(''); setConfirmClearOpen(true); }} disabled={clearing || Boolean(busyItemId)}>{clearing ? 'ĐANG XÓA…' : 'XÓA TẤT CẢ'}</button></div>
          {cart.items.map((item) => {
            const itemId = item.cartItemId || item.variantId;
            const image = item.imageUrl ? resolveApiAssetUrl(item.imageUrl) : '';
            const productPath = item.productId ? '/products/' + item.productId : '/shop';
            return <article className="cart-item" key={itemId}>
              <Link className="cart-item-art" to={productPath} aria-label={'Xem ' + item.productName}>{image ? <img src={image} alt={item.productName} /> : <><strong>12</strong><span>SPORT</span></>}</Link>
              <div className="cart-item-info"><span className="cart-item-kicker">{item.teamName || 'FOOTBALL APPAREL'} / {item.size}</span><Link to={productPath} className="cart-item-name">{item.productName}</Link><span className="cart-item-size">KÍCH CỠ: <strong>{item.size}</strong></span>{!item.canCheckout && <p className="cart-item-warning" role="alert">{item.warningMessage || 'Sản phẩm hiện chưa thể đặt hàng.'}</p>}<button className="cart-item-remove" type="button" disabled={busyItemId === itemId} onClick={() => removeItem(item)}>XÓA SẢN PHẨM</button></div>
              <div className="cart-item-controls"><div className="cart-item-values"><strong className="cart-item-price">{formatStorePrice(item.unitPrice)}</strong><div className="cart-quantity"><button type="button" aria-label="Giảm số lượng" disabled={item.quantity <= 1 || Boolean(busyItemId)} onClick={() => changeQuantity(item, item.quantity - 1)}>−</button><span>{busyItemId === itemId ? '…' : item.quantity}</span><button type="button" aria-label="Tăng số lượng" disabled={item.quantity >= 99 || Boolean(busyItemId)} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button></div><strong className="cart-line-total">{formatStorePrice(item.lineTotal)}</strong></div><label className="cart-item-select"><input type="checkbox" checked={selectedItemIds.includes(itemId)} onChange={() => toggleCartItemSelection(item)} aria-label={'Chọn ' + item.productName + ' size ' + item.size + ' để thanh toán'} /></label></div>
            </article>;
          })}
        </section>
        <aside className="cart-summary">
          <span className="section-kicker">ORDER SUMMARY</span><h2>TỔNG QUAN</h2>
          <div className="cart-summary-line"><span>Đã chọn ({selectedItemCount} sản phẩm)</span><strong>{formatStorePrice(selectedSubtotal)}</strong></div>
          <div className="cart-summary-line"><span>Phí vận chuyển</span><strong>Được tính ở bước tiếp theo</strong></div>
          <div className="cart-summary-total"><span>TỔNG TẠM TÍNH ĐÃ CHỌN</span><strong>{formatStorePrice(selectedSubtotal)}</strong></div>
          {hasBlockedItems && <p className="cart-summary-warning">Có sản phẩm được chọn không còn khả dụng hoặc vượt tồn kho. Hãy điều chỉnh trước khi đặt hàng.</p>}
          <button className="cart-checkout-button" type="button" disabled={Boolean(account) && (!selectedItems.length || hasBlockedItems)} onClick={handleCheckout}>TIẾP TỤC ĐẶT HÀNG</button>
          <p className="cart-summary-note">{account ? 'Chỉ những sản phẩm được chọn mới được chuyển sang bước xác nhận. Sản phẩm khác vẫn được giữ trong giỏ.' : 'Bạn có thể thêm sản phẩm vào giỏ hàng mà chưa cần đăng nhập. Đăng nhập chỉ bắt buộc khi đặt hàng.'}</p>
        </aside>
      </div>
    </>}
    {confirmClearOpen && <div className="cart-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !clearing) setConfirmClearOpen(false); }}><section className="cart-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="cart-confirm-title"><span className="section-kicker">12SPORT / CONFIRM ACTION</span><h2 id="cart-confirm-title">XÓA TOÀN BỘ GIỎ HÀNG?</h2><p>Tất cả sản phẩm trong giỏ sẽ bị xóa. Bạn không thể hoàn tác thao tác này.</p><div className="cart-confirm-actions"><button type="button" className="cart-confirm-cancel" disabled={clearing} onClick={() => setConfirmClearOpen(false)}>HỦY</button><button type="button" className="cart-confirm-delete" disabled={clearing} onClick={emptyCart}>{clearing ? 'ĐANG XÓA…' : 'XÓA TẤT CẢ'}</button></div></section></div>}
    <StoreFooter />
  </main>;
}

function CustomerAccountRoute() {
  const { account, signOut } = useAuth();
  return <CustomerAccountPage account={account} signOut={signOut} />;
}
function RoutedRegisterPage() {
  const { account, signUp, checkingSession } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!checkingSession && account) navigate(account.role === 'ADMIN' ? '/admin' : '/home', { replace: true });
  }, [account, checkingSession, navigate]);
  async function handleRegister(details) {
    setBusy(true);
    setError('');
    try {
      const current = await signUp(details);
      navigate(current.role === 'ADMIN' ? '/admin' : '/home', { replace: true });
    } catch (registerError) {
      setError(registerError.message || 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }
  if (checkingSession) return <SessionLoading />;
  return <CustomerRegisterPage onRegister={handleRegister} onClearError={() => setError('')} busy={busy} error={error} />;
}
function RoutedLoginPage({ adminOnly = false }) {
  const { account, signIn, checkingSession } = useAuth(); const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!checkingSession && account) navigate(account.role === 'ADMIN' ? '/admin' : '/home', { replace: true }); }, [account, checkingSession, navigate]);
  async function handleLogin(credentials) { setBusy(true); setError(''); try { const current = await signIn(credentials, adminOnly ? ['ADMIN'] : undefined); navigate(adminOnly || current.role === 'ADMIN' ? '/admin' : '/home', { replace: true }); } catch (loginError) { setError(loginError.message); } finally { setBusy(false); } }
  if (checkingSession) return <SessionLoading />;
  return <LoginPage onLogin={handleLogin} busy={busy} error={error} adminOnly={adminOnly} />;
}
function AdminDashboardRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminDashboardWorkspace account={account} onLogout={handleLogout} />; }
function AdminWorkspaceRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <ProductWorkspace account={account} onLogout={handleLogout} />; }
function AdminCatalogRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminCatalogWorkspace account={account} onLogout={handleLogout} />; }
function AdminInventoryRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminInventoryWorkspace account={account} onLogout={handleLogout} />; }
function AdminOrdersRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminOrdersWorkspace account={account} onLogout={handleLogout} />; }
function AdminCustomersRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminCustomersWorkspace account={account} onLogout={handleLogout} />; }
function AdminCouponsRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminCouponsWorkspace account={account} onLogout={handleLogout} />; }
function AdminNotificationsWorkspace({ account, onLogout }) {
  const [filters, setFilters] = useState({ type: '', isRead: '' });
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState({ items: [], unreadCount: 0, pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [notice, setNotice] = useState('');
  const loadRef = useRef(false);

  const loadNotifications = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminNotifications({ page, limit, ...filters }, { signal });
      setResult(data.data || data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Không thể tải thông báo.');
    } finally {
      if (!signal?.aborted) { setLoading(false); loadRef.current = false; }
    }
  }, [page, limit, filters]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadNotifications(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadNotifications, refreshKey]);

  function refresh() { if (loadRef.current || loading) return; loadRef.current = true; setRefreshKey((v) => v + 1); }
  async function openNotification(item) {
    setSelected(item);
    if (!item.isRead) {
      try {
        const response = await markAdminNotificationRead(item.id);
        window.dispatchEvent(new Event('12sport:admin-notifications-updated'));
        const updated = response.data?.notification || response.notification;
        setResult((current) => ({ ...current, unreadCount: Math.max(0, current.unreadCount - 1), items: current.items.map((row) => row.id === item.id ? { ...row, ...(updated || {}), isRead: true } : row) }));
        setSelected((current) => current?.id === item.id ? { ...current, ...(updated || {}), isRead: true } : current);
      } catch (e) { setError(e.message || 'Không thể cập nhật trạng thái đã đọc.'); }
    }
  }
  async function markSelectedRead() {
    const targets = items.filter((item) => selectedIds.includes(item.id) && !item.isRead);
    if (!targets.length || busy) return;
    setBusy(true); setError('');
    try {
      const outcomes = await Promise.allSettled(targets.map((item) => markAdminNotificationRead(item.id)));
      const succeededIds = targets.filter((item, index) => outcomes[index].status === 'fulfilled').map((item) => item.id);
      if (!succeededIds.length) throw outcomes.find((outcome) => outcome.status === 'rejected')?.reason || new Error('Không thể cập nhật thông báo.');
      window.dispatchEvent(new Event('12sport:admin-notifications-updated'));
      setResult((current) => ({ ...current, unreadCount: Math.max(0, current.unreadCount - succeededIds.length), items: current.items.map((item) => succeededIds.includes(item.id) ? { ...item, isRead: true } : item) }));
      setSelected((current) => current && succeededIds.includes(current.id) ? { ...current, isRead: true } : current);
      setSelectedIds((current) => current.filter((id) => !succeededIds.includes(id)));
      setNotice('Đã đánh dấu ' + succeededIds.length + ' thông báo được chọn là đã đọc.');
      if (succeededIds.length < targets.length) setError('Một số thông báo chưa thể cập nhật. Vui lòng thử lại.');
    } catch (e) { setError(e.message || 'Không thể cập nhật thông báo.'); }
    finally { setBusy(false); }
  }
  async function markSelectedReadForItem(item) {
    if (item.isRead || busy) return;
    setBusy(true); setError('');
    try {
      await markAdminNotificationRead(item.id);
      window.dispatchEvent(new Event('12sport:admin-notifications-updated'));
      setResult((current) => ({ ...current, unreadCount: Math.max(0, current.unreadCount - 1), items: current.items.map((row) => row.id === item.id ? { ...row, isRead: true } : row) }));
      setSelected((current) => current?.id === item.id ? { ...current, isRead: true } : current);
      setSelectedIds((current) => current.filter((id) => id !== item.id));
      setNotice('Đã đánh dấu thông báo là đã đọc.');
    } catch (e) { setError(e.message || 'Không thể cập nhật trạng thái đã đọc.'); }
    finally { setBusy(false); }
  }
  async function removeNotification(item) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await deleteAdminNotification(item.id);
      window.dispatchEvent(new Event('12sport:admin-notifications-updated'));
      const remainingItems = result.items.filter((row) => row.id !== item.id);
      setResult((current) => ({
        ...current,
        unreadCount: Math.max(0, current.unreadCount - (item.isRead ? 0 : 1)),
        items: current.items.filter((row) => row.id !== item.id),
        pagination: { ...current.pagination, totalItems: Math.max(0, current.pagination.totalItems - 1) },
      }));
      setSelected((current) => current?.id === item.id ? null : current);
      setSelectedIds((current) => current.filter((id) => id !== item.id));
      if (remainingItems.length === 0 && page > 1) setPage((current) => current - 1);
      setDeleteTarget(null);
      setNotice('Đã xóa thông báo thành công.');
    } catch (e) { setError(e.message || 'Không thể xóa thông báo.'); }
    finally { setBusy(false); }
  }
  const pagination = result.pagination || { page, limit, totalItems: result.items?.length || 0, totalPages: 1 };
  const items = result.items || [];
  const typeLabels = {};
  const allVisibleSelected = items.length > 0 && items.every((item) => selectedIds.includes(item.id));
  const someVisibleSelected = items.some((item) => selectedIds.includes(item.id));

  function toggleSelectAllVisible(checked) {
    setSelectedIds((current) => {
      const visibleIds = items.map((item) => item.id);
      return checked
        ? [...new Set([...current, ...visibleIds])]
        : current.filter((id) => !visibleIds.includes(id));
    });
  }

  return <div className="admin-shell">
    <AdminSidebar account={account} />
    <main className="workspace">
      <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Thông báo</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
      <section className="page-content admin-notifications-page">
        <div className="page-heading"><div><p className="eyebrow">12SPORT / NOTIFICATIONS</p><h1>Thông báo</h1><p className="muted">Theo dõi cập nhật đơn hàng, sản phẩm và hoạt động hệ thống.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={refresh} /></div></div>
        <div className="summary-strip"><div><span>TỔNG THÔNG BÁO</span><strong>{Number(pagination.totalItems || 0).toLocaleString('vi-VN')}</strong><small>Theo bộ lọc hiện tại</small></div><div><span>CHƯA ĐỌC</span><strong>{Number(result.unreadCount || 0).toLocaleString('vi-VN')}</strong><small>Thông báo cần theo dõi</small></div><div><span>ĐANG HIỂN THỊ</span><strong>{items.length}</strong><small>Trên trang hiện tại</small></div></div>
        <section className="table-panel">
          <div className="toolbar admin-notification-toolbar">
            <div className="admin-notification-selection-actions"><label className="admin-notification-select-all"><input type="checkbox" checked={allVisibleSelected} ref={(element) => { if (element) element.indeterminate = someVisibleSelected && !allVisibleSelected; }} onChange={(event) => toggleSelectAllVisible(event.target.checked)} disabled={!items.length || loading || busy} /><span>Chọn tất cả</span></label><span>{selectedIds.length} đã chọn</span><button className="btn btn-primary btn-sm" type="button" disabled={!selectedIds.some((id) => items.some((item) => item.id === id && !item.isRead)) || busy} onClick={markSelectedRead}>Đánh dấu đã đọc</button><button className="btn btn-outline-secondary btn-sm" type="button" disabled={!selectedIds.length || busy} onClick={() => setSelectedIds([])}>Bỏ chọn</button></div>
            <label className="notification-filter"><span>MÃ LOẠI THÔNG BÁO</span><input className="form-control" type="search" aria-label="Tìm kiếm theo mã loại thông báo" value={filters.type} maxLength={50} placeholder="Ví dụ: ORDER_CREATED" onChange={(e) => { setPage(1); setFilters((v) => ({ ...v, type: e.target.value.trim() })); }} /></label>
            <label className="notification-filter"><span>TRẠNG THÁI</span><select className="form-select filter-select" value={filters.isRead} onChange={(e) => { setPage(1); setFilters((v) => ({ ...v, isRead: e.target.value })); }}><option value="">Tất cả</option><option value="false">Chưa đọc</option><option value="true">Đã đọc</option></select></label>
          </div>
          {error && <div className="alert alert-danger mx-3" role="alert">{error}</div>}
          {notice && <div className="admin-notification-toast" role="status" aria-live="polite">{notice}<button type="button" className="btn-close ms-2" aria-label="Đóng" onClick={() => setNotice('')} /></div>}
          {loading ? <div className="dashboard-loading">Đang tải thông báo…</div> : items.length === 0 ? <div className="empty-state"><strong>Chưa có thông báo</strong><p>Thông báo phù hợp sẽ xuất hiện tại đây.</p></div> : <div className="admin-notification-list">
            {items.map((item) => <article className={'admin-notification-item' + (item.isRead ? '' : ' is-unread') + (selectedIds.includes(item.id) ? ' is-selected' : '')} key={item.id}>
              <label className="admin-notification-select"><input type="checkbox" aria-label="Chọn thông báo" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} /></label>
              <button type="button" className="admin-notification-main" onClick={() => openNotification(item)}>
                <span className="admin-notification-dot" aria-hidden="true" />
                <span className="admin-notification-copy"><strong>{item.title || 'Thông báo'}</strong><span>{item.content || 'Không có nội dung.'}</span><small>{typeLabels[item.type] || item.type || 'Hệ thống'} · {formatDate(item.createdAt)}</small></span>
                {!item.isRead && <span className="admin-notification-unread">CHƯA ĐỌC</span>}
              </button>
              {!item.isRead && <button type="button" className="admin-notification-mark-read" onClick={() => markSelectedReadForItem(item)} disabled={busy}>Đánh dấu đã đọc</button>}
              <button type="button" className="admin-notification-delete" onClick={() => setDeleteTarget(item)} disabled={busy} aria-label="Xóa thông báo">×</button>
            </article>)}
          </div>}
          <div className="table-footer"><span>Hiển thị {items.length ? (page - 1) * limit + 1 : 0}–{(page - 1) * limit + items.length} / {pagination.totalItems || 0}</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((v) => v - 1)}>Trước</button><span>Trang {page} / {Math.max(1, pagination.totalPages || 1)}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= (pagination.totalPages || 1) || loading} onClick={() => setPage((v) => v + 1)}>Sau</button></div></div>
        </section>
      </section>
    </main>
    {deleteTarget && <div className="modal-backdrop-custom admin-notification-delete-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDeleteTarget(null); }}><section className="admin-notification-confirm" role="alertdialog" aria-modal="true" aria-labelledby="admin-notification-delete-title" aria-describedby="admin-notification-delete-description"><span className="admin-notification-confirm-kicker">12SPORT / CONFIRM ACTION</span><div className="admin-notification-confirm-icon" aria-hidden="true">!</div><h2 id="admin-notification-delete-title">XÓA THÔNG BÁO NÀY?</h2><p id="admin-notification-delete-description">Thông báo này sẽ bị xóa khỏi danh sách. Bạn không thể hoàn tác thao tác này.</p><div className="admin-notification-confirm-actions"><button type="button" className="admin-notification-confirm-cancel" disabled={busy} onClick={() => setDeleteTarget(null)}>HỦY</button><button type="button" className="admin-notification-confirm-delete" disabled={busy} onClick={() => removeNotification(deleteTarget)}>{busy ? 'ĐANG XÓA…' : 'XÓA THÔNG BÁO'}</button></div></section></div>}
    {selected && <div className="modal-backdrop-custom" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><section className="catalog-dialog admin-notification-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-notification-title"><div className="dialog-heading"><div><p className="eyebrow">NOTIFICATION DETAIL</p><h2 id="admin-notification-title">{selected.title || 'Thông báo'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" onClick={() => setSelected(null)} /></div><p className="muted">{typeLabels[selected.type] || selected.type || 'Hệ thống'} · {formatDate(selected.createdAt)}</p><p className="admin-notification-detail-content">{selected.content || 'Không có nội dung.'}</p>{selected.relatedEntityType && <p className="muted">Đối tượng liên quan: {selected.relatedEntityType} · {selected.relatedEntityId || '—'}</p>}<div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" onClick={() => setSelected(null)}>Đóng</button><button className="btn btn-danger" type="button" disabled={busy} onClick={() => { setSelected(null); setDeleteTarget(selected); }}>Xóa thông báo</button></div></section></div>}
  </div>;
}

function AdminNotificationsRoute() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  async function handleLogout() { await signOut(); navigate('/login', { replace: true }); }
  return <AdminNotificationsWorkspace account={account} onLogout={handleLogout} />;
}

function AdminAuditLogsRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminAuditLogsWorkspace account={account} onLogout={handleLogout} />; }
function AdminSettingsRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/login', { replace: true }); } return <AdminSettingsWorkspace account={account} onLogout={handleLogout} />; }
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}
function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  const { account } = useAuth();
  const isAdminArea = account?.role === 'ADMIN' || location.pathname.startsWith('/admin');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const sequenceRef = useRef(null);

  useEffect(() => {
    function isTypingTarget(target) {
      return target instanceof HTMLElement && (
        target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        Boolean(target.closest('[contenteditable="true"]'))
      );
    }

    function focusSearch() {
      const candidates = Array.from(document.querySelectorAll(
        'input[type="search"], input[aria-label*="Tìm kiếm"], input[aria-label*="Tìm sản phẩm"], input[placeholder*="Tìm"]'
      ));
      const searchInput = candidates.find((input) =>
        !input.disabled && input.getClientRects().length > 0
      );
      searchInput?.focus();
    }

    function clearSequence() {
      if (sequenceRef.current?.timeout) window.clearTimeout(sequenceRef.current.timeout);
      sequenceRef.current = null;
    }

    function handleGlobalShortcut(event) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
      const typing = isTypingTarget(event.target);

      if (event.key === 'Escape') {
        if (shortcutsOpen) {
          event.preventDefault();
          setShortcutsOpen(false);
        }
        clearSequence();
        return;
      }
      if (shortcutsOpen || typing) return;

      if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((open) => !open);
        clearSequence();
        return;
      }
      if (event.key === '/' && !event.shiftKey) {
        event.preventDefault();
        focusSearch();
        clearSequence();
        return;
      }

      const key = event.key.toLowerCase();
      if (sequenceRef.current?.key === 'g') {
        clearSequence();
        const customerDestinations = { h: '/home', s: '/shop', c: '/cart' };
        const adminDestinations = {
          d: '/admin',
          p: '/admin/products',
          a: '/admin/catalog',
          i: '/admin/inventory',
          o: '/admin/orders',
          u: '/admin/customers',
          m: '/admin/coupons',
          n: '/admin/notifications',
          l: '/admin/audit-logs',
          t: '/admin/settings',
        };
        const destinations = isAdminArea ? adminDestinations : customerDestinations;
        if (destinations[key]) {
          event.preventDefault();
          navigate(destinations[key]);
        }
        return;
      }
      if (key === 'g' && !event.shiftKey) {
        clearSequence();
        const timeout = window.setTimeout(() => { sequenceRef.current = null; }, 900);
        sequenceRef.current = { key: 'g', timeout };
      }
    }

    window.addEventListener('keydown', handleGlobalShortcut);
    return () => {
      window.removeEventListener('keydown', handleGlobalShortcut);
      if (sequenceRef.current?.timeout) window.clearTimeout(sequenceRef.current.timeout);
    };
  }, [navigate, shortcutsOpen, isAdminArea]);

  useEffect(() => {
    if (sequenceRef.current?.timeout) window.clearTimeout(sequenceRef.current.timeout);
    sequenceRef.current = null;
  }, [location.pathname]);

  return <>
  <ScrollToTop />
  <button type="button" className={`global-shortcut-trigger ${isAdminArea ? 'admin-shortcut-trigger' : 'customer-shortcut-trigger'}`} onClick={() => setShortcutsOpen(true)} aria-label="Xem hướng dẫn phím tắt">Phím tắt <kbd>?</kbd></button>
  {shortcutsOpen && <div className={`modal-backdrop-custom global-shortcut-backdrop ${isAdminArea ? 'admin-shortcut-backdrop' : 'customer-shortcut-backdrop'}`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShortcutsOpen(false); }}>
    <section className={`shortcut-dialog global-shortcut-dialog ${isAdminArea ? 'admin-shortcut-dialog' : 'customer-shortcut-dialog'}`} role="dialog" aria-modal="true" aria-labelledby="global-shortcut-title">
      <div className="shortcut-dialog-eyebrow">{isAdminArea ? '12SPORT CONTROL' : '12SPORT STORE'}</div>
      <div className="dialog-heading"><div><h2 id="global-shortcut-title">Phím tắt</h2><p>{isAdminArea ? 'Điều hướng nhanh trong khu vực quản trị' : 'Điều hướng nhanh khi mua sắm'}</p></div><button type="button" className="btn-close" onClick={() => setShortcutsOpen(false)} aria-label="Đóng" /></div>
      {isAdminArea ? <>
        <div className="shortcut-group-title">QUẢN LÝ HỆ THỐNG</div>
        <div className="shortcut-row"><span>Tổng quan</span><kbd>G</kbd><kbd>D</kbd></div>
        <div className="shortcut-row"><span>Sản phẩm</span><kbd>G</kbd><kbd>P</kbd></div>
        <div className="shortcut-row"><span>Danh mục &amp; đội bóng</span><kbd>G</kbd><kbd>A</kbd></div>
        <div className="shortcut-row"><span>Kho hàng</span><kbd>G</kbd><kbd>I</kbd></div>
        <div className="shortcut-row"><span>Đơn hàng</span><kbd>G</kbd><kbd>O</kbd></div>
        <div className="shortcut-row"><span>Khách hàng</span><kbd>G</kbd><kbd>U</kbd></div>
        <div className="shortcut-row"><span>Mã giảm giá</span><kbd>G</kbd><kbd>M</kbd></div>
        <div className="shortcut-row"><span>Thông báo</span><kbd>G</kbd><kbd>N</kbd></div>
        <div className="shortcut-row"><span>Nhật ký hoạt động</span><kbd>G</kbd><kbd>L</kbd></div>
        <div className="shortcut-row"><span>Cài đặt</span><kbd>G</kbd><kbd>T</kbd></div>
      </> : <>
        <div className="shortcut-group-title">MUA SẮM</div>
        <div className="shortcut-row"><span>Trang chủ</span><kbd>G</kbd><kbd>H</kbd></div>
        <div className="shortcut-row"><span>Cửa hàng</span><kbd>G</kbd><kbd>S</kbd></div>
        <div className="shortcut-row"><span>Giỏ hàng</span><kbd>G</kbd><kbd>C</kbd></div>
      </>}
      <div className="shortcut-group-title">DÙNG CHUNG</div>
      <div className="shortcut-row"><span>Tập trung ô tìm kiếm</span><kbd>/</kbd></div>
      <div className="shortcut-row"><span>Mở / đóng hướng dẫn</span><kbd>?</kbd></div>
      <div className="shortcut-row"><span>Đóng hướng dẫn</span><kbd>Esc</kbd></div>
      <p className="shortcut-dialog-note">Nhấn lần lượt <kbd>G</kbd> rồi phím tương ứng trong vòng 0,9 giây. Phím tắt điều hướng chỉ áp dụng trong khu vực hiện tại.</p>
    </section>
  </div>}
  <Suspense fallback={<LazyPageLoading />}>
  <Routes>
  <Route path="/live-try-on-test" element={<LiveTryOnPrototype />} />
  <Route path="/" element={<Navigate to="/home" replace />} />
  <Route element={<PublicLayout />}><Route path="home" element={<PublicHomePage />} /><Route path="shop" element={<ShopPage />} /><Route path="products/:productId" element={<ProductDetailPage />} /><Route path="cart" element={<CartPage />} /><Route path="login" element={<RoutedLoginPage />} /><Route path="register" element={<RoutedRegisterPage />} /><Route path="admin/login" element={<Navigate to="/login" replace />} />
    <Route element={<RequireAuth roles={['CUSTOMER']} />}><Route path="account" element={<CustomerAccountRoute />} /><Route path="checkout" element={<CheckoutPage />} /></Route>
  </Route>
  <Route element={<RequireAuth roles={['ADMIN']} />}><Route path="admin"><Route index element={<AdminDashboardRoute />} /><Route path="products" element={<AdminWorkspaceRoute />} />
      <Route path="catalog" element={<AdminCatalogRoute />} /><Route path="inventory" element={<AdminInventoryRoute />} /><Route path="orders" element={<AdminOrdersRoute />} /><Route path="customers" element={<AdminCustomersRoute />} /> <Route path="coupons" element={<AdminCouponsRoute />} /> <Route path="notifications" element={<AdminNotificationsRoute />} /> <Route path="audit-logs" element={<AdminAuditLogsRoute />} /> <Route path="settings" element={<AdminSettingsRoute />} /></Route></Route>
  <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes>
  </Suspense>
</>; }
function App() { return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>; }
export default App;