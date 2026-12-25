import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ListSkeleton } from '@/components/ui/skeleton';
import AnnouncementBar from '../components/AnnouncementBar';
import { useLoad } from '../hooks/use-load';
import { getAdminAnnouncement, updateAdminAnnouncement } from '../services/api';

const MAX_LENGTH = 120;

function AnnouncementFields({ announcement, onChanged }) {
  const [enabled, setEnabled] = useState(announcement.enabled);
  const [text, setText] = useState(announcement.text);
  const [textError, setTextError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (enabled && !text.trim()) { setTextError('Hãy nhập chữ trước khi bật dải.'); return; }
    setSaving(true);
    setFormError('');
    try {
      const result = await updateAdminAnnouncement({ enabled, text: text.trim() });
      toast.success(!result.changed ? 'Không có gì thay đổi.' : result.announcement.enabled ? 'Dải thông báo đang hiện ở cửa hàng.' : 'Đã lưu. Dải thông báo đang tắt.');
      onChanged(result.announcement);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col items-start gap-4">
      <Checkbox label="Hiện dải thông báo ở cửa hàng" checked={enabled} onChange={(event) => { setEnabled(event.target.checked); setTextError(''); }} />
      <Field label="Chữ trên dải" hint={`Tối đa ${MAX_LENGTH} ký tự. Tắt dải thì chữ vẫn được giữ lại.`} error={textError} className="w-full"><Input value={text} maxLength={MAX_LENGTH} placeholder="Ví dụ: Miễn phí giao hàng cuối tuần này" onChange={(event) => { setText(event.target.value); setTextError(''); }} /></Field>
      {text.trim() && <div className="flex w-full flex-col gap-2"><p className="text-sm text-muted-foreground">Xem trước</p><AnnouncementBar text={text} /></div>}
      {formError && <Alert className="w-full">{formError}</Alert>}
      <Button type="submit" variant="outline" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu dải thông báo'}</Button>
    </form>
  );
}

/** Bật, tắt và ghi chữ cho dải trên cùng của cửa hàng. Lưu riêng với các cài đặt khác. */
export default function AnnouncementForm() {
  const { data, error, reload, setData } = useLoad('announcement', (signal) => getAdminAnnouncement({ signal }));
  if (error) return <ErrorState title="Không tải được dải thông báo" message={error} onRetry={reload} />;
  if (!data) return <ListSkeleton rows={2} label="Đang tải dải thông báo…" className="w-full" />;
  return <AnnouncementFields key={JSON.stringify(data.announcement)} announcement={data.announcement} onChanged={(announcement) => setData({ announcement })} />;
}
