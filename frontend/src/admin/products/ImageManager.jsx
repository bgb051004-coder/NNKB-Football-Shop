import { useRef, useState } from 'react';
import { ImagePlusIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { ListSkeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import LocalImage from '../../components/LocalImage';
import { useLoad } from '../../hooks/use-load';
import { getAdminProductImageHistory, resolveApiAssetUrl, retryAdminProductImageEmbedding } from '../../services/api';
import { formatDate } from '../../utils/format';
import { toUploadImage } from '../../utils/upload-image';

const MAX_IMAGES = 10;
const EMBEDDING_STATUS = {
  PENDING: { label: 'Chờ xử lý', tone: 'neutral' },
  PROCESSING: { label: 'Đang xử lý', tone: 'info' },
  SUCCESS: { label: 'Tìm được bằng ảnh', tone: 'success' },
  FAILED: { label: 'Xử lý lỗi', tone: 'destructive' },
};
const EMBEDDING_SOURCE = { IMAGE_CREATED: 'Tải ảnh lên', IMAGE_REPLACED: 'Thay ảnh', ADMIN_RETRY: 'Thử lại' };

function ImageHistory({ productId, image, onClose }) {
  const { data, error, reload } = useLoad(image.id, (signal) => getAdminProductImageHistory(productId, image.id, { page: 1, limit: 10 }, { signal }));
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent title="Lịch sử xử lý ảnh" description="Mỗi ảnh được AI xử lý một lần để khách tìm được bằng ảnh.">
        {error ? <ErrorState title="Không tải được lịch sử" message={error} onRetry={reload} />
          : !data ? <ListSkeleton rows={2} label="Đang tải lịch sử…" />
            : !data.items.length ? <EmptyState title="Ảnh này chưa được xử lý lần nào" />
              : <ul className="mb-4 border-t">{data.items.map((entry) => <li key={entry.id} className="flex flex-col gap-1 border-b py-3 text-sm"><span className="flex flex-wrap justify-between gap-2"><Badge tone={EMBEDDING_STATUS[entry.status]?.tone}>{EMBEDDING_STATUS[entry.status]?.label || entry.status}</Badge><span>{EMBEDDING_SOURCE[entry.source] || entry.source}</span></span><span className="text-muted-foreground">Bắt đầu {formatDate(entry.startedAt)}, xong {formatDate(entry.completedAt)}</span>{entry.errorMessage && <span className="text-destructive">{entry.errorMessage}</span>}</li>)}</ul>}
      </DialogContent>
    </Dialog>
  );
}

function ImageCard({ removed = false, isPrimary, primaryDisabled, onPrimary, picture, note, actions }) {
  return (
    <li className="flex min-w-0 flex-col gap-2 border p-2">
      <div className={cn('aspect-4/5 bg-muted', removed && 'opacity-30')}>{picture}</div>
      <div className="min-h-5 truncate text-sm">{removed ? 'Sẽ xóa khi lưu' : note}</div>
      <Choice name="product-primary-image" checked={isPrimary} disabled={primaryDisabled} onChange={onPrimary} className="h-8 items-center justify-center text-sm">{isPrimary ? 'Ảnh chính' : 'Đặt làm ảnh chính'}</Choice>
      <div className="flex flex-wrap gap-1">{actions}</div>
    </li>
  );
}

/**
 * Ảnh của sản phẩm. Thêm, xóa và đổi ảnh chính chỉ có hiệu lực khi lưu sản phẩm.
 * value: { existing, files: { clientId, file }[], removedIds, primaryId }. onChange nhận giá trị mới hoặc hàm (giá trị hiện tại) => giá trị mới.
 */
export default function ImageManager({ productId, value, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [retryingId, setRetryingId] = useState('');
  const [historyImage, setHistoryImage] = useState(null);
  const { existing, files, removedIds, primaryId } = value;
  const kept = existing.filter((image) => !removedIds.includes(image.id));
  const total = kept.length + files.length;

  async function addFiles(event) {
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    if (!picked.length) return;
    const room = MAX_IMAGES - total;
    const chosen = picked.slice(0, room);
    setAdding(true);
    setError('');
    const results = await Promise.allSettled(chosen.map(toUploadImage));
    setAdding(false);
    const failed = chosen.filter((_, index) => results[index].status === 'rejected').map((file) => file.name);
    setError([
      failed.length ? `Không đọc được ${failed.join(', ')}. Hãy đổi sang ảnh JPG hoặc PNG.` : '',
      picked.length > room ? `Mỗi sản phẩm có tối đa ${MAX_IMAGES} ảnh nên đã bỏ bớt ${picked.length - room} ảnh cuối.` : '',
    ].filter(Boolean).join(' '));
    const added = results.filter(({ status }) => status === 'fulfilled').map(({ value: file }, index) => ({ file, clientId: `upload-${Date.now()}-${files.length}-${index}` }));
    if (added.length) onChange((current) => ({ ...current, files: [...current.files, ...added], primaryId: current.primaryId || added[0].clientId }));
  }
  function toggleRemoved(image) {
    const removing = !removedIds.includes(image.id);
    const nextRemoved = removing ? [...removedIds, image.id] : removedIds.filter((id) => id !== image.id);
    // Ảnh chưa xử lý xong thì backend chưa cho làm ảnh chính, nên ưu tiên ảnh đã xong.
    const left = existing.filter((item) => !nextRemoved.includes(item.id));
    const fallback = (left.find((item) => item.embeddingStatus === 'SUCCESS') || left[0])?.id || files[0]?.clientId || '';
    onChange({ ...value, removedIds: nextRemoved, primaryId: !primaryId || (removing && primaryId === image.id) ? fallback : primaryId });
  }
  function removeFile(clientId) {
    const nextFiles = files.filter((item) => item.clientId !== clientId);
    onChange({ ...value, files: nextFiles, primaryId: primaryId === clientId ? nextFiles[0]?.clientId || kept[0]?.id || '' : primaryId });
  }
  async function retry(image) {
    setRetryingId(image.id);
    setError('');
    try {
      await retryAdminProductImageEmbedding(productId, image.id);
      onChange({ ...value, existing: existing.map((item) => item.id === image.id ? { ...item, embeddingStatus: 'PROCESSING' } : item) });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRetryingId('');
    }
  }

  const small = 'h-8 px-2 font-normal';
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">Tối đa {MAX_IMAGES} ảnh. Nhận JPG, PNG, WebP; ảnh khác loại hoặc quá 10 MB được tự đổi lại.</p>
      {error && <Alert>{error}</Alert>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {existing.map((image) => {
          const removed = removedIds.includes(image.id);
          const status = EMBEDDING_STATUS[image.embeddingStatus] || { label: image.embeddingStatus };
          return <ImageCard key={image.id} removed={removed} isPrimary={primaryId === image.id} primaryDisabled={removed} onPrimary={() => onChange({ ...value, primaryId: image.id })} picture={<img src={resolveApiAssetUrl(image.imageUrl)} alt="Ảnh sản phẩm đang dùng" className="size-full object-cover" />} note={<Badge tone={image.pendingReplacement ? 'info' : status.tone}>{image.pendingReplacement ? 'Đang thay ảnh' : status.label}</Badge>} actions={<>
            <Button variant="ghost" className={small} onClick={() => toggleRemoved(image)}>{removed ? 'Giữ lại' : 'Xóa'}</Button>
            <Button variant="ghost" className={small} onClick={() => setHistoryImage(image)}>Lịch sử</Button>
            {image.embeddingStatus === 'FAILED' && !image.pendingReplacement && <Button variant="ghost" className={small} disabled={retryingId === image.id} onClick={() => retry(image)}>Thử lại</Button>}
          </>} />;
        })}
        {files.map((item) => <ImageCard key={item.clientId} isPrimary={primaryId === item.clientId} onPrimary={() => onChange({ ...value, primaryId: item.clientId })} picture={<LocalImage file={item.file} alt={'Ảnh mới ' + item.file.name} className="size-full object-cover" />} note={'Ảnh mới, ' + (item.file.size / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB'} actions={<Button variant="ghost" className={small} onClick={() => removeFile(item.clientId)}>Bỏ ảnh</Button>} />)}
        {total < MAX_IMAGES && <li><button type="button" disabled={adding} onClick={() => inputRef.current?.click()} className="flex size-full min-h-40 flex-col items-center justify-center gap-2 border border-dashed border-input text-sm font-semibold transition-colors hover:border-foreground hover:bg-muted"><ImagePlusIcon className="size-6" strokeWidth={1.25} aria-hidden="true" />{adding ? 'Đang xử lý ảnh…' : 'Thêm ảnh'}</button></li>}
      </ul>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden aria-label="Chọn ảnh sản phẩm" onChange={addFiles} />
      {historyImage && <ImageHistory productId={productId} image={historyImage} onClose={() => setHistoryImage(null)} />}
    </div>
  );
}
