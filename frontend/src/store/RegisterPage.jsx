import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';
import { useRedirectWhenSignedIn } from '../hooks/use-redirect-when-signed-in';
import { nameError, phoneError } from '../utils/validation';
import AuthLayout from './components/AuthLayout';

const EMPTY = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' };

function validate(values) {
  const email = values.email.trim();
  return {
    fullName: nameError(values.fullName),
    email: !email ? 'Hãy nhập email.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Email chưa đúng dạng, ví dụ ten@gmail.com.',
    phone: phoneError(values.phone),
    password: values.password.length >= 8 && /[A-Za-z]/.test(values.password) && /[0-9]/.test(values.password) ? '' : 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.',
    confirmPassword: values.password === values.confirmPassword ? '' : 'Hai lần nhập mật khẩu chưa giống nhau.',
  };
}

export default function RegisterPage() {
  const { signUp } = useAuth();
  const { state } = useLocation();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  useRedirectWhenSignedIn();

  const bind = (name) => ({
    name,
    controlSize: 'lg',
    value: values[name],
    onChange: (event) => {
      const value = name === 'phone' ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: '' }));
    },
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError('');
    const firstInvalid = Object.keys(nextErrors).find((name) => nextErrors[name]);
    if (firstInvalid) { form.elements[firstInvalid].focus(); return; }
    setBusy(true);
    try {
      const phone = values.phone.trim();
      await signUp({ fullName: values.fullName.trim(), email: values.email.trim(), password: values.password, ...(phone ? { phone } : {}) });
    } catch (error) {
      if (error.code === 'EMAIL_ALREADY_EXISTS') { setErrors({ email: error.message }); form.elements.email.focus(); } else setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Tạo tài khoản" description="Lưu địa chỉ nhận hàng, theo dõi đơn và giữ giỏ hàng trên mọi máy." footer={<>Đã có tài khoản? <TextLink to="/login" state={state}>Đăng nhập</TextLink></>}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {formError && <Alert>{formError}</Alert>}
        <Field label="Họ và tên" error={errors.fullName}><Input {...bind('fullName')} autoComplete="name" maxLength={100} required /></Field>
        <Field label="Email" error={errors.email}><Input {...bind('email')} type="email" autoComplete="email" maxLength={254} required /></Field>
        <Field label="Số điện thoại" optional error={errors.phone}><Input {...bind('phone')} type="tel" inputMode="numeric" autoComplete="tel" /></Field>
        <Field label="Mật khẩu" hint="Ít nhất 8 ký tự, có cả chữ và số." error={errors.password}><Input {...bind('password')} type="password" autoComplete="new-password" required /></Field>
        <Field label="Nhập lại mật khẩu" error={errors.confirmPassword}><Input {...bind('confirmPassword')} type="password" autoComplete="new-password" required /></Field>
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</Button>
      </form>
    </AuthLayout>
  );
}
