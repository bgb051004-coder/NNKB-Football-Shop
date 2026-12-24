import { useCallback, useState } from 'react';
import { Button } from './button';
import { Dialog, DialogContent } from './dialog';

/**
 * Hỏi lại trước khi làm việc khó hoàn tác.
 * const [confirm, confirmDialog] = useConfirm();
 * if (!(await confirm({ title, description, confirmLabel }))) return;
 */
export function useConfirm() {
  const [request, setRequest] = useState(null);
  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);
  function answer(value) {
    request?.resolve(value);
    setRequest(null);
  }
  const dialog = (
    <Dialog open={Boolean(request)} onOpenChange={(open) => { if (!open) answer(false); }}>
      {request && (
        <DialogContent role="alertdialog" size="sm" title={request.title} description={request.description} footer={<>
          <Button variant="outline" onClick={() => answer(false)}>Không</Button>
          <Button variant={request.destructive === false ? 'default' : 'destructive'} onClick={() => answer(true)}>{request.confirmLabel}</Button>
        </>} />
      )}
    </Dialog>
  );
  return [confirm, dialog];
}
