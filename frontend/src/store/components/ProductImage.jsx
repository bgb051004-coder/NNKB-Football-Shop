import { useState } from 'react';
import { cn } from '@/lib/utils';
import { resolveApiAssetUrl } from '../../services/api';
import ShirtArt from './ShirtArt';

/** Khung ảnh sản phẩm 4:5. Chưa có ảnh hoặc ảnh hỏng thì hiện áo vẽ có tên đội. */
export default function ProductImage({ src, team, alt = '', eager = false, className, imageClassName }) {
  const [failedSrc, setFailedSrc] = useState('');
  const url = src ? resolveApiAssetUrl(src) : '';
  return (
    <span className={cn('relative block aspect-4/5 overflow-hidden bg-muted in-data-[surface=muted]:bg-background', className)}>
      {url && url !== failedSrc
        ? <img src={url} alt={alt} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedSrc(url)} className={cn('size-full object-cover', imageClassName)} />
        : <ShirtArt team={team} className="size-full p-[14%]" />}
    </span>
  );
}
