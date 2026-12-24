import { cloneElement, useId } from 'react';
import { cn } from '@/lib/utils';

/** Nhãn + ô nhập + gợi ý + lỗi. Tự nối nhãn và lỗi với ô nhập cho trình đọc màn hình. */
export function Field({ label, hint, error, optional = false, className, children }) {
  const autoId = useId();
  const id = children.props.id || autoId;
  const hintId = hint ? id + '-hint' : undefined;
  const errorId = error ? id + '-error' : undefined;
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">{label}{optional && <span className="font-normal text-muted-foreground"> (không bắt buộc)</span>}</label>
      {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined })}
      {error && <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>}
      {hint && <p id={hintId} className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
