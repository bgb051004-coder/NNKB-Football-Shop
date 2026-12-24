import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SessionLoading } from '../../components/Loading';
import { useAuth } from '../../context/auth-context';

function RegisterForm({ onRegister, onClearError, busy, error }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!busy) submitLockRef.current = false;
  }, [busy]);

  const errorMessage = error ? String(error) : '';
  const normalizedError = errorMessage.toLocaleLowerCase('vi');
  const errorField = /email|e-mail|địa chỉ/.test(normalizedError) ? 'email'
    : /mật khẩu|password/.test(normalizedError) ? 'password'
      : /điện thoại|phone/.test(normalizedError) ? 'phone'
        : /họ tên|họ và tên|name/.test(normalizedError) ? 'fullName' : '';
  const displayFieldErrors = errorField
    ? { ...fieldErrors, [errorField]: errorMessage }
    : fieldErrors;
  const displayFormError = errorMessage && !errorField ? errorMessage : '';

  function updateField(field, value, setter) {
    setter(value);
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    onClearError();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy || submitLockRef.current) return;
    const nextErrors = {};
    if (!fullName.trim() || fullName.trim().length > 100) nextErrors.fullName = 'Họ và tên phải có từ 1 đến 100 ký tự.';
    if (!email.trim()) nextErrors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Địa chỉ email không hợp lệ.';
    if (phone && !/^0\d{9}$/.test(phone.trim())) nextErrors.phone = 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng 0.';
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) nextErrors.password = 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ cái và chữ số.';
    if (password !== confirmPassword) nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      const firstInvalid = Object.keys(nextErrors).find((field) => nextErrors[field]);
      const inputId = firstInvalid === 'fullName' ? 'register-full-name' : firstInvalid === 'confirmPassword' ? 'register-confirm-password' : 'register-' + firstInvalid;
      document.getElementById(inputId)?.focus();
      return;
    }
    submitLockRef.current = true;
    Promise.resolve(onRegister({ fullName: fullName.trim(), email: email.trim(), password, ...(phone.trim() ? { phone: phone.trim() } : {}) }))
      .catch(() => { submitLockRef.current = false; });
  }

  return (
    <main className="auth-page auth-page-register">
      <section className="auth-visual">
        <Link className="auth-brand" to="/home"><span>12SPORT <small>FOOTBALL APPAREL</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-kicker">THE BEAUTIFUL GAME, WORN WITH PRIDE</span><h2>Mặc màu áo.<br/>Sống trọn đam mê.</h2><p>Tạo tài khoản để lưu giỏ hàng, theo dõi đơn hàng và tiếp tục hành trình cùng đội bóng bạn yêu thích.</p></div>
        <div className="auth-visual-foot"><span>EST. 2026</span><span>MADE FOR FOOTBALL FANS</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <Link className="auth-back" to="/home">← Trở về cửa hàng</Link>
          <span className="auth-overline">THÀNH VIÊN 12SPORT</span>
          <h1>Tạo tài khoản</h1>
          <p className="auth-subtitle">Đăng ký tài khoản khách hàng hoàn toàn miễn phí.</p>
          {displayFormError && <div className="auth-form-error" role="alert" aria-live="assertive">{displayFormError}</div>}
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <label htmlFor="register-full-name">Họ và tên</label>
            <input className={'form-control' + (displayFieldErrors.fullName ? ' is-invalid' : '')} id="register-full-name" type="text" autoComplete="name" maxLength="100" placeholder="Nguyễn Văn A" value={fullName} onChange={(event) => updateField('fullName', event.target.value, setFullName)} aria-invalid={Boolean(displayFieldErrors.fullName)} aria-describedby={displayFieldErrors.fullName ? 'register-fullName-error' : undefined} required />
            {displayFieldErrors.fullName && <p className="register-field-error" id="register-fullName-error" role="alert">{displayFieldErrors.fullName}</p>}
            <label htmlFor="register-email">Địa chỉ email</label>
            <input className={'form-control' + (displayFieldErrors.email ? ' is-invalid' : '')} id="register-email" type="email" autoComplete="email" maxLength="254" placeholder="you@example.com" value={email} onChange={(event) => updateField('email', event.target.value, setEmail)} aria-invalid={Boolean(displayFieldErrors.email)} aria-describedby={displayFieldErrors.email ? 'register-email-error' : undefined} required />
            {displayFieldErrors.email && <p className="register-field-error" id="register-email-error" role="alert">{displayFieldErrors.email}</p>}
            <label htmlFor="register-phone">Số điện thoại <span>(không bắt buộc)</span></label>
            <input className={'form-control' + (displayFieldErrors.phone ? ' is-invalid' : '')} id="register-phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength="10" placeholder="0912345678" value={phone} onChange={(event) => updateField('phone', event.target.value.replace(/\D/g, '').slice(0, 10), setPhone)} aria-invalid={Boolean(displayFieldErrors.phone)} aria-describedby={displayFieldErrors.phone ? 'register-phone-error' : undefined} />
            {displayFieldErrors.phone && <p className="register-field-error" id="register-phone-error" role="alert">{displayFieldErrors.phone}</p>}
            <label htmlFor="register-password">Mật khẩu</label>
            <input className={'form-control' + (displayFieldErrors.password ? ' is-invalid' : '')} id="register-password" type="password" autoComplete="new-password" placeholder="Tối thiểu 8 ký tự, gồm chữ và số" value={password} onChange={(event) => updateField('password', event.target.value, setPassword)} aria-invalid={Boolean(displayFieldErrors.password)} aria-describedby={displayFieldErrors.password ? 'register-password-error' : undefined} required />
            {displayFieldErrors.password && <p className="register-field-error" id="register-password-error" role="alert">{displayFieldErrors.password}</p>}
            <label htmlFor="register-confirm-password">Xác nhận mật khẩu</label>
            <input className={'form-control' + (displayFieldErrors.confirmPassword ? ' is-invalid' : '')} id="register-confirm-password" type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu" value={confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value, setConfirmPassword)} aria-invalid={Boolean(displayFieldErrors.confirmPassword)} aria-describedby={displayFieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined} required />
            {displayFieldErrors.confirmPassword && <p className="register-field-error" id="register-confirm-password-error" role="alert">{displayFieldErrors.confirmPassword}</p>}
            <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>{busy ? 'ĐANG TẠO TÀI KHOẢN…' : 'ĐĂNG KÝ TÀI KHOẢN'} <span>→</span></button>
          </form>
          <p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
          <p className="auth-legal">Thông tin được sử dụng để quản lý tài khoản và hỗ trợ đơn hàng của bạn.</p>
        </div>
      </section>
    </main>
  );
}

export default function RegisterPage() {
  const { account, signUp, checkingSession } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!checkingSession && account) navigate(account.role === 'ADMIN' ? '/admin' : '/home', { replace: true });
  }, [account, checkingSession, navigate]);
  async function handleRegister(details) {
    setBusy(true);
    setError('');
    try {
      const current = await signUp(details);
      navigate(current.role === 'ADMIN' ? '/admin' : '/home', { replace: true });
    } catch (registerError) {
      setError(registerError.message || 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }
  if (checkingSession) return <SessionLoading />;
  return <RegisterForm onRegister={handleRegister} onClearError={() => setError('')} busy={busy} error={error} />;
}
