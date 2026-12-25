import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { DefinitionList } from '@/components/ui/definition-list';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Price } from '@/components/ui/price';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useLoad } from '../../hooks/use-load';
import { cancelCustomerOrder, getCustomerOrder, getCustomerOrderStatusHistory } from '../../services/api';
import { formatDate } from '../../utils/format';
import { ORDER_STATUS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS } from '../../utils/labels';
import BankTransferPanel from './BankTransferPanel';

const MIN_REASON = 5;
const MAX_REASON = 300;

async function loadOrder(id, signal) {
  const [detail, history] = await Promise.all([getCustomerOrder(id, { signal }), getCustomerOrderStatusHistory(id, { signal })]);
  return { order: detail.order, history: history.history || [] };
}

function CancelForm({ order, onCancelled }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  async function handleSubmit(event) {
    event.preventDefault();
    const text = reason.trim();
    if (text.length < MIN_REASON) { setError(`Lý do cần ít nhất ${MIN_REASON} ký tự.`); return; }
    if (!(await confirm({ title: `Hủy đơn ${order.orderCode}?`, description: 'Đơn đã hủy không mở lại được.', confirmLabel: 'Hủy đơn hàng' }))) return;
    setSaving(true);
    setError('');
    try {
      await cancelCustomerOrder(order.id, text);
      onCancelled();
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }
  if (!open) return <Button variant="destructive-outline" size="lg" className="self-start" onClick={() => setOpen(true)}>Hủy đơn hàng</Button>;
  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 border p-4">
      <Field label="Lý do hủy đơn" error={error}><Textarea value={reason} maxLength={MAX_REASON} autoFocus onChange={(event) => { setReason(event.target.value); setError(''); }} /></Field>
      <div className="flex flex-wrap gap-3"><Button type="submit" variant="destructive" disabled={saving}>{saving ? 'Đang hủy…' : 'Hủy đơn hàng'}</Button><Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>Giữ đơn</Button></div>
      {confirmDialog}
    </form>
  );
}

function OrderDetail({ order, history, onChanged }) {
  const status = ORDER_STATUS[order.status] || { label: order.status };
  const payment = PAYMENT_STATUS[order.paymentStatus] || { label: order.paymentStatus };
  const heading = 'mb-3 text-base';
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-x-6 gap-y-2"><Badge tone={status.tone}>{status.label}</Badge><Badge tone={payment.tone}>{payment.label}</Badge></div>
      {order.bankTransfer && <BankTransferPanel orderId={order.id} transfer={order.bankTransfer} onOrderChange={onChanged} />}
      <section><h3 className={heading}>Sản phẩm</h3><ul className="border-t">{(order.orderItems || []).map((item) => <li key={item.id} className="flex justify-between gap-6 border-b py-3 text-sm"><span className="flex min-w-0 flex-col gap-1"><span className="font-semibold">{item.productNameSnapshot}</span><span className="text-muted-foreground">Cỡ {item.sizeSnapshot}, số lượng {item.quantity}</span></span><Price value={item.lineTotal} /></li>)}</ul></section>
      <DefinitionList items={[['Tạm tính', <Price key="s" value={order.subtotal} />], [order.couponCodeSnapshot ? `Giảm giá (${order.couponCodeSnapshot})` : 'Giảm giá', <Price key="d" value={-Number(order.discountAmount)} />], ['Phí giao hàng', <Price key="f" value={order.shippingFee} />], ['Tổng cộng', <Price key="t" value={order.totalAmount} className="text-lg" />], ['Thanh toán', PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod]]} />
      <section><h3 className={heading}>Giao tới</h3><p>{order.recipientNameSnapshot}, {order.recipientPhoneSnapshot}</p><p className="text-muted-foreground">{order.detailAddressSnapshot}, {order.wardSnapshot}, {order.provinceSnapshot}</p></section>
      <section><h3 className={heading}>Tiến trình</h3>
        <ol className="flex flex-col gap-4 border-l pl-5">
          {history.map((item, index) => <li key={index} className="relative text-sm"><span aria-hidden="true" className={'absolute top-1.5 -left-[25px] size-2 rounded-full ' + (index === history.length - 1 ? 'bg-brand' : 'bg-input')} /><p className="font-semibold">{ORDER_STATUS[item.newStatus]?.label || item.newStatus}</p><p className="text-muted-foreground">{formatDate(item.createdAt)}</p>{item.reason && <p>{item.reason}</p>}</li>)}
        </ol>
        {order.deliveryFailures?.length > 0 && <Alert tone="warning" className="mt-4">Giao chưa thành công {order.deliveryFailures.length} lần. Lần gần nhất: {order.deliveryFailures.at(-1).reason}</Alert>}
      </section>
      {order.canCancel && <CancelForm order={order} onCancelled={onChanged} />}
    </div>
  );
}

export default function OrderDetailSheet({ order, onClose, onChanged }) {
  const { data, error, reload } = useLoad(order?.id ?? null, (signal) => loadOrder(order.id, signal));
  const current = data?.order.id === order?.id ? data : null;
  return (
    <Sheet open={Boolean(order)} onOpenChange={(open) => { if (!open) onClose(); }}>
      {order && <SheetContent title={'Đơn ' + order.orderCode} description={'Đặt lúc ' + formatDate(order.createdAt)}>
        {error ? <ErrorState title="Không tải được đơn hàng" message={error} onRetry={reload} /> : current ? <OrderDetail key={current.order.status + current.order.paymentStatus} {...current} onChanged={() => { reload(); onChanged(); }} /> : <PanelSkeleton label="Đang tải đơn hàng…" />}
      </SheetContent>}
    </Sheet>
  );
}
