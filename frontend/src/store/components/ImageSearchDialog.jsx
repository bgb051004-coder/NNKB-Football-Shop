import { useRef, useState } from 'react';
import { ImageUpIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import LocalImage from '../../components/LocalImage';
import { searchPublicProductsByImage } from '../../services/api';
import { toUploadImage } from '../../utils/upload-image';

/** Các lỗi này backend trả câu tiếng Anh, không kèm mã. */
const STATUS_MESSAGES = {
  429: 'Bạn tìm hơi nhanh. Hãy đợi khoảng một phút rồi thử lại.',
  500: 'Tìm bằng ảnh đang tạm ngừng. Hãy thử lại sau.',
  504: 'Tìm bằng ảnh mất quá nhiều thời gian. Hãy thử lại.',
};

/** Chọn một ảnh rồi tìm áo giống nhất. onResult nhận { products, file }. */
export default function ImageSearchDialog({ open, onClose, onResult }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pickFile(event) {
    const next = event.target.files?.[0];
    event.target.value = '';
    if (!next) return;
    try {
      const ready = await toUploadImage(next);
      setError('');
      setFile(ready);
    } catch {
      setError('Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG khác.');
    }
  }

  async function search() {
    setBusy(true);
    setError('');
    try {
      const result = await searchPublicProductsByImage(file);
      onResult({ products: Array.isArray(result.products) ? result.products : [], file });
    } catch (requestError) {
      setError(STATUS_MESSAGES[requestError.status] || requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent title="Tìm bằng ảnh" description="Ảnh chụp rõ chiếc áo, áo nằm giữa khung hình cho kết quả tốt nhất." locked={busy} footer={<>
        {file && <Button variant="outline" size="lg" disabled={busy} onClick={() => inputRef.current?.click()}>Chọn ảnh khác</Button>}
        <Button size="lg" disabled={!file || busy} onClick={search}>{busy ? 'Đang tìm…' : 'Tìm áo giống ảnh'}</Button>
      </>}>
        <input ref={inputRef} type="file" accept="image/*" hidden aria-label="Ảnh để tìm áo" onChange={pickFile} />
        {file
          ? <LocalImage file={file} alt="Ảnh bạn vừa chọn" className="mx-auto max-h-80 w-full bg-muted object-contain" />
          : <button type="button" onClick={() => inputRef.current?.click()} className="flex h-64 w-full flex-col items-center justify-center gap-3 border border-dashed border-input bg-muted transition-colors hover:border-foreground"><ImageUpIcon className="size-8" strokeWidth={1.25} aria-hidden="true" /><span className="font-semibold">Chọn hoặc chụp ảnh</span></button>}
        {busy && <p role="status" className="pt-4 text-sm text-muted-foreground">Đang so ảnh với áo trong cửa hàng, có thể mất tới 30 giây.</p>}
        {error && <Alert className="mt-4">{error}</Alert>}
      </DialogContent>
    </Dialog>
  );
}
