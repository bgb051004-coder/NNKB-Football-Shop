import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Combobox } from '@/components/ui/combobox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useLoad } from '../../hooks/use-load';
import { createCustomerAddress, updateCustomerAddress } from '../../services/api';
import { nameError, phoneError, requiredError } from '../../utils/validation';

const FIELDS = ['recipientName', 'recipientPhone', 'province', 'ward', 'detailAddress'];
/** 34 tỉnh thành và phường/xã sau 01/07/2025. Chỉ tải khi mở form. */
const loadProvinces = async () => (await import('../../data/vn-provinces.json')).default;
const wardShortName = (ward) => ward.replace(/^(Phường|Xã|Đặc khu) /, '');

/**
 * Thêm hoặc sửa địa chỉ nhận hàng. address có id là sửa, không có là thêm mới.
 * inDialog: nằm trong cửa sổ đã có tiêu đề nên bỏ khung và tiêu đề riêng.
 */
export default function AddressForm({ address = {}, onSaved, onCancel, inDialog = false, onBusyChange }) {
  const [values, setValues] = useState(() => ({ ...Object.fromEntries(FIELDS.map((name) => [name, address[name] || ''])), isDefault: Boolean(address.isDefault) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Không tải được danh sách thì quay về ô gõ tay để khách vẫn đặt được hàng.
  const { data: provinces, error: listError } = useLoad('provinces', loadProvinces);
  const wards = provinces?.find((province) => province.name === values.province)?.wards || [];
  const choose = (changes) => { setValues((current) => ({ ...current, ...changes })); setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(changes).map((name) => [name, ''])) })); };

  const setBusy = (busy) => { setSaving(busy); onBusyChange?.(busy); };
  const bind = (name) => ({ name, controlSize: 'lg', value: values[name], onChange: (event) => { setValues((current) => ({ ...current, [name]: event.target.value })); setErrors((current) => ({ ...current, [name]: '' })); } });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = {
      recipientName: nameError(values.recipientName),
      recipientPhone: phoneError(values.recipientPhone, { required: true }),
      province: requiredError(provinces && !wards.length ? '' : values.province, 'Hãy chọn tỉnh hoặc thành phố trong danh sách.'),
      ward: requiredError(provinces && !wards.includes(values.ward) ? '' : values.ward, 'Hãy chọn phường hoặc xã trong danh sách.'),
      detailAddress: requiredError(values.detailAddress, 'Hãy nhập số nhà, tên đường.'),
    };
    setErrors(nextErrors);
    const firstInvalid = FIELDS.find((name) => nextErrors[name]);
    if (firstInvalid) { form.elements[firstInvalid].focus(); return; }
    setBusy(true);
    setFormError('');
    try {
      const body = { ...Object.fromEntries(FIELDS.map((name) => [name, values[name].trim()])), isDefault: values.isDefault };
      const result = address.id ? await updateCustomerAddress(address.id, body) : await createCustomerAddress(body);
      await onSaved(result?.address);
    } catch (error) {
      setFormError(error.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn('flex flex-col', inDialog ? 'gap-4 pb-4' : 'gap-6 border p-4 sm:p-6')}>
      {!inDialog && <h3 className="text-lg">{address.id ? 'Sửa địa chỉ' : 'Địa chỉ mới'}</h3>}
      {formError && <Alert>{formError}</Alert>}
      <div className={cn('grid sm:grid-cols-2', inDialog ? 'gap-4' : 'gap-6')}>
        <Field inset={inDialog} label="Người nhận" error={errors.recipientName}><Input {...bind('recipientName')} autoComplete="name" maxLength={100} required /></Field>
        <Field inset={inDialog} label="Số điện thoại" error={errors.recipientPhone}><Input {...bind('recipientPhone')} type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} required /></Field>
        <Field inset={inDialog} label="Tỉnh / thành phố" error={errors.province}>{listError
          ? <Input {...bind('province')} autoComplete="address-level1" maxLength={100} required />
          : <Combobox {...bind('province')} options={provinces?.map((province) => province.name) || []} onChange={(province) => choose({ province, ward: '' })} placeholder="Chọn tỉnh / thành phố" emptyText={provinces ? 'Không có tỉnh nào khớp.' : 'Đang tải danh sách…'} required />}</Field>
        <Field inset={inDialog} label="Phường / xã" error={errors.ward}>{listError
          ? <Input {...bind('ward')} autoComplete="address-level2" maxLength={100} required />
          : <Combobox {...bind('ward')} options={wards} shortName={wardShortName} onChange={(ward) => choose({ ward })} disabled={!wards.length} placeholder={wards.length ? 'Chọn phường / xã' : 'Chọn tỉnh trước'} emptyText="Không có phường, xã nào khớp." required />}</Field>
        <Field inset={inDialog} label="Số nhà, tên đường" error={errors.detailAddress} className="sm:col-span-2"><Input {...bind('detailAddress')} autoComplete="street-address" maxLength={255} required /></Field>
      </div>
      <Checkbox label="Đặt làm địa chỉ mặc định" checked={values.isDefault} onChange={(event) => setValues((current) => ({ ...current, isDefault: event.target.checked }))} />
      <div className={cn('flex flex-wrap gap-3', inDialog && 'flex-row-reverse')}><Button type="submit" size={inDialog ? 'default' : 'lg'} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu địa chỉ'}</Button>{onCancel && <Button variant="outline" size={inDialog ? 'default' : 'lg'} disabled={saving} onClick={onCancel}>Không lưu</Button>}</div>
    </form>
  );
}
