import { createContext, use, useEffect, useRef, useState } from 'react';
import { CheckIcon } from 'lucide-react';
import { DropdownMenu as MenuPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

const HoverContext = createContext(null);
const OPEN_DELAY = 80;
const CLOSE_DELAY = 180;

/** Menu tự mở khi trỏ chuột vào. Bấm, bàn phím và màn hình cảm ứng vẫn dùng như menu thường. */
function HoverMenu({ onOpenChange, ...props }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const byMouse = useRef(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function change(next) {
    window.clearTimeout(timer.current);
    if (next === open) return;
    setOpen(next);
    onOpenChange?.(next);
  }
  function schedule(next, delay) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { byMouse.current = true; change(next); }, delay);
  }
  function handleEnter(event) { if (event.pointerType === 'mouse') schedule(true, OPEN_DELAY); }
  function handleLeave(event) { if (event.pointerType === 'mouse') schedule(false, CLOSE_DELAY); }
  function handleKeyDown() { byMouse.current = false; }
  // Chuột đã mở menu rồi thì bấm thêm không đóng lại.
  function handlePress(event) {
    if (event.pointerType !== 'mouse') return;
    event.preventDefault();
    byMouse.current = true;
    change(true);
  }
  // Mở bằng chuột thì không kéo focus về nút khi đóng.
  function handleCloseFocus(event) { if (byMouse.current) event.preventDefault(); }
  // Bấm vào chính nút đang mở không tính là bấm ra ngoài.
  function handleOutside(event) { if (event.target.closest?.('[aria-haspopup="menu"][data-state="open"]')) event.preventDefault(); }
  const hover = { onPointerEnter: handleEnter, onPointerLeave: handleLeave, onKeyDown: handleKeyDown };
  const value = { trigger: { ...hover, onPointerDown: handlePress }, content: { ...hover, onCloseAutoFocus: handleCloseFocus, onInteractOutside: handleOutside } };
  return <HoverContext value={value}><MenuPrimitive.Root modal={false} open={open} onOpenChange={change} {...props} /></HoverContext>;
}

/** hover: trỏ chuột vào là mở, dùng cho thanh trên cùng của cửa hàng. */
function DropdownMenu({ hover = false, ...props }) {
  return hover ? <HoverMenu {...props} /> : <MenuPrimitive.Root {...props} />;
}

function DropdownMenuTrigger(props) {
  return <MenuPrimitive.Trigger {...use(HoverContext)?.trigger} {...props} />;
}

const itemClass = "relative flex min-h-9 cursor-default items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground no-underline outline-none select-none focus:bg-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/** Menu của thanh trên cùng: liền với thanh, không bo góc, chữ thẳng hàng với nút mở. Cắt bóng ở mép trên để không thấy đường nối. */
const flatContent = 'min-w-56 rounded-none border-0 px-4 pt-2 pb-5 [clip-path:inset(0_-48px_-64px)] data-[state=open]:slide-in-from-top-1';
const flatItem = 'min-h-8 rounded-none px-0 py-1.5 text-xs uppercase decoration-1 underline-offset-6 focus:bg-transparent focus:underline';

function DropdownMenuContent({ className, sideOffset, alignOffset, ...props }) {
  const hover = use(HoverContext)?.content;
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content data-slot="dropdown-menu-content" sideOffset={sideOffset ?? (hover ? 0 : 6)} alignOffset={alignOffset ?? (hover ? -16 : 0)} collisionPadding={hover ? 0 : 8} className={cn('z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-44 overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-float data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0', hover && flatContent, className)} {...hover} {...props} />
    </MenuPrimitive.Portal>
  );
}

function DropdownMenuItem({ className, destructive = false, ...props }) {
  return <MenuPrimitive.Item data-slot="dropdown-menu-item" className={cn(itemClass, use(HoverContext) && flatItem, destructive && 'text-destructive focus:bg-destructive-subtle', className)} {...props} />;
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
  return <MenuPrimitive.Label className={cn('px-3 py-2 text-sm font-semibold', use(HoverContext) && 'px-0 text-xs uppercase', className)} {...props} />;
}

function DropdownMenuSeparator({ className, ...props }) {
  return <MenuPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />;
}

export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator };
