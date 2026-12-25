import { RotateCwIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/** Hàng lọc phía trên bảng. Con của nó tự xuống dòng khi hết chỗ. */
export function Toolbar({ className, ...props }) {
  return <div role="group" aria-label="Bộ lọc" className={cn('flex flex-wrap items-center gap-2', className)} {...props} />;
}

export function SearchBox({ className, ...props }) {
  return <span className={cn('relative min-w-48 flex-[1_1_12rem]', className)}><SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" className="pl-9" {...props} /></span>;
}

/** options: [giá trị, nhãn][]. all: nhãn của lựa chọn không lọc. */
export function FilterSelect({ label, all, options, value, onChange, className }) {
  return <NativeSelect wrapperClassName={cn('w-auto max-sm:flex-[1_1_9rem] sm:w-38', className)} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{all && <option value="">{all}</option>}{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</NativeSelect>;
}

/** Lọc theo khoảng ngày. onChange(key, value) với key là 'from' hoặc 'to'. */
export function DateRange({ from, to, onChange }) {
  const input = (key, label, value, limits) => <label className="flex min-w-0 items-center gap-2"><span className="text-muted-foreground">{label}</span><Input type="date" className="min-w-0 sm:w-36" value={value} onChange={(event) => onChange(key, event.target.value)} {...limits} /></label>;
  return <div role="group" aria-label="Khoảng ngày" className="grid grid-cols-2 gap-2 max-sm:w-full">{input('from', 'Từ', from, { max: to || undefined })}{input('to', 'Đến', to, { min: from || undefined })}</div>;
}

export function RefreshButton({ loading, onClick }) {
  return <Tooltip label="Tải lại"><Button variant="outline" size="icon" aria-label="Tải lại" aria-busy={loading} disabled={loading} onClick={onClick}><RotateCwIcon aria-hidden="true" className={cn(loading && 'animate-spin')} /></Button></Tooltip>;
}
