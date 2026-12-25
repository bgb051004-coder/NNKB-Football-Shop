import { useState } from 'react';
import { ChevronDownIcon, SlidersHorizontalIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

function Group({ label, children }) {
  return (
    <details open className="group/filter border-t py-3 first:border-t-0">
      <summary className="flex min-h-10 list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden"><ChevronDownIcon className="size-4 -rotate-90 transition-transform group-open/filter:rotate-0" aria-hidden="true" />{label}</summary>
      {children}
    </details>
  );
}

const digits = (value) => value.replace(/\D/g, '').slice(0, 9);

/** Hai ô giá; áp dụng khi bấm Enter hoặc rời khỏi ô. */
function PriceFields({ min, max, onApply }) {
  const [draft, setDraft] = useState({ min, max });
  function apply() {
    const pair = [draft.min, draft.max];
    if (draft.min && draft.max && Number(draft.min) > Number(draft.max)) pair.reverse();
    if (pair[0] !== min || pair[1] !== max) onApply({ minPrice: pair[0], maxPrice: pair[1] });
  }
  const field = (key, label, placeholder) => <Input inputMode="numeric" aria-label={label} placeholder={placeholder} value={draft[key] && Number(draft[key]).toLocaleString('vi-VN')} onChange={(event) => { const value = digits(event.target.value); setDraft((current) => ({ ...current, [key]: value })); }} onBlur={apply} onKeyDown={(event) => { if (event.key === 'Enter') apply(); }} />;
  return <div className="flex items-center gap-2 pt-1 pb-3">{field('min', 'Giá từ, đồng', 'Từ (₫)')}<span aria-hidden="true">–</span>{field('max', 'Giá đến, đồng', 'Đến (₫)')}</div>;
}

/** Khung lọc trượt từ trái. Mỗi nhóm chọn một mục, bấm lại để bỏ; kết quả đổi ngay phía sau. */
export default function FilterSheet({ fields, values, price, count, activeCount, catalogError, onRetryCatalog, onChange, onClear }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" className="px-2 font-normal hover:bg-transparent aria-expanded:bg-transparent"><SlidersHorizontalIcon aria-hidden="true" />Bộ lọc{activeCount > 0 && ` (${activeCount})`}</Button></SheetTrigger>
      <SheetContent side="left" title="Bộ lọc" onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} footer={<><Button variant="outline" className="flex-1 px-2" disabled={!activeCount} onClick={onClear}>Bỏ lọc</Button><Button className="flex-1 px-2" onClick={() => setOpen(false)}>Xem {count.toLocaleString('vi-VN')} áo</Button></>}>
        {catalogError && <Alert className="mb-4" onRetry={onRetryCatalog}>Không tải được bộ lọc. {catalogError}</Alert>}
        {fields.filter((field) => field.options.length > 0).map((field) => (
          <Group key={field.key} label={field.label}>
            <div role="group" aria-label={field.label} className="flex max-h-64 flex-col overflow-y-auto p-0.5">
              {field.options.map((item) => <Checkbox key={item.id} label={item.name} className="shrink-0" checked={values[field.key] === item.id} onChange={(event) => onChange({ [field.key]: event.target.checked ? item.id : '' })} />)}
            </div>
          </Group>
        ))}
        <Group label="Giá"><PriceFields key={price.min + '-' + price.max} min={price.min} max={price.max} onApply={onChange} /></Group>
      </SheetContent>
    </Sheet>
  );
}
