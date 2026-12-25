import { cloneElement, useId } from 'react';
import { cn } from '@/lib/utils';

/** inset: nhãn nhỏ nằm trong khung ô nhập, dùng cho cửa sổ nhỏ. */
const insetLabel = 'pointer-events-none absolute z-10 top-2 left-3 text-xs text-muted-foreground';
const insetControl = 'h-14 px-3 pt-6 pb-1.5';

/** Nhãn + ô nhập + gợi ý + lỗi. Tự nối nhãn và lỗi với ô nhập cho trình đọc màn hình. */
export function Field({ label, hint, error, optional = false, inset = false, className, children }) {
  const autoId = useId();
  const id = children.props.id || autoId;
  const hintId = hint ? id + '-hint' : undefined;
  const errorId = error ? id + '-error' : undefined;
  return (
    <div className={cn('relative flex min-w-0 flex-col gap-2', className)}>
      <label htmlFor={id} className={inset ? insetLabel : 'text-sm font-semibold'}>{label}{optional && <span className="font-normal text-muted-foreground"> (không bắt buộc)</span>}</label>
      {cloneElement(children, { id, ...(inset ? { className: cn(insetControl, children.props.className) } : {}), 'aria-invalid': error ? true : undefined, 'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined })}
      {error && <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>}
      {hint && <p id={hintId} className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
