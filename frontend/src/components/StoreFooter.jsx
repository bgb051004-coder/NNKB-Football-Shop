import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';

const linkClass = 'text-sm text-muted-foreground no-underline hover:text-foreground hover:underline';

export default function StoreFooter() {
  return (
    <footer className="border-t bg-muted">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex flex-col gap-2"><BrandMark /><p className="m-0 text-sm text-muted-foreground">Áo bóng đá cho người yêu bóng đá.</p></div>
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link className={linkClass} to="/shop">Cửa hàng</Link>
          <Link className={linkClass} to="/cart">Giỏ hàng</Link>
          <Link className={linkClass} to="/account">Tài khoản</Link>
        </nav>
        <p className="m-0 text-xs text-muted-foreground">© 2026 12SPORT</p>
      </div>
    </footer>
  );
}
