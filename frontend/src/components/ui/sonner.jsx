import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

/** Thông báo ngắn ở góc dưới bên trái sau khi một thao tác xong; trên điện thoại nằm phía trên hàng nút của hộp thoại. Gọi bằng toast() của sonner. */
export function Toaster(props) {
  return (
    <Sonner
      theme="light"
      position="bottom-left"
      mobileOffset={{ bottom: 88 }}
      icons={{ success: <CircleCheckIcon className="size-4" />, error: <CircleAlertIcon className="size-4" /> }}
      style={{ '--normal-bg': 'var(--primary)', '--normal-text': 'var(--primary-foreground)', '--normal-border': 'var(--primary)', '--border-radius': '2px', fontFamily: 'inherit' }}
      toastOptions={{ classNames: { actionButton: 'bg-background! text-foreground!' } }}
      {...props}
    />
  );
}
