import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { updateCustomerProfile } from '../../services/api';
import { nameError, phoneError } from '../../utils/validation';

/** Cửa sổ sửa họ tên và số điện thoại. Email dùng để đăng nhập nên chỉ xem. */
export default function ProfileDialog({ profile, onClose, onSaved }) {
  const [values, setValues] = useState({ fullName: profile.fullName || '', phone: profile.phone || '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const bind = (name) => ({ name, value: values[name], onChange: (event) => { const { value } = event.target; setValues((current) => ({ ...current, [name]: value })); setErrors((current) => ({ ...current, [name]: '' })); } });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = { fullName: nameError(values.fullName), phone: phoneError(values.phone) };
    setErrors(nextErrors);
    const firstInvalid = ['fullName', 'phone'].find((name) => nextErrors[name]);
    if (firstInvalid) { form.elements[firstInvalid].focus(); return; }
    setSaving(true);
    setFormError('');
    try {
      const result = await updateCustomerProfile({ fullName: values.fullName.trim(), phone: values.phone.trim() || null });
      onSaved(result.customer);
    } catch (error) {
      setFormError(error.message);
      setSaving(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent title="Sửa thông tin liên hệ" locked={saving}>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 pb-4">
          {formError && <Alert>{formError}</Alert>}
          <Field inset label="Họ và tên" error={errors.fullName}><Input {...bind('fullName')} maxLength={100} autoComplete="name" required /></Field>
          <Field inset label="Số điện thoại" optional error={errors.phone}><Input {...bind('phone')} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel" /></Field>
          <Field inset label="Email" hint="Email dùng để đăng nhập nên không đổi được."><Input value={profile.email} disabled /></Field>
          <div className="flex flex-row-reverse flex-wrap gap-3"><Button type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</Button><Button variant="outline" disabled={saving} onClick={onClose}>Không lưu</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
