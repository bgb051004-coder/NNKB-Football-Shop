import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PageLoading from '../components/PageLoading';
import { useLoad } from '../hooks/use-load';
import { listPublicCatalog } from '../services/api';
import StoreFooter from './components/StoreFooter';
import StoreHeader from './components/StoreHeader';

const AUTH_PATHS = ['/login', '/register'];
const EMPTY_CATALOG = { categories: [], teams: [], seasons: [] };

async function loadCatalog(signal) {
  const [categories, teams, seasons] = await Promise.all(['categories', 'teams', 'seasons'].map((entity) => listPublicCatalog(entity, { signal })));
  return { categories: categories.categories || [], teams: teams.teams || [], seasons: seasons.seasons || [] };
}

/** Khung chung của cửa hàng. Trang con lấy danh mục, đội và mùa giải qua useOutletContext(). */
export default function StoreLayout() {
  const { pathname } = useLocation();
  const { data, error, loading, reload } = useLoad('catalog', loadCatalog);
  // Đăng nhập và đăng ký chỉ có form và logo.
  const isAuthPage = AUTH_PATHS.includes(pathname);
  const catalog = data || EMPTY_CATALOG;

  return (
    <div className="flex min-h-dvh flex-col">
      {!isAuthPage && <a href="#noi-dung" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Bỏ qua menu, tới nội dung</a>}
      {!isAuthPage && <StoreHeader catalog={catalog} />}
      <div id="noi-dung" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<PageLoading />}><Outlet context={{ catalog, catalogError: error, catalogLoading: loading, reloadCatalog: reload }} /></Suspense></div>
      {!isAuthPage && <StoreFooter catalog={catalog} />}
    </div>
  );
}
