import { Suspense, useEffect, useState } from 'react';
import { ChevronDownIcon, LayoutDashboardIcon, LogOutIcon, MenuIcon, SearchIcon, ShoppingBagIcon, UserIcon } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import BrandMark from '../components/BrandMark';
import CartCount from '../components/CartCount';
import { LazyPageLoading } from '../components/Loading';
import NotificationMenu from '../components/NotificationMenu';
import StoreFooter from '../components/StoreFooter';
import { useAuth } from '../context/auth-context';
import { listPublicCatalog } from '../services/api';

const AUTH_PATHS = ['/login', '/register', '/admin/login'];
const categoryPath = (id) => '/shop?categoryId=' + encodeURIComponent(id);

function SearchForm({ id, className }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const current = pathname === '/shop' ? params.get('keyword') || '' : '';
  function handleSubmit(event) {
    event.preventDefault();
    const keyword = new FormData(event.currentTarget).get('keyword').trim();
    navigate(keyword ? '/shop?keyword=' + encodeURIComponent(keyword) : '/shop');
  }
  return (
    <form role="search" className={cn('relative', className)} onSubmit={handleSubmit}>
      <label htmlFor={id} className="sr-only">Tìm sản phẩm</label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input key={current} id={id} name="keyword" type="search" enterKeyHint="search" maxLength={100} defaultValue={current} placeholder="Tìm áo, đội bóng, mã sản phẩm" className="h-10 bg-muted pl-9" />
    </form>
  );
}

function AccountMenu() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  if (!account) return <Button asChild className="ml-1"><Link to="/login">Đăng nhập</Link></Button>;
  if (account.role !== 'CUSTOMER') return <Button asChild variant="outline" className="ml-1"><Link to="/admin"><LayoutDashboardIcon aria-hidden="true" />Quản trị</Link></Button>;

  async function handleSignOut() {
    try {
      await signOut();
      toast.success('Bạn đã đăng xuất.');
      navigate('/home', { replace: true });
    } catch (error) {
      toast.error(error.message || 'Không thể đăng xuất.');
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={'Tài khoản của ' + (account.fullName || account.email)}><UserIcon className="size-5" aria-hidden="true" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5"><span className="truncate">{account.fullName || 'Khách hàng'}</span><span className="truncate text-xs font-normal text-muted-foreground">{account.email}</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link className="text-inherit no-underline" to="/account"><UserIcon aria-hidden="true" />Tài khoản và đơn hàng</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut}><LogOutIcon aria-hidden="true" />Đăng xuất</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CategoryMenu({ categories }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost">Danh mục<ChevronDownIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 min-w-52">
        <DropdownMenuItem asChild><Link className="text-inherit no-underline" to="/shop">Tất cả sản phẩm</Link></DropdownMenuItem>
        {categories.length > 0 && <DropdownMenuSeparator />}
        {categories.map((item) => <DropdownMenuItem key={item.id} asChild><Link className="text-inherit no-underline" to={categoryPath(item.id)}>{item.name}</Link></DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenu({ categories }) {
  const [open, setOpen] = useState(false);
  const linkClass = 'flex min-h-11 items-center rounded-md px-3 text-base text-foreground no-underline hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold';
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className="-ml-2 lg:hidden" aria-label="Mở menu"><MenuIcon className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" className="gap-0 overflow-y-auto">
        <SheetHeader className="border-b"><SheetTitle>Menu</SheetTitle><SheetDescription className="sr-only">Trang và danh mục của cửa hàng</SheetDescription></SheetHeader>
        <nav aria-label="Menu di động" className="flex flex-col p-3">
          <NavLink className={linkClass} to="/home" onClick={close}>Trang chủ</NavLink>
          <Link className={linkClass} to="/shop" onClick={close}>Tất cả sản phẩm</Link>
          {categories.length > 0 && <p className="mt-4 mb-1 px-3 text-sm font-semibold text-muted-foreground">Danh mục</p>}
          {categories.map((item) => <Link key={item.id} className={linkClass} to={categoryPath(item.id)} onClick={close}>{item.name}</Link>)}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

export default function StoreLayout() {
  const { account } = useAuth();
  const { pathname } = useLocation();
  const [categories, setCategories] = useState([]);

  // Danh mục chỉ là lối tắt: tải lỗi thì menu vẫn còn "Tất cả sản phẩm".
  useEffect(() => {
    const controller = new AbortController();
    listPublicCatalog('categories', { signal: controller.signal }).then((result) => setCategories(result.categories || [])).catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div className="public-layout theme-store flex min-h-screen flex-col">
      <a href="#noi-dung" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Bỏ qua menu, tới nội dung</a>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-1 px-4 md:px-8">
          <MobileMenu categories={categories} />
          <BrandMark className="mr-2 lg:mr-4" />
          <nav aria-label="Điều hướng chính" className="hidden items-center lg:flex">
            <CategoryMenu categories={categories} />
            <Button asChild variant="ghost"><Link to="/shop">Cửa hàng</Link></Button>
            <Button asChild variant="ghost"><a href="/home#story">Câu chuyện</a></Button>
          </nav>
          <SearchForm id="header-search" className="mx-auto hidden w-full max-w-sm md:block" />
          <div className="ml-auto flex items-center md:ml-0">
            {account?.role === 'CUSTOMER' && <NotificationMenu />}
            <Button asChild variant="ghost" size="icon-lg" className="relative"><Link to="/cart"><ShoppingBagIcon className="size-5" aria-hidden="true" /><span className="sr-only">Giỏ hàng</span><CartCount /></Link></Button>
            <AccountMenu />
          </div>
        </div>
        <SearchForm id="header-search-mobile" className="px-4 pb-3 md:hidden [&>svg]:left-7 [&>svg]:top-5" />
      </header>
      <div id="noi-dung" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<LazyPageLoading />}><Outlet /></Suspense></div>
      {!AUTH_PATHS.includes(pathname) && <StoreFooter />}
    </div>
  );
}
