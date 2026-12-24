import LoginForm from '../components/LoginForm';
import Logo from '../components/Logo';
import PageLoading from '../components/PageLoading';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';

export default function LoginPage() {
  const { checkingSession } = useAuth();
  if (checkingSession) return <PageLoading label="Đang kiểm tra phiên đăng nhập…" />;
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <title>Đăng nhập quản trị | 12SPORT</title>
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Logo to="/home" suffix="Quản trị" />
        <h1 className="text-2xl">Đăng nhập quản trị</h1>
        <LoginForm roles={['ADMIN']} />
        <p className="text-sm text-muted-foreground">Trang này dành cho nhân viên cửa hàng. <TextLink to="/login">Đăng nhập khách hàng</TextLink></p>
      </div>
    </main>
  );
}
