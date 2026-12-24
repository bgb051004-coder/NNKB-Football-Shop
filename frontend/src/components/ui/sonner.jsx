import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

/** Thông báo ngắn ở góc màn hình sau khi một thao tác xong. Gọi bằng toast() của sonner. */
export function Toaster(props) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      icons={{ success: <CircleCheckIcon className="size-4" />, error: <CircleAlertIcon className="size-4" /> }}
      style={{ '--normal-bg': 'var(--primary)', '--normal-text': 'var(--primary-foreground)', '--normal-border': 'var(--primary)', '--border-radius': '2px', fontFamily: 'inherit' }}
      toastOptions={{ classNames: { actionButton: 'bg-background! text-foreground!' } }}
      {...props}
    />
  );
}
