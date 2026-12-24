import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { createCustomerAddress, updateCustomerAddress } from '../../services/api';
import { nameError, phoneError, requiredError } from '../../utils/validation';

const FIELDS = ['recipientName', 'recipientPhone', 'province', 'ward', 'detailAddress'];

/** Thêm hoặc sửa địa chỉ nhận hàng. address có id là sửa, không có là thêm mới. */
export default function AddressForm({ address = {}, onSaved, onCancel }) {
  const [values, setValues] = useState(() => ({ ...Object.fromEntries(FIELDS.map((name) => [name, address[name] || ''])), isDefault: Boolean(address.isDefault) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const bind = (name) => ({ name, controlSize: 'lg', value: values[name], onChange: (event) => { setValues((current) => ({ ...current, [name]: event.target.value })); setErrors((current) => ({ ...current, [name]: '' })); } });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = {
      recipientName: nameError(values.recipientName),
      recipientPhone: phoneError(values.recipientPhone, { required: true }),
      province: requiredError(values.province, 'Hãy nhập tỉnh hoặc thành phố.'),
      ward: requiredError(values.ward, 'Hãy nhập phường hoặc xã.'),
      detailAddress: requiredError(values.detailAddress, 'Hãy nhập số nhà, tên đường.'),
    };
    setErrors(nextErrors);
    const firstInvalid = FIELDS.find((name) => nextErrors[name]);
    if (firstInvalid) { form.elements[firstInvalid].focus(); return; }
    setSaving(true);
    setFormError('');
    try {
      const body = { ...Object.fromEntries(FIELDS.map((name) => [name, values[name].trim()])), isDefault: values.isDefault };
      const result = address.id ? await updateCustomerAddress(address.id, body) : await createCustomerAddress(body);
      await onSaved(result?.address);
    } catch (error) {
      setFormError(error.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6 border p-4 sm:p-6">
      <h3 className="text-lg">{address.id ? 'Sửa địa chỉ' : 'Địa chỉ mới'}</h3>
      {formError && <Alert>{formError}</Alert>}
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Người nhận" error={errors.recipientName}><Input {...bind('recipientName')} autoComplete="name" maxLength={100} required /></Field>
        <Field label="Số điện thoại" error={errors.recipientPhone}><Input {...bind('recipientPhone')} type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} required /></Field>
        <Field label="Tỉnh / thành phố" error={errors.province}><Input {...bind('province')} autoComplete="address-level1" maxLength={100} required /></Field>
        <Field label="Phường / xã" error={errors.ward}><Input {...bind('ward')} autoComplete="address-level2" maxLength={100} required /></Field>
        <Field label="Số nhà, tên đường" error={errors.detailAddress} className="sm:col-span-2"><Input {...bind('detailAddress')} autoComplete="street-address" maxLength={255} required /></Field>
      </div>
      <Checkbox label="Đặt làm địa chỉ mặc định" checked={values.isDefault} onChange={(event) => setValues((current) => ({ ...current, isDefault: event.target.checked }))} />
      <div className="flex flex-wrap gap-3"><Button type="submit" size="lg" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu địa chỉ'}</Button>{onCancel && <Button variant="outline" size="lg" disabled={saving} onClick={onCancel}>Không lưu</Button>}</div>
    </form>
  );
}
