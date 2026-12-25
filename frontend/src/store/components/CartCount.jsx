import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/auth-context';
import { getCustomerCart } from '../../services/api';
import { getGuestCartSnapshot } from '../../services/guest-cart';

/** Số áo trong giỏ: "(0)" cạnh chữ trên máy tính, chấm số trên biểu tượng ở điện thoại; cập nhật khi giỏ đổi ở trang này hoặc ở tab khác. */
export default function CartCount() {
  const { account, checkingSession } = useAuth();
  const [count, setCount] = useState(0);
  const isCustomer = account?.role === 'CUSTOMER';
  const refresh = useCallback(async () => {
    try {
      const cart = isCustomer ? await getCustomerCart() : getGuestCartSnapshot();
      setCount((cart?.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0));
    } catch {
      setCount(0);
    }
  }, [isCustomer]);

  useEffect(() => {
    if (checkingSession) return undefined;
    const timer = window.setTimeout(refresh, 0);
    window.addEventListener('12sport:cart-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('12sport:cart-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [checkingSession, refresh]);

  return <><span className="sr-only">, {count} sản phẩm</span><span aria-hidden="true" className="tabular-nums max-lg:hidden">({count > 99 ? '99+' : count})</span>{count > 0 && <span aria-hidden="true" className="flex h-5 min-w-5 overflow-hidden items-center justify-center rounded-full bg-brand px-1 text-xs leading-none text-brand-foreground tabular-nums absolute top-1 right-0 lg:hidden">{count > 99 ? '99+' : count}</span>}</>;
}
