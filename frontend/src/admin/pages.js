import { BoxesIcon, ClipboardListIcon, FolderTreeIcon, LayoutDashboardIcon, PackageIcon, ScrollTextIcon, SettingsIcon, TicketPercentIcon, UsersIcon } from 'lucide-react';

export const ADMIN_PAGES = [
  { path: '/admin', label: 'Tổng quan', icon: LayoutDashboardIcon },
  { path: '/admin/products', label: 'Sản phẩm', icon: PackageIcon },
  { path: '/admin/catalog', label: 'Danh mục và đội', icon: FolderTreeIcon },
  { path: '/admin/inventory', label: 'Kho hàng', icon: BoxesIcon },
  { path: '/admin/orders', label: 'Đơn hàng', icon: ClipboardListIcon },
  { path: '/admin/customers', label: 'Khách hàng', icon: UsersIcon },
  { path: '/admin/coupons', label: 'Mã giảm giá', icon: TicketPercentIcon },
  { path: '/admin/audit-logs', label: 'Nhật ký', icon: ScrollTextIcon },
  { path: '/admin/settings', label: 'Cài đặt', icon: SettingsIcon },
];
