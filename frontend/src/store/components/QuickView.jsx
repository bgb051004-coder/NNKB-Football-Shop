import { useState } from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Price } from '@/components/ui/price';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { useLoad } from '../../hooks/use-load';
import { getPublicProductById } from '../../services/api';
import BuyBox from './BuyBox';
import NewTag from './NewTag';
import ProductImage from './ProductImage';

function Pictures({ product, images }) {
  const [index, setIndex] = useState(0);
  const current = images[index] || images[0];
  return (
    <div className="flex min-w-0 gap-3 max-sm:flex-col-reverse">
      {images.length > 1 && (
        <div role="group" aria-label="Ảnh sản phẩm" className="flex shrink-0 gap-2 overflow-auto p-0.5 [scrollbar-width:none] sm:max-h-[28rem] sm:flex-col">
          {images.map((image, position) => <button key={image.id} type="button" aria-label={`Ảnh ${position + 1} trên ${images.length}`} aria-pressed={position === index} onClick={() => setIndex(position)} className={cn('w-16 shrink-0 border', position === index ? 'border-foreground' : 'border-border')}><ProductImage src={image.imageUrl} /></button>)}
        </div>
      )}
      <Link to={'/products/' + product.id} aria-label={'Xem chi tiết ' + product.name} className="relative block min-w-0 flex-1"><ProductImage src={current?.imageUrl} team={product.team?.name} className="max-sm:aspect-square" /><NewTag createdAt={product.createdAt} /></Link>
    </div>
  );
}

/** Xem nhanh một áo: các ảnh, giá, chọn cỡ, số lượng. Bấm vào ảnh hoặc "Xem chi tiết" thì sang trang sản phẩm. */
export default function QuickView({ product, onClose }) {
  // Danh sách chỉ có ảnh chính; các ảnh còn lại tải thêm, chưa có thì vẫn dùng được khung này.
  const { data } = useLoad(product.id, async (signal) => { const result = await getPublicProductById(product.id, { signal }); return result.product || result; });
  const loaded = data?.images?.length ? data.images : product.primaryImage ? [product.primaryImage] : [];
  const images = [...loaded].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)));
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent size="xl" title={product.name} hideTitle>
        <div className="grid gap-6 pt-4 pb-6 sm:grid-cols-2 sm:gap-8 sm:pt-6">
          <Pictures product={product} images={images} />
          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-col gap-1 sm:pr-10"><p aria-hidden="true" className="text-2xl font-semibold wrap-anywhere">{product.name}</p>{product.team && <p className="text-muted-foreground">{product.team.name}</p>}<Price value={product.price} className="mt-3 text-xl" /></div>
            <BuyBox product={product} onAdded={onClose} />
            <TextLink to={'/products/' + product.id} className="inline-flex items-center gap-2 self-start font-semibold">Xem chi tiết<ArrowRightIcon className="size-4" aria-hidden="true" /></TextLink>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
