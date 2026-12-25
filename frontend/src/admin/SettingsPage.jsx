import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { useLoad } from '../hooks/use-load';
import { clearAdminShippingFee, getAdminSettings, updateAdminSettings } from '../services/api';
import { VND_INPUT_STEP, formatPrice, isValidVndAmount } from '../utils/format';
import AnnouncementForm from './AnnouncementForm';
import AdminPage from './components/AdminPage';
import { RefreshButton } from './components/Toolbar';

const MAX_THRESHOLD = 2147483647;

function Row({ title, description, children }) {
  return <section className="grid gap-x-8 gap-y-4 border-t py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"><div className="flex flex-col gap-1"><h2 className="text-lg">{title}</h2><p className="max-w-[45ch] text-muted-foreground">{description}</p></div><div className="flex max-w-md flex-col items-start gap-3">{children}</div></section>;
}

function SettingsForm({ settings, onChanged }) {
  const [shippingFee, setShippingFee] = useState(String(settings.shippingFee ?? ''));
  const [threshold, setThreshold] = useState(String(settings.lowStockThreshold));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const hasFee = settings.shippingFee != null;

  async function run(action, message) {
    setSaving(true);
    setFormError('');
    try {
      const result = await action();
      toast.success(result.changed ? message : 'Không có gì thay đổi.');
      onChanged(result.settings);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }
  function handleSubmit(event) {
    event.preventDefault();
    const lowStockThreshold = Number(threshold);
    const nextErrors = {
      shippingFee: shippingFee === '' || isValidVndAmount(shippingFee) ? '' : 'Nhập bội số của 1.000 ₫, hoặc 0 nếu miễn phí.',
      threshold: threshold.trim() !== '' && Number.isSafeInteger(lowStockThreshold) && lowStockThreshold >= 0 && lowStockThreshold <= MAX_THRESHOLD ? '' : 'Nhập số nguyên từ 0 trở lên.',
    };
    setErrors(nextErrors);
    if (nextErrors.shippingFee || nextErrors.threshold) return;
    run(() => updateAdminSettings({ ...(shippingFee === '' ? {} : { shippingFee: Number(shippingFee) }), lowStockThreshold }), 'Đã lưu cài đặt.');
  }
  async function handleClear() {
    if (await confirm({ title: 'Bỏ phí giao hàng?', description: 'Khách sẽ không đặt hàng được cho tới khi có phí mới. Đơn đã tạo giữ nguyên phí cũ.', confirmLabel: 'Bỏ phí giao hàng' })) run(clearAdminShippingFee, 'Đã bỏ phí giao hàng.');
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col">
      {!hasFee && <Alert tone="warning" className="mb-6">Chưa có phí giao hàng nên khách chưa đặt hàng được. Nhập phí rồi bấm Lưu cài đặt.</Alert>}
      <Row title="Giao hàng" description="Phí áp dụng cho đơn mới. Đơn đã tạo giữ nguyên phí lúc đặt.">
        <Field label="Phí giao hàng (₫)" hint={hasFee ? `Đang dùng ${formatPrice(settings.shippingFee)}.` : 'Bội số của 1.000. Nhập 0 nếu miễn phí.'} error={errors.shippingFee} className="w-full"><Input type="number" inputMode="numeric" min="0" step={VND_INPUT_STEP} value={shippingFee} onChange={(event) => { setShippingFee(event.target.value); setErrors((current) => ({ ...current, shippingFee: '' })); }} /></Field>
        {hasFee && <TextLink disabled={saving} onClick={handleClear}>Bỏ phí giao hàng</TextLink>}
      </Row>
      <Row title="Cảnh báo tồn kho" description="Cỡ áo còn bằng hoặc ít hơn số này được tính là sắp hết ở trang Tổng quan.">
        <Field label="Ngưỡng sắp hết" hint="Nhập 0 để tắt cảnh báo sắp hết." error={errors.threshold} className="w-full"><Input type="number" inputMode="numeric" min="0" max={MAX_THRESHOLD} step="1" value={threshold} onChange={(event) => { setThreshold(event.target.value); setErrors((current) => ({ ...current, threshold: '' })); }} /></Field>
      </Row>
      <div className="flex flex-col items-start gap-4 border-t pt-6">{formError && <Alert className="w-full">{formError}</Alert>}<Button type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu cài đặt'}</Button></div>
      {confirmDialog}
    </form>
  );
}

export default function SettingsPage() {
  const { data, error, loading, reload, setData } = useLoad('settings', (signal) => getAdminSettings({ signal }));
  const settings = data?.settings;
  return (
    <AdminPage title="Cài đặt" actions={<RefreshButton loading={loading} onClick={reload} />}>
      {error && (settings ? <Alert onRetry={reload}>{error}</Alert> : <ErrorState title="Không tải được cài đặt" message={error} onRetry={reload} />)}
      {settings ? <SettingsForm key={JSON.stringify(settings)} settings={settings} onChanged={(next) => setData({ settings: next })} /> : !error && <PanelSkeleton label="Đang tải cài đặt…" />}
      <Row title="Dải thông báo" description="Dải chữ trên cùng của cửa hàng, dùng để báo giảm giá hoặc tin ngắn."><AnnouncementForm /></Row>
    </AdminPage>
  );
}
