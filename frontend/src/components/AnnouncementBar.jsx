/** Dải thông báo trên cùng của cửa hàng; chữ do admin nhập trong Cài đặt. */
export default function AnnouncementBar({ text }) {
  return <p className="bg-brand px-4 py-1.5 text-center text-sm font-semibold text-pretty break-words text-brand-foreground">{text}</p>;
}
