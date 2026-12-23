import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentAccount, listAdminProducts, login, logout } from './services/api';
import './App.css';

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

function formatPrice(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—';
}

function LoginPage({ onLogin, busy, error, adminOnly = true }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  function handleSubmit(event) { event.preventDefault(); onLogin({ email: email.trim(), password }); }
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link className="auth-brand" to="/"><span className="brand-mark">N</span><span>12SPORT <small>FOOTBALL APPAREL</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-kicker">THE BEAUTIFUL GAME, WORN WITH PRIDE</span><h2>Mặc màu áo.<br/>Sống trọn đam mê.</h2><p>Không chỉ là một chiếc áo. Đó là câu chuyện của đội bóng bạn yêu.</p></div>
        <div className="auth-visual-foot"><span>EST. 2026</span><span>MADE FOR FOOTBALL FANS</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <Link className="auth-back" to="/">← Trở về cửa hàng</Link>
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
          {!adminOnly && <p className="auth-switch">Bạn chưa có tài khoản? <span>Đăng ký sẽ được bổ sung.</span></p>}
          <p className="auth-legal">Bằng việc tiếp tục, bạn đồng ý với các điều khoản sử dụng của 12SPORT.</p>
        </div>
      </section>
    </main>
  );
}
function ProductWorkspace({ account, onLogout }) {
  const searchRef = useRef(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(readColumns);
  const [showColumns, setShowColumns] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const visibleColumns = useMemo(() => columns.filter((column) => column.visible), [columns]);

  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminProducts({ page, limit, keyword, status, sortBy, sortOrder }, { signal });
      setResult(data);
    } catch (loadError) {
      if (loadError.name !== 'AbortError') setError(loadError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, keyword, status, sortBy, sortOrder]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadProducts(controller.signal), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadProducts, refreshKey]);

  useEffect(() => {
    localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(columns.filter((column) => column.visible).map((column) => column.key)));
  }, [columns]);

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      const isTyping = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (event.key === 'Escape') { setShowShortcuts(false); setShowColumns(false); }
      if (!isTyping && (event.key === '/' || (event.ctrlKey && event.key.toLowerCase() === 'k'))) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (!isTyping && event.key === '?' && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        setShowShortcuts((current) => !current);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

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
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark small">N</span><span>12SPORT <b>ADMIN</b></span></div>
        <div className="sidebar-caption">QUẢN LÝ CỬA HÀNG</div>
        <button className="sidebar-link active" type="button"><span>▦</span> Sản phẩm</button>
        <div className="sidebar-foot">
          <div className="avatar">{(account.fullName || 'A').slice(0, 1).toUpperCase()}</div>
          <div className="account-meta"><strong>{account.fullName || 'Admin'}</strong><small>{account.email}</small></div>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div><span className="breadcrumb-muted">Quản lý cửa hàng</span><span className="breadcrumb-separator">/</span><strong>Sản phẩm</strong></div>
          <div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div>
        </header>
        <section className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">PRODUCT MANAGEMENT</p><h1>Quản lý sản phẩm</h1><p className="muted">Theo dõi danh mục áo đấu, giá bán và trạng thái kinh doanh.</p></div>
            <div className="heading-actions">
              <button className="btn btn-outline-secondary" type="button" onClick={() => setRefreshKey((value) => value + 1)}>↻ Làm mới</button>
              <button className="btn btn-primary" type="button" disabled title="Chức năng tạo sản phẩm sẽ được triển khai tiếp theo">＋ Thêm sản phẩm</button>
            </div>
          </div>
          <div className="summary-strip">
            <div><span>Tổng sản phẩm theo bộ lọc</span><strong>{result.pagination.totalItems.toLocaleString('vi-VN')}</strong></div>
            <div><span>Trang hiện tại</span><strong>{result.pagination.page} / {Math.max(result.pagination.totalPages, 1)}</strong></div>
            <div><span>Kích thước trang</span><strong>{limit} sản phẩm</strong></div>
          </div>
          <section className="table-panel">
            <div className="toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input ref={searchRef} value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Tìm tên, mã, đội bóng…" aria-label="Tìm kiếm sản phẩm" /><kbd>/</kbd></div>
              <select className="form-select filter-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Lọc trạng thái">
                <option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option>
              </select>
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
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive">
              <table className="table product-table align-middle mb-0">
                <thead><tr>{visibleColumns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
                <tbody>
                  {loading && <tr><td colSpan={visibleColumns.length} className="empty-state">Đang tải dữ liệu sản phẩm…</td></tr>}
                  {!loading && result.items.length === 0 && <tr><td colSpan={visibleColumns.length} className="empty-state">Không tìm thấy sản phẩm phù hợp.</td></tr>}
                  {!loading && result.items.map((product) => <tr key={product.id}>{visibleColumns.map((column) => <td key={column.key}>{renderCell(product, column.key)}</td>)}</tr>)}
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
          <p className="keyboard-hint">Phím tắt: <kbd>/</kbd> tìm kiếm <kbd>?</kbd> trợ giúp <span>·</span> Nhấn Esc để đóng bảng trợ giúp.</p>
        </section>
      </main>
      {showShortcuts && <div className="modal-backdrop-custom" role="presentation" onClick={() => setShowShortcuts(false)}>
        <section className="shortcut-dialog" role="dialog" aria-modal="true" aria-labelledby="shortcut-title" onClick={(event) => event.stopPropagation()}>
          <div className="dialog-heading"><h2 id="shortcut-title">Phím tắt</h2><button type="button" className="btn-close" onClick={() => setShowShortcuts(false)} aria-label="Đóng" /></div>
          <div className="shortcut-row"><span>Tập trung ô tìm kiếm</span><kbd>/</kbd><span className="muted">hoặc Ctrl + K</span></div>
          <div className="shortcut-row"><span>Mở / đóng trợ giúp phím tắt</span><kbd>?</kbd></div>
          <div className="shortcut-row"><span>Đóng bảng đang mở</span><kbd>Esc</kbd></div>
        </section>
      </div>}
    </div>
  );
}

const AuthContext = createContext(null);
function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth phải được sử dụng bên trong AuthProvider.'); return context; }
function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  useEffect(() => { let active = true; getCurrentAccount().then((current) => { if (active) setAccount(current); }).catch(() => { if (active) setAccount(null); }).finally(() => { if (active) setCheckingSession(false); }); return () => { active = false; }; }, []);
  const signIn = useCallback(async (credentials, allowedRoles) => { const current = await login(credentials); if (allowedRoles && !allowedRoles.includes(current.role)) { try { await logout(); } catch { /* Do not keep a session outside its permitted area. */ } throw new Error('Tài khoản này không có quyền truy cập khu vực quản trị.'); } setAccount(current); return current; }, []);
  const signOut = useCallback(async () => { try { await logout(); } finally { setAccount(null); } }, []);
  const value = useMemo(() => ({ account, checkingSession, signIn, signOut }), [account, checkingSession, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
function SessionLoading() { return <main className="loading-shell"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Đang tải</span></div><p>Đang kiểm tra phiên đăng nhập…</p></main>; }
function RequireAuth({ roles }) {
  const { account, checkingSession } = useAuth(); const location = useLocation();
  if (checkingSession) return <SessionLoading />;
  if (!account) return <Navigate to={roles?.includes('ADMIN') ? '/admin/login' : '/login'} replace state={{ from: location }} />;
  if (roles && !roles.includes(account.role)) return <Navigate to={account.role === 'ADMIN' ? '/admin/products' : '/account'} replace />;
  return <Outlet />;
}
function PublicLayout() {
  return <div className="public-layout">
    <header className="public-header">
      <Link className="public-brand" to="/"><span className="brand-mark">N</span><span className="brand-word">12SPORT<small>FOOTBALL APPAREL</small></span></Link>
      <nav className="main-nav" aria-label="Điều hướng chính"><a href="#collections">Bộ sưu tập</a><a href="#story">Câu chuyện</a><a href="#benefits">Dịch vụ</a></nav>
      <div className="header-actions"><Link className="header-admin-link" to="/admin/login">Quản trị</Link><Link className="header-login" to="/login">Tài khoản <span>↗</span></Link></div>
    </header>
    <Outlet />
  </div>;
}
function CustomerLayout() {
  const { account, signOut } = useAuth(); const navigate = useNavigate();
  async function handleLogout() { await signOut(); navigate('/', { replace: true }); }
  return <div className="customer-layout"><header className="customer-header"><Link className="public-brand" to="/">12SPORT <span>FOOTBALL APPAREL</span></Link><div className="customer-account"><span>{account.fullName || account.email}</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={handleLogout}>Đăng xuất</button></div></header><main className="customer-content"><Outlet /></main></div>;
}
function PublicHomePage() {
  return <div className="storefront">
    <section className="hero-section">
      <div className="hero-copy"><span className="hero-eyebrow"><i/> NEW SEASON / FOOTBALL CULTURE</span><h1>BUILT FOR<br/><em>THE GAME.</em></h1><p>Mỗi màu áo là một niềm tin. Mỗi trận đấu là một ký ức. Chọn chiếc áo kể câu chuyện bóng đá của bạn.</p><div className="hero-actions"><a className="hero-cta" href="#collections">KHÁM PHÁ BỘ SƯU TẬP <span>↗</span></a><span className="hero-note">YOUR CLUB. YOUR COLORS. YOUR STORY.</span></div></div>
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
        <a className="collection-card collection-club" href="/login"><div className="collection-image"/><span className="collection-number">01 / CLUB CULTURE</span><div className="collection-info"><div><h3>CLUB<br/>LEGENDS.</h3><p>Khoác lên màu áo bạn yêu.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-match" href="/login"><div className="collection-image"/><span className="collection-number">02 / MATCH DAY</span><div className="collection-info"><div><h3>MATCH<br/>DAY.</h3><p>Sẵn sàng cho ngày bóng lăn.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-training" href="/login"><div className="collection-image"/><span className="collection-number">03 / TRAINING GROUND</span><div className="collection-info"><div><h3>TRAINING<br/>MINDSET.</h3><p>Năng lượng trên mọi mặt sân.</p></div><span className="collection-arrow">↗</span></div></a>
      </div>
    </section>
    <section className="manifesto-section" id="story"><div className="manifesto-mark">N.</div><div><span className="section-kicker">OUR FOOTBALL DNA / 02</span><h2>IT'S NOT JUST<br/>A <em>SHIRT.</em></h2><p>Đó là màu cờ sắc áo. Là những người xa lạ cùng ăn mừng một bàn thắng. Là cảm xúc không cần lời giải thích. 12SPORT dành cho những người sống cùng bóng đá — trên sân và ngoài sân cỏ.</p><Link to="/login" className="text-link">GIA NHẬP CỘNG ĐỒNG <span>↗</span></Link></div><div className="manifesto-side">EST. 2026<br/>BUILT FOR THE LOVE OF FOOTBALL</div></section>
    <section className="benefits-section" id="benefits"><div className="benefit-item"><span>01</span><strong>CHỌN ÁO DỄ DÀNG</strong><p>Tìm kiếm theo đội bóng, mùa giải và phong cách.</p></div><div className="benefit-item"><span>02</span><strong>ĐẶT HÀNG TIỆN LỢI</strong><p>Trải nghiệm mua sắm rõ ràng, thuận tiện.</p></div><div className="benefit-item"><span>03</span><strong>ĐỒNG HÀNH ĐAM MÊ</strong><p>Không gian dành riêng cho cộng đồng yêu bóng đá.</p></div></section>
    <footer className="store-footer"><Link className="public-brand" to="/"><span className="brand-mark">N</span><span className="brand-word">12SPORT<small>FOOTBALL APPAREL</small></span></Link><span>FOOTBALL CONNECTS US ALL.</span><span>© 2026 12SPORT FOOTBALL APPAREL</span></footer>
  </div>;
}
function CustomerAccountPage() { const { account } = useAuth(); return <section className="customer-welcome"><span className="section-kicker">YOUR 12SPORT / ACCOUNT</span><h1>Xin chào,<br/><em>{account.fullName || account.email}</em></h1><p className="muted">Bạn đã đăng nhập thành công. Không gian hồ sơ, địa chỉ, giỏ hàng và đơn hàng sẽ được hoàn thiện theo từng hạng mục Frontend.</p><div className="account-preview-grid"><div><span>01</span><strong>THÔNG TIN CÁ NHÂN</strong><small>Hồ sơ tài khoản</small></div><div><span>02</span><strong>ĐƠN HÀNG CỦA TÔI</strong><small>Lịch sử mua sắm</small></div><div><span>03</span><strong>ĐỊA CHỈ GIAO HÀNG</strong><small>Thông tin nhận hàng</small></div></div></section>; }
function RoutedLoginPage({ adminOnly = false }) {
  const { account, signIn, checkingSession } = useAuth(); const location = useLocation(); const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!checkingSession && account) navigate(account.role === 'ADMIN' ? '/admin/products' : '/account', { replace: true }); }, [account, checkingSession, navigate]);
  async function handleLogin(credentials) { setBusy(true); setError(''); try { const current = await signIn(credentials, adminOnly ? ['ADMIN'] : undefined); const requestedPath = location.state?.from?.pathname; navigate(adminOnly ? '/admin/products' : (requestedPath || (current.role === 'ADMIN' ? '/admin/products' : '/account')), { replace: true }); } catch (loginError) { setError(loginError.message); } finally { setBusy(false); } }
  if (checkingSession) return <SessionLoading />;
  return <LoginPage onLogin={handleLogin} busy={busy} error={error} adminOnly={adminOnly} />;
}
function AdminWorkspaceRoute() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <ProductWorkspace account={account} onLogout={handleLogout} />; }
function AppRoutes() { return <Routes>
  <Route element={<PublicLayout />}><Route index element={<PublicHomePage />} /><Route path="login" element={<RoutedLoginPage />} /><Route path="admin/login" element={<RoutedLoginPage adminOnly />} /></Route>
  <Route element={<RequireAuth roles={['CUSTOMER']} />}><Route element={<CustomerLayout />}><Route path="account" element={<CustomerAccountPage />} /></Route></Route>
  <Route element={<RequireAuth roles={['ADMIN']} />}><Route path="admin"><Route path="products" element={<AdminWorkspaceRoute />} /></Route></Route>
  <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>; }
function App() { return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>; }
export default App;