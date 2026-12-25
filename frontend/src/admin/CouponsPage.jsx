import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Price } from '@/components/ui/price';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { createAdminCoupon, getAdminCoupon, listAdminCoupons, updateAdminCoupon, updateAdminCouponStatus } from '../services/api';
import { VND_INPUT_STEP, formatDate, formatPrice, isValidVndAmount } from '../utils/format';
import { RECORD_STATUS } from '../utils/labels';
import AdminPage from './components/AdminPage';
import { DateCell, TwoLines } from './components/Cells';
import ListTable from './components/ListTable';
import { FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const DEFAULT_DAYS = 7;
const NO_FILTERS = { keyword: '', status: '', discountType: '', sort: 'endingSoon' };
const DISCOUNT_TYPES = [['PERCENTAGE', 'Phần trăm'], ['FIXED_AMOUNT', 'Số tiền cố định']];

/** Trạng thái khách nhìn thấy: mã đang bật nhưng chưa tới ngày hoặc đã quá hạn thì vẫn không dùng được. */
function couponState(coupon) {
  if (coupon.status !== 'ACTIVE') return RECORD_STATUS.INACTIVE;
  const now = Date.now();
  if (new Date(coupon.endAt).getTime() <= now) return { label: 'Đã hết hạn', tone: 'neutral' };
  if (new Date(coupon.startAt).getTime() > now) return { label: 'Chưa bắt đầu', tone: 'info' };
  return RECORD_STATUS.ACTIVE;
}

function discountText(coupon) {
  return coupon.discountType === 'PERCENTAGE' ? coupon.discountValue + '%' : formatPrice(coupon.discountValue);
}

/** Giá trị cho ô datetime-local, theo giờ của máy đang dùng. */
function toLocalInput(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function toDraft(coupon) {
  if (coupon) {
    return {
      code: coupon.code, description: coupon.description || '', discountType: coupon.discountType,
      discountValue: String(coupon.discountValue), minOrderAmount: String(coupon.minOrderAmount),
      maxDiscountAmount: String(coupon.maxDiscountAmount ?? ''), usageLimit: String(coupon.usageLimit ?? ''),
      startAt: toLocalInput(coupon.startAt), endAt: toLocalInput(coupon.endAt),
    };
  }
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + DEFAULT_DAYS);
  return { code: '', description: '', discountType: 'PERCENTAGE', discountValue: '10', minOrderAmount: '0', maxDiscountAmount: '', usageLimit: '', startAt: toLocalInput(start), endAt: toLocalInput(end) };
}

function validate(draft, isNew) {
  const errors = {};
  const percent = draft.discountType === 'PERCENTAGE';
  const value = Number(draft.discountValue);
  if (isNew && !/^[A-Za-z0-9_-]{1,50}$/.test(draft.code.trim())) errors.code = 'Mã chỉ gồm chữ không dấu, số, gạch ngang hoặc gạch dưới, tối đa 50 ký tự.';
  if (!Number.isSafeInteger(value) || value <= 0 || (percent ? value > 100 : value % VND_INPUT_STEP !== 0)) errors.discountValue = percent ? 'Nhập số nguyên từ 1 đến 100.' : 'Nhập bội số của 1.000 ₫.';
  if (draft.minOrderAmount.trim() === '' || !isValidVndAmount(draft.minOrderAmount)) errors.minOrderAmount = 'Nhập bội số của 1.000 ₫, hoặc 0.';
  if (percent && draft.maxDiscountAmount !== '' && !isValidVndAmount(draft.maxDiscountAmount)) errors.maxDiscountAmount = 'Nhập bội số của 1.000 ₫.';
  if (draft.usageLimit !== '' && (!Number.isSafeInteger(Number(draft.usageLimit)) || Number(draft.usageLimit) < 1)) errors.usageLimit = 'Nhập số nguyên từ 1 trở lên.';
  if (!draft.startAt) errors.startAt = 'Hãy chọn lúc bắt đầu.';
  if (!draft.endAt) errors.endAt = 'Hãy chọn lúc kết thúc.';
  else if (draft.startAt && new Date(draft.startAt) >= new Date(draft.endAt)) errors.endAt = 'Lúc kết thúc phải sau lúc bắt đầu.';
  return errors;
}

function toBody(draft, isNew) {
  return {
    ...(isNew ? { code: draft.code.trim().toUpperCase() } : {}),
    description: draft.description.trim() || null,
    discountType: draft.discountType,
    discountValue: Number(draft.discountValue),
    minOrderAmount: Number(draft.minOrderAmount),
    maxDiscountAmount: draft.discountType === 'PERCENTAGE' && draft.maxDiscountAmount !== '' ? Number(draft.maxDiscountAmount) : null,
    startAt: new Date(draft.startAt).toISOString(),
    endAt: new Date(draft.endAt).toISOString(),
    usageLimit: draft.usageLimit === '' ? null : Number(draft.usageLimit),
  };
}

function CouponForm({ coupon, onSaving, onSaved }) {
  const isNew = !coupon;
  const [draft, setDraft] = useState(() => toDraft(coupon));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const percent = draft.discountType === 'PERCENTAGE';
  const bind = (name) => ({ name, value: draft[name], onChange: (event) => { setDraft((current) => ({ ...current, [name]: event.target.value })); setErrors((current) => ({ ...current, [name]: '' })); } });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = validate(draft, isNew);
    setErrors(nextErrors);
    setFormError('');
    const firstInvalid = Array.from(form.elements).find((element) => nextErrors[element.name]);
    if (firstInvalid) { firstInvalid.focus(); return; }
    const body = toBody(draft, isNew);
    onSaving(true);
    try {
      if (isNew) await createAdminCoupon(body);
      else await updateAdminCoupon(coupon.id, body);
      onSaved(isNew ? `Đã thêm mã ${body.code}.` : `Đã lưu mã ${coupon.code}.`);
    } catch (error) {
      setFormError(error.message);
    } finally {
      onSaving(false);
    }
  }
  return (
    <form id="coupon-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      {isNew && <Field label="Mã" hint="Không đổi được sau khi thêm." error={errors.code} className="sm:col-span-2"><Input {...bind('code')} className="uppercase" maxLength={50} autoComplete="off" placeholder="Ví dụ 12SPORT10" required /></Field>}
      <Field label="Loại giảm"><NativeSelect {...bind('discountType')}>{DISCOUNT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
      <Field label={percent ? 'Giảm (%)' : 'Giảm (₫)'} error={errors.discountValue}><Input {...bind('discountValue')} type="number" inputMode="numeric" min={percent ? 1 : VND_INPUT_STEP} max={percent ? 100 : undefined} step={percent ? 1 : VND_INPUT_STEP} required /></Field>
      <Field label="Đơn tối thiểu (₫)" error={errors.minOrderAmount}><Input {...bind('minOrderAmount')} type="number" inputMode="numeric" min="0" step={VND_INPUT_STEP} required /></Field>
      {percent && <Field label="Giảm tối đa (₫)" optional error={errors.maxDiscountAmount}><Input {...bind('maxDiscountAmount')} type="number" inputMode="numeric" min="0" step={VND_INPUT_STEP} /></Field>}
      <Field label="Bắt đầu" error={errors.startAt} className="sm:col-start-1"><Input {...bind('startAt')} type="datetime-local" required /></Field>
      <Field label="Kết thúc" error={errors.endAt}><Input {...bind('endAt')} type="datetime-local" required /></Field>
      <Field label="Số lượt dùng tối đa" optional hint="Để trống là không giới hạn." error={errors.usageLimit}><Input {...bind('usageLimit')} type="number" inputMode="numeric" min="1" step="1" /></Field>
      <Field label="Mô tả" optional className="sm:col-span-2"><Textarea {...bind('description')} maxLength={2000} /></Field>
      {formError && <Alert className="sm:col-span-2">{formError}</Alert>}
    </form>
  );
}

function CouponEditor({ couponId, onClose, onSaved }) {
  const { data, error, reload } = useLoad(couponId || null, () => getAdminCoupon(couponId));
  const [saving, setSaving] = useState(false);
  const ready = !couponId || Boolean(data);
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent locked={saving} title={couponId ? 'Sửa mã giảm giá' : 'Thêm mã giảm giá'} description={data?.coupon.code} footer={<><Button variant="outline" disabled={saving} onClick={onClose}>Đóng</Button><Button type="submit" form="coupon-form" disabled={saving || !ready}>{saving ? 'Đang lưu…' : couponId ? 'Lưu mã' : 'Thêm mã'}</Button></>}>
        {error ? <ErrorState title="Không tải được mã giảm giá" message={error} onRetry={reload} /> : ready ? <CouponForm coupon={data?.coupon} onSaving={setSaving} onSaved={onSaved} /> : <PanelSkeleton label="Đang tải mã giảm giá…" />}
      </DialogContent>
    </Dialog>
  );
}

function CouponDetail({ summary, onClose, onEdit }) {
  const { data, error, reload } = useLoad(summary.id, () => getAdminCoupon(summary.id));
  const coupon = data?.coupon;
  const state = coupon && couponState(coupon);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent title={summary.code} footer={<><Button variant="outline" onClick={onClose}>Đóng</Button><Button onClick={onEdit}>Sửa mã</Button></>}>
        {error ? <ErrorState title="Không tải được mã giảm giá" message={error} onRetry={reload} /> : !coupon ? <PanelSkeleton label="Đang tải mã giảm giá…" /> : <DefinitionList items={[
          ['Trạng thái', <Badge key="status" tone={state.tone}>{state.label}</Badge>],
          ['Mức giảm', discountText(coupon)],
          ['Giảm tối đa', coupon.maxDiscountAmount == null ? 'Không giới hạn' : <Price key="max" value={coupon.maxDiscountAmount} />],
          ['Đơn tối thiểu', <Price key="min" value={coupon.minOrderAmount} />],
          ['Đã dùng', `${coupon.usedCount.toLocaleString('vi-VN')} lượt${coupon.usageLimit == null ? ', không giới hạn' : ' trên ' + coupon.usageLimit.toLocaleString('vi-VN')}`],
          ['Bắt đầu', formatDate(coupon.startAt)],
          ['Kết thúc', formatDate(coupon.endAt)],
          ['Mô tả', coupon.description || 'Chưa có mô tả'],
        ]} />}
      </DialogContent>
    </Dialog>
  );
}

export default function CouponsPage() {
  const query = useListQuery(NO_FILTERS);
  const [editor, setEditor] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busyId, setBusyId] = useState('');
  const { filters, setFilter } = query;
  const params = { page: query.page, limit: query.limit, ...filters, keyword: filters.keyword.trim() };
  const list = useLoad(JSON.stringify(params), (signal) => listAdminCoupons(params, { signal }), { delay: 220 });

  async function toggleStatus(coupon) {
    const next = coupon.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setBusyId(coupon.id);
    try {
      await updateAdminCouponStatus(coupon.id, next);
      list.reload();
      toast.success(next === 'ACTIVE' ? `Đã bật mã ${coupon.code}.` : `Đã tắt mã ${coupon.code}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }
  const addButton = <Button onClick={() => setEditor({ id: null })}><PlusIcon aria-hidden="true" />Thêm mã</Button>;
  const columns = [
    { label: 'Mã', cell: (item) => <TwoLines main={<button type="button" className="underline-offset-4 hover:underline" onClick={() => setDetail(item)}>{item.code}</button>} sub={item.description || 'Chưa có mô tả'} /> },
    { label: 'Mức giảm', numeric: true, cell: (item) => <span className="font-semibold">{discountText(item)}</span> },
    { label: 'Đơn tối thiểu', numeric: true, cell: (item) => <Price value={item.minOrderAmount} /> },
    { label: 'Đã dùng', numeric: true, cell: (item) => item.usedCount.toLocaleString('vi-VN') + (item.usageLimit == null ? '' : ' / ' + item.usageLimit.toLocaleString('vi-VN')) },
    { label: 'Bắt đầu', cell: (item) => <DateCell value={item.startAt} /> },
    { label: 'Kết thúc', cell: (item) => <DateCell value={item.endAt} /> },
    { label: 'Trạng thái', cell: (item) => { const state = couponState(item); return <Badge tone={state.tone}>{state.label}</Badge>; } },
    { label: 'Thao tác', pin: true, cell: (item) => <div className="flex justify-end gap-2"><Button variant="outline" size="sm" aria-label={'Sửa mã ' + item.code} onClick={() => setEditor({ id: item.id })}>Sửa</Button><Button variant="outline" size="sm" className="min-w-14" disabled={busyId === item.id} aria-label={(item.status === 'ACTIVE' ? 'Tắt mã ' : 'Bật mã ') + item.code} onClick={() => toggleStatus(item)}>{item.status === 'ACTIVE' ? 'Tắt' : 'Bật'}</Button></div> },
  ];
  return (
    <AdminPage title="Mã giảm giá" actions={<><RefreshButton loading={list.loading} onClick={list.reload} />{addButton}</>}>
      <Toolbar>
        <SearchBox aria-label="Tìm mã giảm giá" placeholder="Tìm theo mã" value={filters.keyword} onChange={(event) => setFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc trạng thái" all="Mọi trạng thái" options={Object.entries(RECORD_STATUS).map(([value, status]) => [value, status.label])} value={filters.status} onChange={(value) => setFilter('status', value)} />
        <FilterSelect label="Lọc loại giảm" all="Mọi loại giảm" options={DISCOUNT_TYPES} value={filters.discountType} onChange={(value) => setFilter('discountType', value)} />
        <FilterSelect label="Sắp xếp" options={[['endingSoon', 'Sắp hết hạn trước'], ['newest', 'Mới thêm trước'], ['oldest', 'Cũ nhất trước']]} value={filters.sort} onChange={(value) => setFilter('sort', value)} className="sm:w-48" />
      </Toolbar>
      <ListTable label="Danh sách mã giảm giá" list={list} query={query} columns={columns} unit="mã giảm giá" emptyTitle="Chưa có mã giảm giá nào" emptyDescription="Thêm mã để khách nhập khi thanh toán." emptyAction={addButton} />
      {editor && <CouponEditor couponId={editor.id} onClose={() => setEditor(null)} onSaved={(message) => { setEditor(null); list.reload(); toast.success(message); }} />}
      {detail && <CouponDetail summary={detail} onClose={() => setDetail(null)} onEdit={() => { setEditor({ id: detail.id }); setDetail(null); }} />}
    </AdminPage>
  );
}
