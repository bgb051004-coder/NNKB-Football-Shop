import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useLoad } from '../../hooks/use-load';
import { createAdminProduct, getAdminProduct, updateAdminProduct } from '../../services/api';
import { SHIRT_TYPE_LABELS, VND_INPUT_STEP, isValidVndAmount } from '../../utils/format';
import ImageManager from './ImageManager';
import TryOnManager from './TryOnManager';
import { appendTryOn, toTryOnDraft, tryOnSaveError } from './try-on-draft';
import VariantDrafts, { MAX_STOCK } from './VariantDrafts';
import VariantManager from './VariantManager';

const MAX_PRICE = 2147483647;
const UNITS = ['Cái', 'Bộ', 'Chiếc', 'Combo'];
const FIELD_NAMES = ['name', 'description', 'categoryId', 'teamId', 'seasonId', 'shirtType', 'price', 'unit'];
const BLANK = { name: '', description: '', categoryId: '', teamId: '', seasonId: '', shirtType: 'HOME', price: '', unit: 'Cái' };
const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'].map((size) => ({ size, stockQuantity: '0' }));

function toDraft(product) {
  return product ? Object.fromEntries(FIELD_NAMES.map((name) => [name, String(product[name] ?? '')])) : BLANK;
}

/** Giá trị gửi lên backend, đã cắt khoảng trắng thừa. */
function toPayload(draft) {
  return { ...draft, name: draft.name.trim(), unit: draft.unit.trim(), price: String(Number(draft.price)) };
}

function validateFields(draft) {
  const unit = draft.unit.trim();
  return {
    name: draft.name.trim() ? '' : 'Hãy nhập tên sản phẩm.',
    categoryId: draft.categoryId ? '' : 'Hãy chọn danh mục.',
    teamId: draft.teamId ? '' : 'Hãy chọn đội bóng.',
    price: draft.price !== '' && isValidVndAmount(draft.price) && Number(draft.price) <= MAX_PRICE ? '' : 'Giá bán phải là bội số của 1.000 ₫.',
    unit: unit && unit.length <= 30 ? '' : 'Đơn vị cần từ 1 đến 30 ký tự.',
  };
}

function normalizeVariants(variants) {
  const normalized = variants.map((variant) => ({ size: variant.size.trim().toUpperCase(), stockQuantity: variant.stockQuantity === '' ? Number.NaN : Number(variant.stockQuantity) }));
  const valid = normalized.every(({ size, stockQuantity }) => size && Number.isSafeInteger(stockQuantity) && stockQuantity >= 0 && stockQuantity <= MAX_STOCK);
  return valid && new Set(normalized.map(({ size }) => size)).size === normalized.length ? normalized : null;
}

function Section({ title, children }) {
  return <section className="flex flex-col gap-4 border-t pt-6"><h3 className="text-lg">{title}</h3>{children}</section>;
}

function ProductForm({ formId, product, variants: initialVariants, images, catalog, onVariantsChanged, onDirty, onSaving, onSaved }) {
  const original = toDraft(product);
  const originalPrimaryId = images.find((image) => image.isPrimary)?.id || '';
  const [draft, setDraft] = useState(original);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [variants, setVariants] = useState(DEFAULT_SIZES);
  const [media, setMedia] = useState({ existing: images, files: [], removedIds: [], primaryId: originalPrimaryId });
  const originalTryOn = toTryOnDraft(product);
  const [tryOn, setTryOn] = useState(originalTryOn);
  const formRef = useRef(null);

  // Alt + S phải dùng được cả khi con trỏ đang ở ô nhập.
  useEffect(() => {
    function handleKey(event) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.code !== 'KeyS') return;
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const bind = (name) => ({ name, value: draft[name], onChange: (event) => { setDraft((current) => ({ ...current, [name]: event.target.value })); setErrors((current) => ({ ...current, [name]: '' })); onDirty(); } });
  // Mục đã tắt chỉ hiện khi sản phẩm đang dùng nó.
  const options = (items, selected) => items.filter((item) => item.status === 'ACTIVE' || item.id === selected).map((item) => <option key={item.id} value={item.id}>{item.name}{item.status === 'INACTIVE' ? ' (đã tắt)' : ''}</option>);

  function buildCreateForm() {
    const normalized = normalizeVariants(variants);
    if (!normalized) { setFormError('Kiểm tra lại kích cỡ: tên cỡ không trùng nhau, tồn kho là số nguyên từ 0 trở lên.'); return null; }
    if (!media.files.length) { setFormError('Sản phẩm cần ít nhất một ảnh.'); return null; }
    const form = new FormData();
    Object.entries(toPayload(draft)).forEach(([key, value]) => form.append(key, value));
    form.append('variants', JSON.stringify(normalized));
    form.append('imageMetadata', JSON.stringify(media.files.map((item, index) => ({ clientId: item.clientId, displayOrder: index, isPrimary: item.clientId === media.primaryId }))));
    appendTryOn(form, tryOn, originalTryOn);
    return form;
  }
  function buildUpdateForm() {
    const payload = toPayload(draft);
    const changed = FIELD_NAMES.filter((name) => payload[name] !== original[name]);
    const primaryChanged = media.primaryId !== originalPrimaryId;
    if (images.length - media.removedIds.length + media.files.length < 1) { setFormError('Sản phẩm cần ít nhất một ảnh.'); return null; }
    const form = new FormData();
    const tryOnChanged = appendTryOn(form, tryOn, originalTryOn);
    if (!tryOnChanged && !changed.length && !media.files.length && !media.removedIds.length && !primaryChanged) { setFormError('Bạn chưa thay đổi gì để lưu.'); return null; }
    changed.forEach((name) => form.append(name, payload[name]));
    // Bỏ ảnh chính và chọn ảnh mới làm ảnh chính: backend không cho xóa và thêm cùng lúc, nên gửi thành thay ảnh.
    const replacement = media.removedIds.includes(originalPrimaryId) && media.files.some(({ clientId }) => clientId === media.primaryId) ? media.primaryId : null;
    if (replacement && images.find(({ id }) => id === originalPrimaryId).embeddingStatus !== 'SUCCESS') { setFormError('Ảnh chính hiện tại chưa xử lý xong nên chưa thay được. Hãy bấm Giữ lại ảnh đó, lưu ảnh mới trước, rồi đổi ảnh chính sau.'); return null; }
    form.append('removeImageIds', JSON.stringify(replacement ? media.removedIds.filter((id) => id !== originalPrimaryId) : media.removedIds));
    if (media.files.length) form.append('imageMetadata', JSON.stringify(media.files.map(({ clientId }) => (clientId === replacement ? { clientId, replaceImageId: originalPrimaryId } : { clientId }))));
    if (primaryChanged && media.primaryId && !replacement) form.append('primaryImageId', media.primaryId);
    return form;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const nextErrors = validateFields(draft);
    setErrors(nextErrors);
    const firstInvalid = FIELD_NAMES.find((name) => nextErrors[name]);
    if (firstInvalid) { formRef.current.elements[firstInvalid].focus(); return; }
    const tryOnError = tryOnSaveError(tryOn);
    if (tryOnError) { setFormError(tryOnError); return; }
    const form = product ? buildUpdateForm() : buildCreateForm();
    if (!form) return;
    media.files.forEach((item) => form.append('images', item.file));
    onSaving(true);
    try {
      if (product) await updateAdminProduct(product.id, form);
      else await createAdminProduct(form);
      onSaved(product ? `Đã lưu ${draft.name.trim()}.` : `Đã thêm ${draft.name.trim()}.`);
    } catch (error) {
      setFormError(error.message);
    } finally {
      onSaving(false);
    }
  }

  return (
    <form id={formId} ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-6 pb-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên sản phẩm" error={errors.name} className="sm:col-span-2"><Input {...bind('name')} maxLength={200} required /></Field>
        <Field label="Danh mục" error={errors.categoryId}><NativeSelect {...bind('categoryId')} required><option value="">Chọn danh mục</option>{options(catalog.categories, original.categoryId)}</NativeSelect></Field>
        <Field label="Đội bóng" error={errors.teamId}><NativeSelect {...bind('teamId')} required><option value="">Chọn đội bóng</option>{options(catalog.teams, original.teamId)}</NativeSelect></Field>
        <Field label="Mùa giải" optional><NativeSelect {...bind('seasonId')}><option value="">Không chọn</option>{options(catalog.seasons, original.seasonId)}</NativeSelect></Field>
        <Field label="Loại áo"><NativeSelect {...bind('shirtType')}>{Object.entries(SHIRT_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
        <Field label="Giá bán (₫)" hint="Bội số của 1.000, ví dụ 450000." error={errors.price}><Input {...bind('price')} type="number" inputMode="numeric" min="0" max={MAX_PRICE} step={VND_INPUT_STEP} required /></Field>
        <Field label="Đơn vị" error={errors.unit}><Input {...bind('unit')} list="product-units" maxLength={30} required /></Field>
        <datalist id="product-units">{UNITS.map((unit) => <option key={unit} value={unit} />)}</datalist>
        <Field label="Mô tả" optional className="sm:col-span-2"><Textarea {...bind('description')} rows={4} maxLength={2000} /></Field>
      </div>
      <Section title="Kích cỡ và tồn kho">{product ? <VariantManager productId={product.id} initialVariants={initialVariants} onChanged={onVariantsChanged} /> : <VariantDrafts variants={variants} onChange={(next) => { setVariants(next); onDirty(); }} />}</Section>
      <Section title="Ảnh"><ImageManager productId={product?.id} value={media} onChange={(next) => { setMedia(next); onDirty(); }} /></Section>
      {/* Chỉ áo mới thử được. Loại sản phẩm không phải áo thì ẩn mục này. */}
      {SHIRT_TYPE_LABELS[draft.shirtType] && <Section title="Ảnh thử áo"><TryOnManager value={tryOn} onChange={(next) => { setTryOn(next); onDirty(); }} /></Section>}
      {formError && <Alert>{formError}</Alert>}
    </form>
  );
}

/** Thêm sản phẩm (productId rỗng) hoặc sửa sản phẩm. onClose(true) nếu dữ liệu trên máy chủ đã đổi. */
export default function ProductEditor({ productId, catalog, onClose, onSaved }) {
  const { data, error, reload } = useLoad(productId || null, () => getAdminProduct(productId));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [variantsChanged, setVariantsChanged] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const ready = !productId || Boolean(data);

  async function requestClose() {
    if (saving) return;
    if (dirty && !(await confirm({ title: 'Bỏ các thay đổi?', description: 'Những gì bạn vừa nhập chưa được lưu.', confirmLabel: 'Bỏ thay đổi' }))) return;
    onClose(variantsChanged);
  }
  const warnBeforeUnload = useEffectEvent((event) => { if (dirty) event.preventDefault(); });
  useEffect(() => {
    const handler = (event) => warnBeforeUnload(event);
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) requestClose(); }}>
      <DialogContent size="lg" locked={saving} title={productId ? 'Sửa sản phẩm' : 'Thêm sản phẩm'} description={data ? data.product.productCode : undefined} footer={<>
        <Button variant="outline" disabled={saving} onClick={requestClose}>Đóng</Button>
        <Button type="submit" form="product-form" disabled={saving || !ready}>{saving ? 'Đang lưu…' : productId ? 'Lưu sản phẩm' : 'Thêm sản phẩm'}</Button>
      </>}>
        {error ? <ErrorState title="Không tải được sản phẩm" message={error} onRetry={reload} />
          : ready ? <ProductForm formId="product-form" product={data?.product} variants={data?.variants || []} images={data?.images || []} catalog={catalog} onVariantsChanged={() => setVariantsChanged(true)} onDirty={() => setDirty(true)} onSaving={setSaving} onSaved={onSaved} />
            : <PanelSkeleton label="Đang tải sản phẩm…" />}
        {confirmDialog}
      </DialogContent>
    </Dialog>
  );
}
