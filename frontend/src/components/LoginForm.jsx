import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAuth } from '../context/auth-context';
import { useRedirectWhenSignedIn } from '../hooks/use-redirect-when-signed-in';

export default function LoginForm({ roles }) {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useRedirectWhenSignedIn();

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await signIn({ email: form.get('email').trim(), password: form.get('password') }, roles);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && <Alert>{error}</Alert>}
      <Field label="Email"><Input name="email" type="email" controlSize="lg" autoComplete="username" required /></Field>
      <Field label="Mật khẩu"><Input name="password" type="password" controlSize="lg" autoComplete="current-password" required /></Field>
      <Button type="submit" size="lg" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
    </form>
  );
}
