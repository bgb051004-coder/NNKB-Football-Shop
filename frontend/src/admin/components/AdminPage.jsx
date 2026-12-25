/** Khung của mọi trang admin: tiêu đề và nút chính ở trên, nội dung ở dưới. */
export default function AdminPage({ title, actions, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-6 px-4 py-6 lg:px-8 lg:py-8">
      <title>{title + ' | Quản trị 12SPORT'}</title>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1 className="text-2xl">{title}</h1>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>
      {children}
    </div>
  );
}
