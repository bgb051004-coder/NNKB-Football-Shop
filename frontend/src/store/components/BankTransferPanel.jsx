import { useEffect, useEffectEvent, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { Price } from '@/components/ui/price';
import { getCustomerOrder } from '../../services/api';
import { bankName, formatCountdown } from '../../utils/bank-transfer';

const REFRESH_MS = 10_000;

function CopyValue({ label, value }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return <span className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1"><span className="wrap-anywhere">{value}</span><Button variant="outline" size="sm" aria-label={`Chép ${label}`} onClick={copy}>{copied ? 'Đã chép' : 'Chép'}</Button></span>;
}

/**
 * Mã QR và thông tin chuyển khoản của đơn đang chờ tiền. Tự hỏi lại đơn mỗi 10 giây;
 * khi đơn không còn chờ chuyển khoản (đã nhận tiền, đã hủy) thì gọi onOrderChange(order).
 */
export default function BankTransferPanel({ orderId, transfer, onOrderChange }) {
  const [now, setNow] = useState(() => Date.now());
  const remaining = new Date(transfer.expiresAt).getTime() - now;
  const expired = remaining <= 0;

  const refresh = useEffectEvent(async (signal) => {
    try {
      const { order } = await getCustomerOrder(orderId, { signal });
      if (!signal.aborted && !order.bankTransfer) onOrderChange(order);
    } catch {
      // Mất mạng một lúc thì lần sau hỏi lại, mã QR vẫn dùng được.
    }
  });
  useEffect(() => {
    const controller = new AbortController();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(() => refresh(controller.signal), REFRESH_MS);
    return () => { controller.abort(); clearInterval(clock); clearInterval(poll); };
  }, []);

  if (expired) return <Alert tone="warning">Đã quá thời hạn chuyển khoản nên đơn sẽ tự hủy. Đừng chuyển tiền cho đơn này nữa, hãy đặt lại đơn mới.</Alert>;
  return (
    <section className="flex w-full flex-col gap-5 border p-5" aria-label="Thông tin chuyển khoản">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg">Quét mã để chuyển khoản</h3>
        <p className="text-muted-foreground">Mở ứng dụng ngân hàng và quét mã. Số tiền và nội dung được điền sẵn.</p>
      </div>
      <div className="self-center bg-white p-4"><QRCodeSVG value={transfer.qrPayload} size={224} level="M" title={`Mã QR chuyển khoản cho đơn, nội dung ${transfer.content}`} className="h-auto w-full max-w-56" /></div>
      <p className="text-center">Còn <span className="font-semibold tabular-nums">{formatCountdown(remaining)}</span> để chuyển. Quá hạn, đơn tự hủy.</p>
      <DefinitionList items={[
        ['Ngân hàng', bankName(transfer.bankBin)],
        ['Chủ tài khoản', transfer.accountName],
        ['Số tài khoản', <CopyValue key="account" label="số tài khoản" value={transfer.accountNumber} />],
        ['Số tiền', <Price key="amount" value={transfer.amount} />],
        ['Nội dung', <CopyValue key="content" label="nội dung chuyển khoản" value={transfer.content} />],
      ]} />
      <p className="text-sm text-muted-foreground">Giữ nguyên nội dung chuyển khoản để cửa hàng nhận ra đơn của bạn. Cửa hàng kiểm tra tiền rồi xác nhận, trang này tự cập nhật.</p>
    </section>
  );
}
