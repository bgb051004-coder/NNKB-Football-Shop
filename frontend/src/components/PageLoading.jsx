import { PanelSkeleton } from '@/components/ui/skeleton';

/** Trang đang tải mã hoặc đang kiểm tra phiên đăng nhập. */
export default function PageLoading({ label = 'Đang tải trang…' }) {
  return <main className="store-container min-h-[70vh] py-10"><PanelSkeleton label={label} /></main>;
}
