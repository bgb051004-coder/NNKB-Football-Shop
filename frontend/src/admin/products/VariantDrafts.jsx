import { Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const MAX_VARIANTS = 20;
export const MAX_STOCK = 2147483647;

/** Kích cỡ và tồn kho của sản phẩm chưa tạo: chỉ nằm trong form, lưu cùng sản phẩm. */
export default function VariantDrafts({ variants, onChange }) {
  const update = (index, key, value) => onChange(variants.map((variant, position) => position === index ? { ...variant, [key]: value } : variant));
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className="grid grid-cols-[1fr_1fr_2.5rem] gap-2 text-sm text-muted-foreground"><span>Cỡ</span><span>Tồn kho</span></div>
      {variants.map((variant, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_2.5rem] gap-2">
          <Input aria-label={`Cỡ thứ ${index + 1}`} maxLength={10} value={variant.size} onChange={(event) => update(index, 'size', event.target.value)} />
          <Input aria-label={`Tồn kho của cỡ ${variant.size || 'thứ ' + (index + 1)}`} type="number" min="0" max={MAX_STOCK} step="1" value={variant.stockQuantity} onChange={(event) => update(index, 'stockQuantity', event.target.value)} />
          <Button variant="ghost" size="icon" aria-label={`Bỏ cỡ ${variant.size || 'thứ ' + (index + 1)}`} disabled={variants.length <= 1} onClick={() => onChange(variants.filter((_, position) => position !== index))}><Trash2Icon aria-hidden="true" /></Button>
        </div>
      ))}
      <Button variant="outline" className="self-start" disabled={variants.length >= MAX_VARIANTS} onClick={() => onChange([...variants, { size: '', stockQuantity: '0' }])}>Thêm cỡ</Button>
    </div>
  );
}
