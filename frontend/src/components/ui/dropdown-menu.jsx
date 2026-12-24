import { CheckIcon } from 'lucide-react';
import { DropdownMenu as MenuPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

const DropdownMenu = MenuPrimitive.Root;
const DropdownMenuTrigger = MenuPrimitive.Trigger;

const itemClass = "relative flex min-h-9 cursor-default items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground no-underline outline-none select-none focus:bg-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

function DropdownMenuContent({ className, sideOffset = 6, ...props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content data-slot="dropdown-menu-content" sideOffset={sideOffset} collisionPadding={8} className={cn('z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-44 overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-float data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0', className)} {...props} />
    </MenuPrimitive.Portal>
  );
}

function DropdownMenuItem({ className, destructive = false, ...props }) {
  return <MenuPrimitive.Item data-slot="dropdown-menu-item" className={cn(itemClass, destructive && 'text-destructive focus:bg-destructive-subtle', className)} {...props} />;
}

/** Mục bật/tắt; bấm xong menu vẫn mở để chọn tiếp. */
function DropdownMenuCheckboxItem({ className, children, ...props }) {
  return (
    <MenuPrimitive.CheckboxItem data-slot="dropdown-menu-checkbox-item" onSelect={(event) => event.preventDefault()} className={cn(itemClass, 'pl-9', className)} {...props}>
      <MenuPrimitive.ItemIndicator className="absolute left-3"><CheckIcon aria-hidden="true" /></MenuPrimitive.ItemIndicator>{children}
    </MenuPrimitive.CheckboxItem>
  );
}

function DropdownMenuLabel({ className, ...props }) {
  return <MenuPrimitive.Label className={cn('px-3 py-2 text-sm font-semibold', className)} {...props} />;
}

function DropdownMenuSeparator({ className, ...props }) {
  return <MenuPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />;
}

export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator };
