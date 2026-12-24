import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LazyPageLoading, SessionLoading } from './components/Loading';
import { useAuth } from './context/auth-context';
import AuthProvider from './context/AuthProvider';
import StoreLayout from './layouts/StoreLayout';
import CartPage from './pages/public/CartPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import ProductDetailPage from './pages/public/ProductDetailPage';
import RegisterPage from './pages/public/RegisterPage';
import ShopPage from './pages/public/ShopPage';

const CustomerAccountPage = lazy(() => import('./pages/CustomerAccountPage'));

const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));

// Khách mua hàng không phải tải mã của trang quản trị.
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AuditLogsPage = lazy(() => import('./pages/admin/AuditLogsPage'));
const CatalogPage = lazy(() => import('./pages/admin/CatalogPage'));
const CouponsPage = lazy(() => import('./pages/admin/CouponsPage'));
const CustomersPage = lazy(() => import('./pages/admin/CustomersPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const InventoryPage = lazy(() => import('./pages/admin/InventoryPage'));
const OrdersPage = lazy(() => import('./pages/admin/OrdersPage'));
const ProductsPage = lazy(() => import('./pages/admin/ProductsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

function RequireAuth({ roles }) {
  const { account, checkingSession } = useAuth(); const location = useLocation();
  if (checkingSession) return <SessionLoading />;
  if (!account) return <Navigate to={roles?.includes('ADMIN') ? '/admin/login' : '/login'} replace state={{ from: location }} />;
  if (roles && !roles.includes(account.role)) return <Navigate to={account.role === 'ADMIN' ? '/admin/products' : '/account'} replace />;
  return <Outlet />;
}

function CustomerAccountRoute() {
  const { account, signOut } = useAuth();
  return <CustomerAccountPage account={account} signOut={signOut} />;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search]);
  return null;
}

function AppRoutes() { return <>
  <ScrollToTop />
  <Suspense fallback={<LazyPageLoading />}>
  <Routes>
  <Route path="/" element={<Navigate to="/home" replace />} />
  <Route element={<StoreLayout />}><Route path="home" element={<HomePage />} /><Route path="shop" element={<ShopPage />} /><Route path="products/:productId" element={<ProductDetailPage />} /><Route path="cart" element={<CartPage />} /><Route path="login" element={<LoginPage />} /><Route path="register" element={<RegisterPage />} /><Route path="admin/login" element={<LoginPage adminOnly />} />
    <Route element={<RequireAuth roles={['CUSTOMER']} />}><Route path="account" element={<CustomerAccountRoute />} /><Route path="checkout" element={<CheckoutPage />} /></Route>
  </Route>
  <Route element={<RequireAuth roles={['ADMIN']} />}><Route path="admin" element={<AdminLayout />}><Route index element={<DashboardPage />} /><Route path="products" element={<ProductsPage />} />
      <Route path="catalog" element={<CatalogPage />} /><Route path="inventory" element={<InventoryPage />} /><Route path="orders" element={<OrdersPage />} /><Route path="customers" element={<CustomersPage />} /> <Route path="coupons" element={<CouponsPage />} /> <Route path="audit-logs" element={<AuditLogsPage />} /> <Route path="settings" element={<SettingsPage />} /></Route></Route>
  <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes>
  </Suspense>
</>; }

function App() { return <BrowserRouter><AuthProvider><TooltipProvider><AppRoutes /><Toaster position="bottom-right" /></TooltipProvider></AuthProvider></BrowserRouter>; }

export default App;
