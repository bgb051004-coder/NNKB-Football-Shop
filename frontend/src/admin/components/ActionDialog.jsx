import { useId, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';

/**
 * Xác nhận một thao tác, có thể kèm lý do bắt buộc. Lỗi hiện ngay trong hộp thoại.
 * onSubmit(reason) trả về promise; xong thì nơi gọi tự đóng.
 */
export default function ActionDialog({ title, description, confirmLabel, destructive = false, reasonLabel, maxReason, onSubmit, onClose }) {
  const formId = useId();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (reasonLabel && !reason.trim()) { setReasonError('Hãy nhập lý do.'); return; }
    setSaving(true);
    setError('');
    try {
      await onSubmit(reason.trim());
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent size="sm" locked={saving} title={title} description={description} footer={<>
        <Button variant="outline" disabled={saving} onClick={onClose}>Không</Button>
        <Button type="submit" form={formId} variant={destructive ? 'destructive' : 'default'} disabled={saving}>{saving ? 'Đang lưu…' : confirmLabel}</Button>
      </>}>
        <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {reasonLabel && <Field label={reasonLabel} error={reasonError}><Textarea value={reason} maxLength={maxReason} required onChange={(event) => { setReason(event.target.value); setReasonError(''); }} /></Field>}
          {error && <Alert>{error}</Alert>}
        </form>
      </DialogContent>
    </Dialog>
  );
}
