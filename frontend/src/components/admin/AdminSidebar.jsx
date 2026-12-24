import { BoxesIcon, ClipboardListIcon, FolderTreeIcon, LayoutDashboardIcon, PackageIcon, ScrollTextIcon, SettingsIcon, TicketPercentIcon, UsersIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ADMIN_PAGES } from './admin-pages';

const ICONS = {
  '/admin': LayoutDashboardIcon,
  '/admin/products': PackageIcon,
  '/admin/catalog': FolderTreeIcon,
  '/admin/inventory': BoxesIcon,
  '/admin/orders': ClipboardListIcon,
  '/admin/customers': UsersIcon,
  '/admin/coupons': TicketPercentIcon,
  '/admin/audit-logs': ScrollTextIcon,
  '/admin/settings': SettingsIcon,
};

/** Danh sách trang Admin. collapsed: chỉ còn biểu tượng, tên hiện trong tooltip. */
export default function AdminSidebar({ collapsed = false, onNavigate }) {
  return (
    <nav aria-label="Menu quản trị" className="flex flex-col gap-1 p-3">
      {ADMIN_PAGES.map(({ path, label }) => {
        const Icon = ICONS[path];
        const link = (
          <NavLink to={path} end={path === '/admin'} onClick={onNavigate} className={({ isActive }) => cn('flex h-10 items-center gap-3 rounded-md border border-transparent px-3 text-sm font-medium text-muted-foreground no-underline hover:bg-accent hover:text-foreground', isActive && 'border-border bg-background text-foreground [&>svg]:text-brand', collapsed && 'justify-center px-0')}>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
          </NavLink>
        );
        if (!collapsed) return <div key={path}>{link}</div>;
        return <Tooltip key={path}><TooltipTrigger asChild><div>{link}</div></TooltipTrigger><TooltipContent side="right">{label}</TooltipContent></Tooltip>;
      })}
    </nav>
  );
}
