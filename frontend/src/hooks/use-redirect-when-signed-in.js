import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

/** Đăng nhập xong thì quay lại trang đang mở dở; không có thì về trang chính của vai trò đó. */
export function useRedirectWhenSignedIn() {
  const { account, checkingSession } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = state?.from ? state.from.pathname + (state.from.search || '') : '';
  useEffect(() => {
    if (checkingSession || !account) return;
    const home = account.role === 'ADMIN' ? '/admin' : '/home';
    const allowed = from && from.startsWith('/admin') === (account.role === 'ADMIN');
    navigate(allowed ? from : home, { replace: true });
  }, [account, checkingSession, from, navigate]);
}
