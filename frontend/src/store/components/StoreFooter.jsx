import { Link } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';

const MAX_LINKS = 6;

function accountLinks(account) {
  const cart = { to: '/cart', label: 'Giỏ hàng' };
  if (!account) return [{ to: '/login', label: 'Đăng nhập' }, { to: '/register', label: 'Tạo tài khoản' }, cart];
  if (account.role !== 'CUSTOMER') return [{ to: '/admin', label: 'Quản trị' }];
  return [{ to: '/account', label: 'Thông tin tài khoản' }, { to: '/account?tab=orders', label: 'Đơn hàng' }, cart];
}

function Column({ title, links }) {
  if (!links.length) return null;
  return (
    <nav aria-label={title} className="flex min-w-0 flex-col text-xs uppercase">
      <h2 className="mb-1.5 text-xs">{title}</h2>
      <ul>{links.map((link) => <li key={link.to}><Link to={link.to} className="inline-block py-1.5 underline-offset-4 wrap-anywhere hover:underline">{link.label}</Link></li>)}</ul>
    </nav>
  );
}

/** Chân trang: các cột đường dẫn chữ 12px in hoa, một câu giới thiệu và dòng bản quyền. */
export default function StoreFooter({ catalog }) {
  const { account } = useAuth();
  const browse = (param, items) => items.slice(0, MAX_LINKS).map((item) => ({ to: `/shop?${param}=${item.id}`, label: item.name }));
  return (
    <footer className="mt-24 border-t">
      <div className="store-container grid grid-cols-2 gap-x-6 gap-y-8 pt-8 lg:grid-cols-4">
        <Column title="Tài khoản" links={accountLinks(account)} />
        <Column title="Sản phẩm" links={[{ to: '/shop', label: 'Tất cả áo' }, ...browse('categoryId', catalog.categories)]} />
        <Column title="Đội bóng" links={browse('teamId', catalog.teams)} />
        <p className="max-w-xs text-sm max-lg:col-span-2">Áo bóng đá cho những người đứng ngoài đường biên mà vẫn ở trong trận.</p>
      </div>
      <p className="store-container pt-12 pb-6 text-xs text-muted-foreground">© 2026 12SPORT</p>
    </footer>
  );
}
