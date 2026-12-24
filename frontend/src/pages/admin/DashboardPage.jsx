import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import { getAdminDashboard } from '../../services/api';
import { formatCompactNumber, formatPrice } from '../../utils/format';

const adminDashboardCache = new Map();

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
    <div className="admin-shell theme-control">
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

export default function DashboardPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminDashboardWorkspace account={account} onLogout={handleLogout} />; }
