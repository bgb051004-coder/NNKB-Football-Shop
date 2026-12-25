import { XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';
import { Button } from './button';

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

const SIZES = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };

const overlayClass = 'fixed inset-0 z-50 bg-foreground/45 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';

/** Mở ra thì con trỏ vào ô nhập đầu tiên; không có ô nhập thì vào nút đầu tiên của hàng nút, rồi mới tới cả khung. */
function focusFirstControl(event) {
  event.preventDefault();
  const content = event.currentTarget;
  const control = content.querySelector('[data-dialog-body] :is(input, select, textarea):not([type=file], :disabled)') || content.querySelector('footer button:not(:disabled)') || content;
  control.focus();
}

/**
 * Hộp thoại: tiêu đề và hàng nút đứng yên, phần giữa tự cuộn.
 * hideTitle: tiêu đề chỉ dành cho trình đọc màn hình, nút đóng nằm đè lên góc nội dung.
 * locked: đang gửi dữ liệu nên không cho đóng.
 */
function DialogContent({ title, description, size = 'md', hideTitle = false, footer, locked = false, className, children, ...props }) {
  const keepOpen = (event) => { if (locked) event.preventDefault(); };
  // Esc khi danh sách của Combobox đang mở thì chỉ đóng danh sách.
  const handleEscape = (event) => { if (locked || event.target.matches?.('[role=combobox][aria-expanded=true]')) event.preventDefault(); };
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClass} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        {...(description ? {} : { 'aria-describedby': undefined })}
        onOpenAutoFocus={focusFirstControl}
        onEscapeKeyDown={handleEscape}
        onInteractOutside={keepOpen}
        className={cn('fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-md bg-background shadow-float outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0', SIZES[size], className)}
        {...props}
      >
        <header className={hideTitle ? 'absolute top-3 right-5 z-10 bg-background sm:top-5' : 'flex items-start justify-between gap-4 px-4 pt-4 pb-3 sm:px-6 sm:pt-6'}>
          <div className={hideTitle ? 'sr-only' : 'flex min-w-0 flex-col gap-1'}>
            <DialogPrimitive.Title className="text-xl wrap-anywhere">{title}</DialogPrimitive.Title>
            {description && <DialogPrimitive.Description className="text-sm text-muted-foreground">{description}</DialogPrimitive.Description>}
          </div>
          <DialogPrimitive.Close asChild disabled={locked}><Button variant="ghost" size="icon" className="-mt-1 -mr-2" aria-label="Đóng"><XIcon className="size-5" aria-hidden="true" /></Button></DialogPrimitive.Close>
        </header>
        {children && <div data-dialog-body className="min-h-0 flex-1 overflow-y-auto px-4 py-2 sm:px-6">{children}</div>}
        {footer && <footer className="flex flex-wrap justify-end gap-3 px-4 pt-4 pb-4 sm:px-6 sm:pb-6">{footer}</footer>}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogTrigger, DialogClose, DialogContent, focusFirstControl, overlayClass };
