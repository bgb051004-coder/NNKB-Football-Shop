import { useCallback, useEffect, useMemo, useState } from 'react';
import { getCurrentAccount, login, logout, registerCustomer, syncCustomerCart } from '../services/api';
import { clearGuestCart, readGuestCart } from '../services/guest-cart';
import { emitCartUpdated } from '../utils/cart-events';
import { AuthContext } from './auth-context';

export default function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [cartSyncWarning, setCartSyncWarning] = useState('');

  const syncPendingGuestCart = useCallback(async () => {
    try {
      const guestCart = readGuestCart();
      if (!guestCart.items.length) return '';
      if (!guestCart.syncKey) return 'Giỏ hàng tạm chưa có mã đồng bộ. Hãy mở giỏ hàng và thử đăng nhập lại.';
      const syncResult = await syncCustomerCart(
        guestCart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        guestCart.syncKey
      );
      clearGuestCart();
      emitCartUpdated();
      return syncResult?.warnings?.length
        ? 'Đã đồng bộ giỏ hàng; một số kích cỡ không còn hợp lệ nên đã được bỏ qua. Vui lòng kiểm tra lại giỏ hàng.'
        : '';
    } catch (syncError) {
      return 'Đăng nhập thành công nhưng giỏ hàng tạm chưa đồng bộ. Dữ liệu vẫn được giữ trên trình duyệt; hãy thử lại sau. ' + (syncError.message || '');
    }
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentAccount().then(async (current) => {
      if (!active) return;
      setAccount(current);
      if (current.role === 'CUSTOMER') {
        const warning = await syncPendingGuestCart();
        if (active) setCartSyncWarning(warning);
      }
    }).catch(() => {
      if (active) setAccount(null);
    }).finally(() => {
      if (active) setCheckingSession(false);
    });
    return () => { active = false; };
  }, [syncPendingGuestCart]);

  const signIn = useCallback(async (credentials, allowedRoles) => {
    const current = await login(credentials);
    if (allowedRoles && !allowedRoles.includes(current.role)) {
      try { await logout(); } catch { /* Do not keep a session outside its permitted area. */ }
      throw new Error('Tài khoản này không có quyền truy cập khu vực quản trị.');
    }
    if (current.role === 'CUSTOMER') setCartSyncWarning(await syncPendingGuestCart());
    setAccount(current);
    return current;
  }, [syncPendingGuestCart]);

  const signOut = useCallback(async () => {
    try { await logout(); } finally { setAccount(null); }
  }, []);
  const signUp = useCallback(async (details) => {
    const current = await registerCustomer(details);
    if (current.role !== 'CUSTOMER') throw new Error('Không thể tạo tài khoản khách hàng.');
    setCartSyncWarning(await syncPendingGuestCart());
    setAccount(current);
    return current;
  }, [syncPendingGuestCart]);
  const value = useMemo(() => ({ account, checkingSession, signIn, signUp, signOut, cartSyncWarning }), [account, checkingSession, signIn, signUp, signOut, cartSyncWarning]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
