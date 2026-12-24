import { Link, useLocation } from 'react-router-dom';

export default function AdminSidebar({ account }) {
  const location = useLocation();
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
      <Link className={'sidebar-link ' + (isActive('/admin/audit-logs') ? 'active' : '')} to="/admin/audit-logs"><span aria-hidden="true">≡</span> Nhật ký hoạt động</Link>
      <Link className={'sidebar-link ' + (isActive('/admin/settings') ? 'active' : '')} to="/admin/settings"><span aria-hidden="true">⚙</span> Cài đặt</Link>
      <div className="sidebar-foot">
        <div className="avatar">{(account.fullName || 'A').slice(0, 1).toUpperCase()}</div>
        <div className="account-meta"><strong>{account.fullName || 'Admin'}</strong><small>{account.email}</small></div>
      </div>
    </aside>
  );
}
