import { ChevronDownIcon, ShoppingBagIcon, UserIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import AnnouncementBar from '../../components/AnnouncementBar';
import Logo from '../../components/Logo';
import NotificationBell from '../../components/NotificationBell';
import { useAuth } from '../../context/auth-context';
import { useLoad } from '../../hooks/use-load';
import { useScrolledDown } from '../../hooks/use-scrolled-down';
import { getAnnouncement } from '../../services/api';
import CartCount from './CartCount';
import MobileMenu from './MobileMenu';
import SearchSheet from './SearchSheet';

const MAX_CATEGORIES = 7;
/** Mục chữ trên thanh: in hoa, chữ thường không đậm, gạch chân khi rê chuột hoặc đang xem. */
const barItem = 'lg:rounded-none lg:px-0 lg:text-xs lg:font-normal lg:uppercase lg:underline-offset-6 lg:decoration-1 lg:hover:bg-transparent lg:hover:underline lg:aria-expanded:bg-transparent lg:aria-expanded:underline lg:aria-[current=page]:underline';
const iconOnMobile = 'h-11 max-lg:size-11 max-lg:px-0';

function BarLink({ to, active, className, children }) {
  return <Button asChild variant="ghost" className={cn('h-11', barItem, className)}><Link to={to} aria-current={active ? 'page' : undefined}>{children}</Link></Button>;
}

function BrowseMenu({ label, param, items, className }) {
  if (!items.length) return null;
  return (
    <DropdownMenu hover>
      <DropdownMenuTrigger asChild><Button variant="ghost" className={cn('h-11 gap-1', barItem, className)}>{label}<ChevronDownIcon className="size-3.5" aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96">
        {items.map((item) => <DropdownMenuItem key={item.id} asChild><Link to={`/shop?${param}=${item.id}`}>{item.name}</Link></DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const triggerClass = cn(iconOnMobile, barItem);
  if (!account) return <Button asChild variant="ghost" className={triggerClass}><Link to="/login"><UserIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Đăng nhập</span></Link></Button>;
  if (account.role !== 'CUSTOMER') return <BarLink to="/admin" className="px-3">Quản trị</BarLink>;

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
    <DropdownMenu hover>
      <DropdownMenuTrigger asChild><Button variant="ghost" className={triggerClass} aria-current={pathname === '/account' ? 'page' : undefined}><UserIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Tài khoản</span></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Tài khoản của bạn</DropdownMenuLabel>
        <DropdownMenuItem asChild><Link to="/account">Thông tin tài khoản</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/account?tab=orders">Đơn hàng</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut}>Đăng xuất</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Đầu trang cửa hàng: dải thông báo khi admin bật, hàng logo ở giữa, hàng danh mục (từ 1024px). */
export default function StoreHeader({ catalog }) {
  const { account } = useAuth();
  const { pathname, search } = useLocation();
  const hideCategories = useScrolledDown();
  // Không tải được thì chỉ không hiện dải, trang vẫn dùng bình thường.
  const { data } = useLoad('announcement', (signal) => getAnnouncement({ signal }));
  const categoryId = pathname === '/shop' ? new URLSearchParams(search).get('categoryId') : null;
  // Trang tài khoản chỉ giữ logo, thẳng lề với nội dung bên dưới.
  if (pathname === '/account') return <header className="store-container"><div className="mx-auto flex h-16 max-w-5xl items-center lg:h-20"><Logo /></div></header>;
  const shown = catalog.categories.slice(0, MAX_CATEGORIES);

  return (
    <>
      {data?.announcement && <AnnouncementBar text={data.announcement.text} />}
      <header className="pointer-events-none sticky top-0 z-40">
        <div className="pointer-events-auto relative z-10 border-b bg-background"><div className="store-container flex h-14 items-center lg:grid lg:h-11 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center">
            <MobileMenu catalog={catalog} />
            <nav aria-label="Điều hướng chính" className="hidden items-center gap-5 lg:flex">
              <BarLink to="/home" active={pathname === '/home'}>Trang chủ</BarLink>
              <BarLink to="/shop" active={pathname === '/shop' && !categoryId}>Tất cả áo</BarLink>
              <BrowseMenu label="Đội bóng" param="teamId" items={catalog.teams} />
            </nav>
          </div>
          <Logo />
          <div className="ml-auto flex items-center max-lg:-mr-3 lg:gap-5">
            <SearchSheet teams={catalog.teams} triggerClassName={cn(iconOnMobile, barItem)} />
            {account?.role === 'CUSTOMER' && <NotificationBell role="CUSTOMER" triggerClassName={cn(iconOnMobile, barItem)} />}
            <AccountMenu />
            <Button asChild variant="ghost" className={cn('relative lg:gap-1', iconOnMobile, barItem)}><Link to="/cart" aria-current={pathname === '/cart' ? 'page' : undefined}><ShoppingBagIcon className="size-5 lg:hidden" aria-hidden="true" /><span className="max-lg:sr-only">Giỏ hàng</span><CartCount /></Link></Button>
          </div>
        </div></div>
        {/* Trượt lên sau hàng logo, giữ nguyên chỗ nên nội dung trang không bị giật. Tab tới thì hiện lại. */}
        <nav aria-label="Danh mục áo" className={cn('pointer-events-auto hidden h-8 border-b bg-background transition-transform duration-200 focus-within:translate-y-0 lg:block', hideCategories && '-translate-y-full')}>
          <div className="store-container flex h-full items-center justify-center gap-6">
            {shown.map((item) => <BarLink key={item.id} to={'/shop?categoryId=' + item.id} active={categoryId === item.id} className="h-8 min-w-0 shrink"><span className="truncate py-2">{item.name}</span></BarLink>)}
            <BrowseMenu label="Thêm" className="h-8" param="categoryId" items={catalog.categories.slice(MAX_CATEGORIES)} />
          </div>
        </nav>
      </header>
    </>
  );
}
