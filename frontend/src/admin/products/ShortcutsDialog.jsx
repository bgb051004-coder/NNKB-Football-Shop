import { Dialog, DialogContent } from '@/components/ui/dialog';

const SHORTCUTS = [
  ['Thêm sản phẩm', 'Alt + N'],
  ['Xem sản phẩm đang chọn', 'Alt + V'],
  ['Sửa sản phẩm đang chọn', 'Alt + E'],
  ['Xóa các sản phẩm đang chọn', 'Alt + D'],
  ['Sao chép các sản phẩm đang chọn', 'Alt + C'],
  ['Lưu form đang mở', 'Alt + S'],
  ['Tìm kiếm', 'Alt + Q', '/', 'Ctrl + K'],
  ['Nhập dữ liệu', 'Alt + I'],
  ['Xuất dữ liệu', 'Alt + X'],
  ['Mở hoặc đóng bảng này', '?', 'Alt + H'],
  ['Đóng cửa sổ đang mở', 'Esc'],
];

export default function ShortcutsDialog({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent title="Phím tắt" description="Dùng khi con trỏ không nằm trong ô nhập.">
        <dl className="mb-4 border-t">{SHORTCUTS.map(([label, ...keys]) => <div key={label} className="flex items-center justify-between gap-4 border-b py-2 text-sm"><dt>{label}</dt><dd className="flex gap-2">{keys.map((key) => <kbd key={key} className="rounded-md border border-input bg-muted px-2 py-0.5 font-sans text-xs">{key}</kbd>)}</dd></div>)}</dl>
      </DialogContent>
    </Dialog>
  );
}
