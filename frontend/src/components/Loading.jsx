import { Skeleton } from '@/components/ui/skeleton';
import { LoadingRegion } from './Skeletons';

function PageLoading({ label }) {
  return (
    <main>
      <LoadingRegion label={label} className="mx-auto flex min-h-[70vh] w-full max-w-[1200px] flex-col gap-6 px-4 py-10 md:px-8">
        <Skeleton className="h-9 w-3/5 max-w-sm" /><Skeleton className="h-4 w-4/5 max-w-lg" /><Skeleton className="h-72 w-full rounded-xl" />
      </LoadingRegion>
    </main>
  );
}

export function SessionLoading() { return <PageLoading label="Đang kiểm tra phiên đăng nhập…" />; }

export function LazyPageLoading() { return <PageLoading label="Đang tải trang…" />; }
