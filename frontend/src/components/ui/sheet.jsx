import { XIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { focusFirstControl, overlayClass } from './dialog';

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

const SIDES = {
  left: 'inset-y-0 left-0 h-dvh w-[min(20rem,calc(100%-3rem))] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left',
  right: 'inset-y-0 right-0 h-dvh w-full sm:max-w-xl data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right',
  top: 'inset-x-0 top-0 max-h-dvh data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
};

/** Ngăn trượt từ mép màn hình: menu di động, tìm kiếm, chi tiết một bản ghi. */
function SheetContent({ side = 'right', title, description, hideTitle = false, footer, locked = false, className, children, ...props }) {
  const keepOpen = (event) => { if (locked) event.preventDefault(); };
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className={overlayClass} />
      <SheetPrimitive.Content data-slot="sheet-content" {...(description ? {} : { 'aria-describedby': undefined })} onOpenAutoFocus={focusFirstControl} onEscapeKeyDown={keepOpen} onInteractOutside={keepOpen} className={cn('fixed z-50 flex flex-col bg-background shadow-float duration-200 outline-none data-[state=closed]:animate-out data-[state=open]:animate-in', SIDES[side], className)} {...props}>
        <header className={cn('flex items-start justify-between gap-4 px-4 pt-4 pb-3 sm:px-6', hideTitle && 'pb-0')}>
          <div className={cn('flex min-w-0 flex-col gap-1 pt-1', hideTitle && 'sr-only')}>
            <SheetPrimitive.Title className="text-xl wrap-anywhere">{title}</SheetPrimitive.Title>
            {description && <SheetPrimitive.Description className="text-sm text-muted-foreground">{description}</SheetPrimitive.Description>}
          </div>
          <SheetPrimitive.Close asChild disabled={locked}><Button variant="ghost" size="icon" className="-mr-2 ml-auto" aria-label="Đóng"><XIcon className="size-5" aria-hidden="true" /></Button></SheetPrimitive.Close>
        </header>
        <div data-dialog-body className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-3 border-t px-4 py-4 sm:px-6">{footer}</footer>}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent };
