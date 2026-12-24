import { Suspense, useState } from 'react';
import { ChevronDownIcon, LogOutIcon, MenuIcon, ReceiptTextIcon, ShoppingBagIcon, UserIcon } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import PageLoading from '../components/PageLoading';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { listPublicCatalog } from '../services/api';
import CartCount from './components/CartCount';
import SearchSheet from './components/SearchSheet';

const AUTH_PATHS = ['/login', '/register', '/admin/login'];
const EMPTY_CATALOG = { categories: [], teams: [], seasons: [] };

async function loadCatalog(signal) {
  const [categories, teams, seasons] = await Promise.all(['categories', 'teams', 'seasons'].map((entity) => listPublicCatalog(entity, { signal })));
  return { categories: categories.categories || [], teams: teams.teams || [], seasons: seasons.seasons || [] };
}

function BrowseMenu({ label, param, items }) {
  if (!items.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" className="h-11 px-3">{label}<ChevronDownIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 min-w-56">
        {items.map((item) => <DropdownMenuItem key={item.id} asChild><Link to={`/shop?${param}=${item.id}`}>{item.name}</Link></DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenu({ catalog }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const group = (title, param, items) => items.length > 0 && (
    <div className="flex flex-col">
      <h2 className="py-2 text-sm text-muted-foreground">{title}</h2>
      {items.map((item) => <Link key={item.id} to={`/shop?${param}=${item.id}`} onClick={close} className="flex min-h-11 items-center border-t py-2">{item.name}</Link>)}
    </div>
  );
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className="-ml-3 lg:hidden" aria-label="Mở menu"><MenuIcon className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" title="Menu">
        <nav aria-label="Menu di động" className="flex flex-col gap-8">
          <div className="flex flex-col text-xl font-semibold">
            <Link to="/home" onClick={close} className="flex min-h-12 items-center">Trang chủ</Link>
            <Link to="/shop" onClick={close} className="flex min-h-12 items-center">Tất cả áo</Link>
          </div>
          {group('Danh mục', 'categoryId', catalog.categories)}
          {group('Đội bóng', 'teamId', catalog.teams)}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function AccountMenu() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  const triggerClass = 'h-11 px-3 max-lg:size-11 max-lg:px-0';
  if (!account) return <Button asChild variant="ghost" className={triggerClass}><Link to="/login"><UserIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Đăng nhập</span></Link></Button>;
  if (account.role !== 'CUSTOMER') return <Button asChild variant="ghost" className="h-11 px-3"><Link to="/admin">Quản trị</Link></Button>;

  async function handleSignOut() {
    try {
      await signOut();
      toast.success('Bạn đã đăng xuất.');
      navigate('/home', { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" className={triggerClass}><UserIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Tài khoản</span></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col"><span className="truncate">{account.fullName || 'Khách hàng'}</span><span className="truncate font-normal text-muted-foreground">{account.email}</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/account"><UserIcon aria-hidden="true" />Thông tin tài khoản</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/account?tab=orders"><ReceiptTextIcon aria-hidden="true" />Đơn hàng</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut}><LogOutIcon aria-hidden="true" />Đăng xuất</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Footer({ catalog }) {
  const linkClass = 'underline-offset-4 hover:underline';
  return (
    <footer className="mt-24 border-t">
      <div className="store-container grid gap-10 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-3"><Logo /><p className="max-w-xs text-muted-foreground">Áo bóng đá cho những người đứng ngoài đường biên mà vẫn ở trong trận.</p></div>
        <nav aria-label="Mua sắm" className="flex flex-col gap-3">
          <Link className={linkClass} to="/shop">Tất cả áo</Link>
          {catalog.categories.slice(0, 4).map((item) => <Link key={item.id} className={linkClass} to={'/shop?categoryId=' + item.id}>{item.name}</Link>)}
        </nav>
        <nav aria-label="Khách hàng" className="flex flex-col gap-3">
          <Link className={linkClass} to="/cart">Giỏ hàng</Link>
          <Link className={linkClass} to="/account">Tài khoản</Link>
          <Link className={linkClass} to="/account?tab=orders">Đơn hàng</Link>
        </nav>
      </div>
      <p className="store-container pb-8 text-sm text-muted-foreground">© 2026 12SPORT</p>
    </footer>
  );
}

/** Khung chung của cửa hàng. Trang con lấy danh mục, đội và mùa giải qua useOutletContext(). */
export default function StoreLayout() {
  const { account } = useAuth();
  const { pathname } = useLocation();
  const { data, error, loading, reload } = useLoad('catalog', loadCatalog);
  const catalog = data || EMPTY_CATALOG;

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#noi-dung" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Bỏ qua menu, tới nội dung</a>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="store-container flex h-16 items-center">
          <MobileMenu catalog={catalog} />
          <Logo className="lg:mr-8" />
          <nav aria-label="Điều hướng chính" className="hidden items-center lg:flex">
            <Button asChild variant="ghost" className="h-11 px-3"><Link to="/shop">Tất cả áo</Link></Button>
            <BrowseMenu label="Danh mục" param="categoryId" items={catalog.categories} />
            <BrowseMenu label="Đội bóng" param="teamId" items={catalog.teams} />
          </nav>
          <div className="ml-auto flex items-center max-lg:-mr-3 lg:-mr-3">
            <SearchSheet teams={catalog.teams} />
            {account?.role === 'CUSTOMER' && <NotificationBell role="CUSTOMER" />}
            <AccountMenu />
            <Button asChild variant="ghost" className="relative h-11 px-3 max-lg:size-11 max-lg:px-0"><Link to="/cart"><ShoppingBagIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Giỏ hàng</span><CartCount /></Link></Button>
          </div>
        </div>
      </header>
      <div id="noi-dung" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<PageLoading />}><Outlet context={{ catalog, catalogError: error, catalogLoading: loading, reloadCatalog: reload }} /></Suspense></div>
      {!AUTH_PATHS.includes(pathname) && <Footer catalog={catalog} />}
    </div>
  );
}
