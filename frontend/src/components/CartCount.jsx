import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/auth-context';
import { getCustomerCart } from '../services/api';
import { getGuestCartSnapshot } from '../services/guest-cart';

export default function CartCount() {
  const { account, checkingSession } = useAuth();
  const [count, setCount] = useState(0);
  const refreshCount = useCallback(async () => {
    try {
      const snapshot = account?.role === 'CUSTOMER'
        ? await getCustomerCart()
        : getGuestCartSnapshot();
      setCount((snapshot?.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0));
    } catch {
      setCount(0);
    }
  }, [account]);

  useEffect(() => {
    if (checkingSession) return undefined;
    const timer = window.setTimeout(() => refreshCount(), 0);
    const handleCartUpdated = () => refreshCount();
    window.addEventListener('12sport:cart-updated', handleCartUpdated);
    window.addEventListener('storage', handleCartUpdated);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('12sport:cart-updated', handleCartUpdated);
      window.removeEventListener('storage', handleCartUpdated);
    };
  }, [checkingSession, refreshCount]);

  return <span className="header-count-badge" aria-label={count + ' sản phẩm trong giỏ hàng'}>{count > 99 ? '99+' : count}</span>;
}
