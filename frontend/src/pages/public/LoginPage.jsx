import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SessionLoading } from '../../components/Loading';
import { useAuth } from '../../context/auth-context';

function LoginForm({ onLogin, busy, error, adminOnly = true }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  function handleSubmit(event) { event.preventDefault(); onLogin({ email: email.trim(), password }); }
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link className="auth-brand" to="/home"><span>12SPORT <small>FOOTBALL APPAREL</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-kicker">THE BEAUTIFUL GAME, WORN WITH PRIDE</span><h2>Mặc màu áo.<br/>Sống trọn đam mê.</h2><p>Không chỉ là một chiếc áo. Đó là câu chuyện của đội bóng bạn yêu.</p></div>
        <div className="auth-visual-foot"><span>EST. 2026</span><span>MADE FOR FOOTBALL FANS</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <Link className="auth-back" to="/home">← Trở về cửa hàng</Link>
          <span className="auth-overline">{adminOnly ? 'KHU VỰC QUẢN TRỊ' : 'CHÀO MỪNG TRỞ LẠI'}</span>
          <h1>{adminOnly ? 'Đăng nhập Admin' : 'Đăng nhập'}</h1>
          <p className="auth-subtitle">{adminOnly ? 'Đăng nhập bằng tài khoản quản trị được cấp.' : 'Tiếp tục hành trình cùng đội bóng bạn yêu thích.'}</p>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="email">Địa chỉ email</label>
            <input className="form-control" id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="password">Mật khẩu</label>
            <input className="form-control" id="password" type="password" autoComplete="current-password" placeholder="Nhập mật khẩu" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <span>→</span></button>
          </form>
          {!adminOnly && <p className="auth-switch">Bạn chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>}
          <p className="auth-legal">Bằng việc tiếp tục, bạn đồng ý với các điều khoản sử dụng của 12SPORT.</p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage({ adminOnly = false }) {
  const { account, signIn, checkingSession } = useAuth(); const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!checkingSession && account) navigate(account.role === 'ADMIN' ? '/admin' : '/home', { replace: true }); }, [account, checkingSession, navigate]);
  async function handleLogin(credentials) { setBusy(true); setError(''); try { const current = await signIn(credentials, adminOnly ? ['ADMIN'] : undefined); navigate(adminOnly || current.role === 'ADMIN' ? '/admin' : '/home', { replace: true }); } catch (loginError) { setError(loginError.message); } finally { setBusy(false); } }
  if (checkingSession) return <SessionLoading />;
  return <LoginForm onLogin={handleLogin} busy={busy} error={error} adminOnly={adminOnly} />;
}
