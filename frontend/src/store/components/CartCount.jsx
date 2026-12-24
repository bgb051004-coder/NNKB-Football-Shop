import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/auth-context';
import { getCustomerCart } from '../../services/api';
import { getGuestCartSnapshot } from '../../services/guest-cart';

/** Số áo trong giỏ, cập nhật khi giỏ đổi ở trang này hoặc ở tab khác. */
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

  return <><span className="sr-only">, {count} sản phẩm</span>{count > 0 && <span aria-hidden="true" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs leading-none text-brand-foreground tabular-nums max-lg:absolute max-lg:top-1 max-lg:right-0">{count > 99 ? '99+' : count}</span>}</>;
}
