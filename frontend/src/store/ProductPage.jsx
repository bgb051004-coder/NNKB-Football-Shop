import { Suspense, lazy, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, ShirtIcon, TruckIcon, Undo2Icon, WalletIcon } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { LoadingRegion, Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { useLoad } from '../hooks/use-load';
import { getPublicCheckoutConfig, getPublicProductById, listPublicProducts } from '../services/api';
import { SHIRT_TYPE_LABELS } from '../utils/format';
import { PAYMENT_METHOD_LABELS } from '../utils/labels';
import BuyBox from './components/BuyBox';
import ProductImage from './components/ProductImage';
import { ProductGrid } from './components/ProductGrid';
import SizeTable from './components/SizeTable';
import { canTryOn } from './try-on/support';

const TryOnDialog = lazy(() => import('./try-on/TryOnDialog'));

function TryOnButton({ product }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><ShirtIcon aria-hidden="true" />Thử áo trên bạn</Button>
    {open && <Suspense fallback={null}><TryOnDialog product={product} onClose={() => setOpen(false)} /></Suspense>}
  </>;
}

// Màn hình lớn: khung ảnh cao vừa một màn hình để thấy cả áo lẫn nút mua.
const FRAME = 'aspect-square lg:aspect-auto lg:h-[min(44rem,calc(100svh-11rem))] lg:min-h-[28rem]';

/** Ảnh lớn vuốt ngang được, ảnh nhỏ để chọn. Ảnh luôn hiện trọn chiếc áo, không cắt. */
function Gallery({ product }) {
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const primary = product.images?.length ? product.images : product.primaryImage ? [product.primaryImage] : [];
  const images = [...primary].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)));
  const many = images.length > 1;
  const tryOn = product.tryOn && canTryOn();
  const slides = images.length ? images : [{ id: 'none' }];

  function handleScroll(event) {
    const { scrollLeft, clientWidth } = event.currentTarget;
    setIndex(Math.round(scrollLeft / Math.max(1, clientWidth)));
  }
  const show = (next) => listRef.current.scrollTo({ left: next * listRef.current.clientWidth, behavior: 'smooth' });
  return (
    <div className={cn('flex flex-col gap-3', many && 'lg:grid lg:grid-cols-[5rem_minmax(0,1fr)]')}>
      <div className="relative min-w-0 lg:order-2">
        <ul ref={listRef} role="list" aria-label="Ảnh sản phẩm" onScroll={handleScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
          {slides.map((image, position) => <li key={image.id || image.imageUrl} className="w-full shrink-0 snap-start"><ProductImage src={image.imageUrl} team={product.team?.name} alt={many ? `${product.name}, ảnh ${position + 1} trên ${images.length}` : product.name} eager={position === 0} className={FRAME} imageClassName="object-contain p-[4%]" /></li>)}
        </ul>
        {(tryOn || many) && <div className="flex items-center justify-between gap-3 pt-3 lg:absolute lg:inset-x-4 lg:bottom-4 lg:pt-0">
          {tryOn && <TryOnButton product={product} />}
          {many && <div className="ml-auto flex gap-1">
            <Button variant="outline" size="icon" aria-label="Ảnh trước" disabled={index === 0} onClick={() => show(index - 1)}><ChevronLeftIcon aria-hidden="true" /></Button>
            <Button variant="outline" size="icon" aria-label="Ảnh sau" disabled={index === images.length - 1} onClick={() => show(index + 1)}><ChevronRightIcon aria-hidden="true" /></Button>
          </div>}
        </div>}
      </div>
      {many && <div role="group" aria-label="Chọn ảnh" className="flex gap-2 overflow-auto p-0.5 [scrollbar-width:none] lg:order-1 lg:max-h-[min(44rem,calc(100svh-11rem))] lg:flex-col">
        {images.map((image, position) => <button key={image.id || image.imageUrl} type="button" aria-label={`Xem ảnh ${position + 1} trên ${images.length}`} aria-pressed={position === index} onClick={() => show(position)} className={cn('w-16 shrink-0 border transition-colors lg:w-full', position === index ? 'border-foreground' : 'border-border hover:border-muted-foreground')}><ProductImage src={image.imageUrl} className="aspect-square" imageClassName="object-contain p-1" /></button>)}
      </div>}
    </div>
  );
}

function Breadcrumb({ product }) {
  return (
    <nav aria-label="Đường dẫn" className="mb-5 text-sm text-muted-foreground lg:mb-6">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li><Link to="/shop" className="hover:text-foreground hover:underline">Tất cả áo</Link></li>
        {product.team && <li className="flex items-center gap-2"><ChevronRightIcon className="size-3.5" aria-hidden="true" /><Link to={'/shop?teamId=' + product.team.id} className="hover:text-foreground hover:underline">{product.team.name}</Link></li>}
        <li className="flex min-w-0 items-center gap-2 max-sm:hidden"><ChevronRightIcon className="size-3.5" aria-hidden="true" /><span aria-current="page" className="text-foreground">{product.name}</span></li>
      </ol>
    </nav>
  );
}

/** Phí giao và cách thanh toán lấy từ cấu hình đặt hàng. Tải lỗi thì bỏ hai dòng đó, không chặn việc mua. */
function BuyingNotes() {
  const { data } = useLoad('checkout-config', (signal) => getPublicCheckoutConfig({ signal }));
  const fee = Number(data?.shippingFee);
  const notes = [
    ...(data && Number.isSafeInteger(fee) ? [[TruckIcon, 'Giao hàng', fee > 0 ? <>Phí <Price value={fee} /> mỗi đơn</> : 'Miễn phí giao hàng']] : []),
    ...(data?.paymentMethods?.length ? [[WalletIcon, 'Thanh toán', data.paymentMethods.map((method) => PAYMENT_METHOD_LABELS[method] || method).join(' hoặc ')]] : []),
    [Undo2Icon, 'Hủy đơn', 'Tự hủy được khi đơn chưa thanh toán và chưa được xác nhận'],
  ];
  return (
    <ul className="flex flex-col gap-4 border-t pt-6">
      {notes.map(([Icon, title, text]) => <li key={title} className="flex gap-3 text-sm"><Icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" /><div><p className="font-semibold">{title}</p><p className="text-muted-foreground">{text}</p></div></li>)}
    </ul>
  );
}

function RelatedProducts({ product }) {
  const filter = product.team?.id ? { teamId: product.team.id } : product.category?.id ? { categoryId: product.category.id } : null;
  const { data } = useLoad(filter ? JSON.stringify(filter) : null, (signal) => listPublicProducts({ ...filter, limit: 5, page: 1, sortBy: 'createdAt', sortOrder: 'desc' }, { signal }));
  const products = (data?.items || []).filter((item) => item.id !== product.id).slice(0, 4);
  if (!products.length) return null;
  return <section className="pt-16 lg:pt-24"><h2 className="mb-8 text-2xl">{product.team ? `Áo khác của ${product.team.name}` : 'Có thể bạn cũng thích'}</h2><ProductGrid products={products} /></section>;
}

export default function ProductPage() {
  const { productId } = useParams();
  const { data, error, errorStatus, loading, reload } = useLoad(productId, async (signal) => { const result = await getPublicProductById(productId, { signal }); return result.product || result; });

  if (error) {
    const missing = errorStatus === 404;
    return <main className="store-container py-10"><ErrorState title={missing ? 'Áo này không còn bán' : 'Không mở được sản phẩm'} message={missing ? 'Có thể áo đã ngừng bán hoặc đường dẫn bị sai.' : error} onRetry={missing ? undefined : reload}><Button asChild variant={missing ? 'default' : 'outline'}><Link to="/shop">Xem tất cả áo</Link></Button></ErrorState></main>;
  }
  if (loading || !data) {
    return <main className="store-container py-6 lg:py-10"><LoadingRegion label="Đang tải sản phẩm…" className="grid gap-8 lg:grid-cols-12 lg:gap-12"><Skeleton className={cn(FRAME, 'lg:col-span-7')} /><div className="flex flex-col gap-4 lg:col-span-5"><Skeleton className="h-10 w-4/5" /><Skeleton className="h-7 w-1/3" /><Skeleton className="mt-6 h-12" /><Skeleton className="h-12" /></div></LoadingRegion></main>;
  }

  const product = data;
  const shirtType = SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType;
  return (
    <main className="store-container pt-6 lg:pt-10">
      <title>{product.name + ' | 12SPORT'}</title>
      <Breadcrumb product={product} />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-7"><Gallery key={product.id} product={product} /></div>
        <div className="flex flex-col gap-7 lg:col-span-5">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl wrap-anywhere">{product.name}</h1>
            <p className="text-muted-foreground">{[`Áo ${shirtType.toLowerCase()}`, product.season?.name].filter(Boolean).join(', ')}</p>
            <Price value={product.price} className="mt-3 text-2xl font-semibold" />
          </div>
          <BuyBox key={product.id} product={product} />
          <BuyingNotes />
        </div>
      </div>
      <div className="grid gap-12 pt-16 lg:grid-cols-2 lg:gap-16 lg:pt-24">
        <section className="flex min-w-0 flex-col gap-5">
          <h2 className="text-2xl">Thông tin áo</h2>
          {product.description && <p className="max-w-[65ch] whitespace-pre-line text-muted-foreground">{product.description}</p>}
          <DefinitionList items={[
            ...(product.team ? [['Đội bóng', <TextLink key="team" to={'/shop?teamId=' + product.team.id}>{product.team.name}</TextLink>]] : []),
            ['Loại áo', shirtType],
            ...(product.season ? [['Mùa giải', product.season.name]] : []),
            ...(product.category ? [['Danh mục', product.category.name]] : []),
            ['Mã sản phẩm', product.productCode],
          ]} />
        </section>
        <section className="min-w-0"><h2 className="mb-5 text-2xl">Chọn cỡ theo số đo (cm)</h2><SizeTable /></section>
      </div>
      <RelatedProducts key={product.id} product={product} />
    </main>
  );
}
