import { Suspense, useState } from 'react';
import { LogOutIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, StoreIcon } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import AdminSidebar from '../components/admin/AdminSidebar';
import { ADMIN_PAGES } from '../components/admin/admin-pages';
import BrandMark from '../components/BrandMark';
import NotificationMenu from '../components/NotificationMenu';
import { PanelSkeleton } from '../components/Skeletons';
import { useAuth } from '../context/auth-context';

const SIDEBAR_STORAGE_KEY = 'nnkb.admin.sidebar.collapsed';

function readCollapsed() {
  try { return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'; } catch { return false; }
}

function MobileSidebar() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className="-ml-2 lg:hidden" aria-label="Mở menu quản trị"><MenuIcon className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" className="gap-0 overflow-y-auto">
        <SheetHeader className="border-b"><SheetTitle>12SPORT quản trị</SheetTitle><SheetDescription className="sr-only">Các trang quản trị</SheetDescription></SheetHeader>
        <AdminSidebar onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function AccountMenu({ account, onLogout }) {
  const name = account.fullName || 'Admin';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={'Tài khoản quản trị ' + name}><span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{name.slice(0, 1).toUpperCase()}</span></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5"><span className="truncate">{name}</span><span className="truncate text-xs font-normal text-muted-foreground">{account.email}</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link className="text-inherit no-underline" to="/home"><StoreIcon aria-hidden="true" />Xem cửa hàng</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={onLogout}><LogOutIcon aria-hidden="true" />Đăng xuất</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function AdminLayout() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const page = ADMIN_PAGES.find((item) => item.path === pathname.replace(/\/$/, ''));

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0'); } catch { /* Trình duyệt chặn lưu trữ: chỉ mất phần ghi nhớ. */ }
  }
  async function handleLogout() {
    await signOut();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="admin-shell theme-control flex-row">
      <a href="#noi-dung" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Bỏ qua menu, tới nội dung</a>
      <aside className={cn('sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r bg-muted lg:flex', collapsed ? 'w-16' : 'w-60')}>
        <div className={cn('flex h-16 shrink-0 items-center border-b px-5', collapsed && 'justify-center px-0')}>{collapsed ? <Link to="/admin" aria-label="12SPORT quản trị, về trang chính" className="text-xl font-extrabold text-brand no-underline">12</Link> : <BrandMark to="/admin" suffix="Quản trị" />}</div>
        <AdminSidebar collapsed={collapsed} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4 lg:px-6">
          <MobileSidebar />
          <Button variant="ghost" size="icon-lg" className="-ml-2 hidden lg:inline-flex" onClick={toggleSidebar} aria-expanded={!collapsed} aria-label={collapsed ? 'Mở rộng menu quản trị' : 'Thu gọn menu quản trị'}>{collapsed ? <PanelLeftOpenIcon className="size-5" aria-hidden="true" /> : <PanelLeftCloseIcon className="size-5" aria-hidden="true" />}</Button>
          <nav aria-label="Vị trí hiện tại" className="min-w-0 flex-1">
            <ol className="m-0 flex list-none items-center gap-2 p-0 text-sm">
              {pathname !== '/admin' && <li className="hidden sm:block"><Link className="text-muted-foreground no-underline hover:text-foreground hover:underline" to="/admin">Quản trị</Link><span aria-hidden="true" className="ml-2 text-muted-foreground">/</span></li>}
              <li aria-current="page" className="truncate font-semibold text-foreground">{page?.label || 'Quản trị'}</li>
            </ol>
          </nav>
          <NotificationMenu role="ADMIN" />
          <AccountMenu account={account} onLogout={handleLogout} />
        </header>
        <main id="noi-dung" tabIndex={-1} className="min-w-0 flex-1 outline-none"><Suspense fallback={<PanelSkeleton label="Đang tải trang…" className="p-4 lg:p-8" />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}
