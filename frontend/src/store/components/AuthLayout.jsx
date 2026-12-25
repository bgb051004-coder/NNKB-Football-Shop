import Logo from '../../components/Logo';
import PageLoading from '../../components/PageLoading';
import { useAuth } from '../../context/auth-context';
import { PLAYER } from '../photos';

/** Khung của trang đăng nhập và đăng ký: logo và form bên trái, ảnh bên phải trên màn hình rộng. */
export default function AuthLayout({ title, description, footer, children }) {
  const { checkingSession } = useAuth();
  if (checkingSession) return <PageLoading label="Đang kiểm tra phiên đăng nhập…" />;
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>{title + ' | 12SPORT'}</title>
      <div className="flex flex-col justify-center px-4 py-12 md:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
          <Logo className="self-start text-2xl" />
          <div className="flex flex-col gap-3"><h1 className="text-3xl">{title}</h1><p className="text-muted-foreground">{description}</p></div>
          {children}
          <p>{footer}</p>
        </div>
      </div>
      <img {...PLAYER} sizes="50vw" alt="" className="hidden size-full max-h-dvh bg-muted object-cover lg:sticky lg:top-0 lg:block" />
    </main>
  );
}
