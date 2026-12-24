import PageLoading from '../../components/PageLoading';
import { useAuth } from '../../context/auth-context';
import { PLAYER } from '../photos';

/** Khung của trang đăng nhập và đăng ký: form bên trái, ảnh bên phải trên màn hình rộng. */
export default function AuthLayout({ title, description, footer, children }) {
  const { checkingSession } = useAuth();
  if (checkingSession) return <PageLoading label="Đang kiểm tra phiên đăng nhập…" />;
  return (
    <main className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <title>{title + ' | 12SPORT'}</title>
      <div className="flex flex-col justify-center px-4 py-12 md:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
          <div className="flex flex-col gap-3"><h1 className="text-3xl">{title}</h1><p className="text-muted-foreground">{description}</p></div>
          {children}
          <p>{footer}</p>
        </div>
      </div>
      <img {...PLAYER} sizes="50vw" alt="" className="hidden size-full max-h-[calc(100dvh-4rem)] bg-muted object-cover lg:sticky lg:top-16 lg:block" />
    </main>
  );
}
