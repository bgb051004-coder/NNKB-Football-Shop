import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import AddressForm from './AddressForm';

/** Cửa sổ thêm hoặc sửa một địa chỉ. */
export default function AddressDialog({ address, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent title={address.id ? 'Sửa địa chỉ' : 'Thêm địa chỉ'} locked={busy}><AddressForm inDialog address={address} onBusyChange={setBusy} onCancel={onClose} onSaved={onSaved} /></DialogContent>
    </Dialog>
  );
}
