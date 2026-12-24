import { useEffect, useRef, useState } from 'react';
import { ImageUpIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { searchPublicProductsByImage } from '../../services/api';

const MAX_BYTES = 10 * 1024 * 1024;

/** Chọn một ảnh rồi tìm áo giống nhất. onResult nhận { products, preview }. */
export default function ImageSearchDialog({ open, onClose, onResult }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pickFile(event) {
    const next = event.target.files?.[0];
    event.target.value = '';
    if (!next) return;
    if (!['image/jpeg', 'image/png'].includes(next.type)) { setError('Chỉ nhận ảnh JPG hoặc PNG.'); return; }
    if (next.size > MAX_BYTES) { setError('Ảnh vượt quá 10 MB.'); return; }
    setError('');
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  async function search() {
    setBusy(true);
    setError('');
    try {
      const result = await searchPublicProductsByImage(file);
      onResult({ products: Array.isArray(result.products) ? result.products : [], preview });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent title="Tìm bằng ảnh" description="Ảnh JPG hoặc PNG, tối đa 10 MB. Ảnh chụp rõ chiếc áo cho kết quả tốt nhất." locked={busy} footer={<>
        {file && <Button variant="outline" size="lg" disabled={busy} onClick={() => inputRef.current?.click()}>Chọn ảnh khác</Button>}
        <Button size="lg" disabled={!file || busy} onClick={search}>{busy ? 'Đang tìm…' : 'Tìm áo giống ảnh'}</Button>
      </>}>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png" hidden aria-label="Ảnh để tìm áo" onChange={pickFile} />
        {preview
          ? <img src={preview} alt="Ảnh bạn vừa chọn" className="mx-auto max-h-80 w-full bg-muted object-contain" />
          : <button type="button" onClick={() => inputRef.current?.click()} className="flex h-64 w-full flex-col items-center justify-center gap-3 border border-dashed border-input bg-muted transition-colors hover:border-foreground"><ImageUpIcon className="size-8" strokeWidth={1.25} aria-hidden="true" /><span className="font-semibold">Chọn hoặc chụp ảnh</span></button>}
        {busy && <p role="status" className="pt-4 text-sm text-muted-foreground">Đang so ảnh với áo trong cửa hàng, có thể mất tới 30 giây.</p>}
        {error && <Alert className="mt-4">{error}</Alert>}
      </DialogContent>
    </Dialog>
  );
}
