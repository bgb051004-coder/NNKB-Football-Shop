import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { adjustAdminVariantStock, createAdminVariant, deleteAdminVariant, updateAdminVariantStatus } from '../../services/api';
import { PRODUCT_STATUS } from '../../utils/labels';
import { sortVariants } from '../../utils/sort-variants';
import { MAX_STOCK, MAX_VARIANTS } from './VariantDrafts';

/** Kích cỡ của sản phẩm đã có: mỗi thao tác gọi API ngay, không đợi nút lưu sản phẩm. */
export default function VariantManager({ productId, initialVariants, onChanged }) {
  const [variants, setVariants] = useState(initialVariants);
  const [stockDrafts, setStockDrafts] = useState({});
  const [newSize, setNewSize] = useState('');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  async function run(id, action, message) {
    setBusyId(id);
    setError('');
    try {
      await action();
      onChanged();
      toast.success(message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  }
  const patch = (id, changes) => setVariants((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item));
  const clearDraft = (id) => setStockDrafts((current) => { const next = { ...current }; delete next[id]; return next; });

  function saveStock(variant) {
    const raw = stockDrafts[variant.id];
    const quantity = Number(raw);
    if (raw.trim() === '' || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > MAX_STOCK) { setError('Tồn kho phải là số nguyên từ 0 trở lên.'); return; }
    run(variant.id, async () => { await adjustAdminVariantStock(productId, variant.id, quantity); patch(variant.id, { stockQuantity: quantity }); clearDraft(variant.id); }, `Đã lưu tồn kho cỡ ${variant.size}.`);
  }
  function addSize() {
    const size = newSize.trim().toUpperCase();
    if (!size) { setError('Hãy nhập tên cỡ, ví dụ XXL.'); return; }
    if (variants.some((item) => item.size.toUpperCase() === size)) { setError('Cỡ này đã có.'); return; }
    run('new', async () => { const result = await createAdminVariant(productId, size); setVariants((current) => [...current, result.variant]); setNewSize(''); }, `Đã thêm cỡ ${size}.`);
  }
  function toggleStatus(variant) {
    const next = variant.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    run(variant.id, async () => { await updateAdminVariantStatus(productId, variant.id, next); patch(variant.id, { status: next }); }, next === 'ACTIVE' ? `Đã mở bán cỡ ${variant.size}.` : `Đã ngừng bán cỡ ${variant.size}.`);
  }
  async function removeVariant(variant) {
    if (!(await confirm({ title: `Xóa cỡ ${variant.size}?`, description: 'Chỉ xóa được cỡ có tồn kho 0 và chưa từng có đơn hàng, giỏ hàng hay lịch sử kho.', confirmLabel: 'Xóa cỡ này' }))) return;
    run(variant.id, async () => { await deleteAdminVariant(productId, variant.id); setVariants((current) => current.filter((item) => item.id !== variant.id)); }, `Đã xóa cỡ ${variant.size}.`);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">Thay đổi ở phần này được lưu ngay, không cần bấm Lưu sản phẩm.</p>
      {error && <Alert>{error}</Alert>}
      <Table label="Kích cỡ và tồn kho">
        <TableHeader><TableRow><TableHead>Cỡ</TableHead><TableHead>Tồn kho</TableHead><TableHead>Trạng thái</TableHead><TableHead><span className="sr-only">Thao tác</span></TableHead></TableRow></TableHeader>
        <TableBody>{sortVariants(variants).map((variant) => {
          const draft = stockDrafts[variant.id] ?? String(variant.stockQuantity);
          const changed = draft !== String(variant.stockQuantity);
          const busy = busyId === variant.id;
          return (
            <TableRow key={variant.id}>
              <TableCell className="font-semibold">{variant.size}</TableCell>
              <TableCell><div className="flex items-center gap-2"><Input controlSize="sm" className="w-24" type="number" min="0" max={MAX_STOCK} step="1" aria-label={'Tồn kho cỡ ' + variant.size} value={draft} onChange={(event) => setStockDrafts((current) => ({ ...current, [variant.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (changed) saveStock(variant); } }} />{changed && <Button size="sm" disabled={busy} onClick={() => saveStock(variant)}>Lưu</Button>}</div></TableCell>
              <TableCell><Badge tone={PRODUCT_STATUS[variant.status].tone}>{PRODUCT_STATUS[variant.status].label}</Badge></TableCell>
              <TableCell><div className="flex justify-end gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={() => toggleStatus(variant)}>{variant.status === 'ACTIVE' ? 'Ngừng bán' : 'Mở bán'}</Button><Button variant="destructive-outline" size="sm" disabled={busy} aria-label={'Xóa cỡ ' + variant.size} onClick={() => removeVariant(variant)}>Xóa</Button></div></TableCell>
            </TableRow>
          );
        })}</TableBody>
      </Table>
      <div className="flex gap-2"><Input aria-label="Tên cỡ mới" placeholder="Cỡ mới, ví dụ XXL" className="max-w-52" maxLength={10} value={newSize} disabled={variants.length >= MAX_VARIANTS} onChange={(event) => setNewSize(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSize(); } }} /><Button variant="outline" disabled={busyId === 'new' || variants.length >= MAX_VARIANTS} onClick={addSize}>Thêm cỡ</Button></div>
      {confirmDialog}
    </div>
  );
}
