import { Suspense, useState } from 'react';
import { ChevronDownIcon, LogOutIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, StoreIcon } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import '../styles/legacy.css';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/auth-context';
import { ADMIN_PAGES } from './pages';

const SIDEBAR_STORAGE_KEY = 'nnkb.admin.sidebar.collapsed';

function readCollapsed() {
  try { return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'; } catch { return false; }
}

function AdminNav({ collapsed = false, onNavigate }) {
  return (
    <nav aria-label="Menu quản trị" className="flex flex-col gap-1">
      {ADMIN_PAGES.map(({ path, label, icon: Icon }) => {
        const link = (
          <NavLink key={path} to={path} end={path === '/admin'} onClick={onNavigate} className={cn('flex h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-foreground [&[aria-current=page]>svg]:text-brand', collapsed && 'justify-center px-0')}>
            <Icon className="size-4 shrink-0" aria-hidden="true" /><span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
          </NavLink>
        );
        return collapsed ? <Tooltip key={path} label={label} side="right">{link}</Tooltip> : link;
      })}
    </nav>
  );
}

function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Mở menu quản trị"><MenuIcon className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" title="Quản trị"><AdminNav onNavigate={() => setOpen(false)} /></SheetContent>
    </Sheet>
  );
}

function AccountMenu() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  const name = account.fullName || 'Quản trị viên';
  async function handleSignOut() {
    try {
      await signOut();
      navigate('/admin/login', { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" className="-mr-3 max-w-48 px-3" aria-label={'Tài khoản ' + name}><span className="truncate">{name}</span><ChevronDownIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col"><span className="truncate">{name}</span><span className="truncate font-normal text-muted-foreground">{account.email}</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/home"><StoreIcon aria-hidden="true" />Xem cửa hàng</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut}><LogOutIcon aria-hidden="true" />Đăng xuất</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0'); } catch { /* Trình duyệt chặn lưu trữ: chỉ mất phần ghi nhớ. */ }
  }

  return (
    <div className="flex min-h-dvh text-sm">
      <a href="#noi-dung" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Bỏ qua menu, tới nội dung</a>
      <aside className={cn('sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 overflow-y-auto border-r p-3 lg:flex', collapsed ? 'w-16' : 'w-56')}>
        <div className={cn('flex h-10 shrink-0 items-center px-3', collapsed && 'justify-center px-0')}>{collapsed ? <Link to="/admin" aria-label="12SPORT quản trị, về trang chính" className="text-xl font-semibold text-brand">12</Link> : <Logo to="/admin" suffix="Quản trị" />}</div>
        <AdminNav collapsed={collapsed} />
        <Button variant="ghost" className={cn('mt-auto justify-start gap-3 px-3 font-normal text-muted-foreground', collapsed && 'justify-center px-0')} onClick={toggleSidebar} aria-expanded={!collapsed} aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>{collapsed ? <PanelLeftOpenIcon aria-hidden="true" /> : <><PanelLeftCloseIcon aria-hidden="true" />Thu gọn menu</>}</Button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4 lg:px-8">
          <MobileNav />
          <Logo to="/admin" className="lg:hidden" />
          <div className="ml-auto flex items-center gap-1"><NotificationBell role="ADMIN" /><AccountMenu /></div>
        </header>
        <main id="noi-dung" tabIndex={-1} className="admin-shell theme-control block min-w-0 flex-1 outline-none"><Suspense fallback={<PanelSkeleton label="Đang tải trang…" className="p-4 lg:p-8" />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}
