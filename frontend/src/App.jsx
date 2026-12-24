import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import CartCount from './components/CartCount';
import { LazyPageLoading, SessionLoading } from './components/Loading';
import NotificationMenu from './components/NotificationMenu';
import { useAuth } from './context/auth-context';
import AuthProvider from './context/AuthProvider';
import AuditLogsPage from './pages/admin/AuditLogsPage';
import CatalogPage from './pages/admin/CatalogPage';
import CouponsPage from './pages/admin/CouponsPage';
import CustomersPage from './pages/admin/CustomersPage';
import DashboardPage from './pages/admin/DashboardPage';
import InventoryPage from './pages/admin/InventoryPage';
import OrdersPage from './pages/admin/OrdersPage';
import ProductsPage from './pages/admin/ProductsPage';
import SettingsPage from './pages/admin/SettingsPage';
import CartPage from './pages/public/CartPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import ProductDetailPage from './pages/public/ProductDetailPage';
import RegisterPage from './pages/public/RegisterPage';
import ShopPage from './pages/public/ShopPage';
import './App.css';
import './styles/store-theme.css';

const CustomerAccountPage = lazy(() => import('./pages/CustomerAccountPage'));

const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));

function RequireAuth({ roles }) {
  const { account, checkingSession } = useAuth(); const location = useLocation();
  if (checkingSession) return <SessionLoading />;
  if (!account) return <Navigate to={roles?.includes('ADMIN') ? '/admin/login' : '/login'} replace state={{ from: location }} />;
  if (roles && !roles.includes(account.role)) return <Navigate to={account.role === 'ADMIN' ? '/admin/products' : '/account'} replace />;
  return <Outlet />;
}

function PublicLayout() {
  const { account } = useAuth();
  const customer = account?.role === 'CUSTOMER';
  return <div className="public-layout theme-store">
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

function CustomerAccountRoute() {
  const { account, signOut } = useAuth();
  return <CustomerAccountPage account={account} signOut={signOut} />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function AppRoutes() { return <>
  <ScrollToTop />
  <Suspense fallback={<LazyPageLoading />}>
  <Routes>
  <Route path="/" element={<Navigate to="/home" replace />} />
  <Route element={<PublicLayout />}><Route path="home" element={<HomePage />} /><Route path="shop" element={<ShopPage />} /><Route path="products/:productId" element={<ProductDetailPage />} /><Route path="cart" element={<CartPage />} /><Route path="login" element={<LoginPage />} /><Route path="register" element={<RegisterPage />} /><Route path="admin/login" element={<LoginPage adminOnly />} />
    <Route element={<RequireAuth roles={['CUSTOMER']} />}><Route path="account" element={<CustomerAccountRoute />} /><Route path="checkout" element={<CheckoutPage />} /></Route>
  </Route>
  <Route element={<RequireAuth roles={['ADMIN']} />}><Route path="admin"><Route index element={<DashboardPage />} /><Route path="products" element={<ProductsPage />} />
      <Route path="catalog" element={<CatalogPage />} /><Route path="inventory" element={<InventoryPage />} /><Route path="orders" element={<OrdersPage />} /><Route path="customers" element={<CustomersPage />} /> <Route path="coupons" element={<CouponsPage />} /> <Route path="audit-logs" element={<AuditLogsPage />} /> <Route path="settings" element={<SettingsPage />} /></Route></Route>
  <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes>
  </Suspense>
</>; }

function App() { return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>; }

export default App;
