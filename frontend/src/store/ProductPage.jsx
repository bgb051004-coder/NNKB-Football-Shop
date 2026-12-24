import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import { DefinitionList } from '@/components/ui/definition-list';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { LoadingRegion, Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { addCustomerCartItem, getPublicProductById, listPublicProducts, resolveApiAssetUrl } from '../services/api';
import { addGuestCartItem } from '../services/guest-cart';
import { emitCartUpdated } from '../utils/cart-events';
import { SHIRT_TYPE_LABELS } from '../utils/format';
import ProductImage from './components/ProductImage';
import { ProductGrid } from './components/ProductGrid';

const SIZE_ORDER = ['S', 'M', 'L', 'XL'];
const SIZE_GUIDE = [['S', '160–165', '84–90', '48', '68'], ['M', '165–170', '90–96', '50', '70'], ['L', '170–175', '96–102', '52', '72'], ['XL', '175–180', '102–108', '54', '74']];

function sortVariants(variants) {
  const rank = (variant) => { const index = SIZE_ORDER.indexOf(String(variant.size || '').trim().toUpperCase()); return index === -1 ? SIZE_ORDER.length : index; };
  return [...variants].sort((a, b) => rank(a) - rank(b) || String(a.size).localeCompare(String(b.size), 'vi'));
}

function SizeGuide() {
  return (
    <Dialog>
      <DialogTrigger asChild><TextLink className="text-sm">Bảng kích cỡ</TextLink></DialogTrigger>
      <DialogContent title="Bảng kích cỡ" description="Số đo tính bằng cm. Áo thật có thể lệch nhẹ tùy mẫu.">
        <Table label="Bảng kích cỡ">
          <TableHeader><TableRow><TableHead>Cỡ</TableHead><TableHead numeric>Chiều cao</TableHead><TableHead numeric>Vòng ngực</TableHead><TableHead numeric>Ngang áo</TableHead><TableHead numeric>Dài áo</TableHead></TableRow></TableHeader>
          <TableBody>{SIZE_GUIDE.map(([size, ...cells]) => <TableRow key={size}><TableCell className="font-semibold">{size}</TableCell>{cells.map((cell, index) => <TableCell key={index} numeric>{cell}</TableCell>)}</TableRow>)}</TableBody>
        </Table>
        <p className="py-4 text-sm text-muted-foreground">Vòng ngực là số đo cơ thể. Ngang áo đo khi trải phẳng, từ nách bên này sang nách bên kia. Nằm giữa hai cỡ thì chọn cỡ lớn hơn.</p>
      </DialogContent>
    </Dialog>
  );
}

function Gallery({ product }) {
  const primary = product.images?.length ? product.images : product.primaryImage ? [product.primaryImage] : [];
  const images = [...primary].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)));
  if (images.length <= 1) return <ProductImage src={images[0]?.imageUrl} alt={product.name} eager />;
  return (
    <ul aria-label="Ảnh sản phẩm" className="flex snap-x snap-mandatory gap-2 overflow-x-auto lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible">
      {images.map((image, index) => <li key={image.id || image.imageUrl} className="w-[88%] shrink-0 snap-start lg:w-auto lg:first:col-span-2"><ProductImage src={image.imageUrl} alt={`${product.name}, ảnh ${index + 1} trên ${images.length}`} eager={index === 0} /></li>)}
    </ul>
  );
}

function BuyBox({ product }) {
  const navigate = useNavigate();
  const { account, checkingSession } = useAuth();
  const variants = sortVariants(product.variants || []);
  const [variantId, setVariantId] = useState(variants[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const isStaff = Boolean(account) && account.role !== 'CUSTOMER';

  async function addToCart() {
    const selected = variants.find((variant) => variant.id === variantId);
    if (!selected) { setError('Hãy chọn kích cỡ.'); return; }
    setAdding(true);
    setError('');
    try {
      if (account) await addCustomerCartItem(selected.id, quantity);
      else {
        const image = product.images?.find((item) => item.isPrimary) || product.images?.[0] || product.primaryImage;
        addGuestCartItem({
          variantId: selected.id, productId: product.id, productName: product.name, productCode: product.productCode,
          size: selected.size, quantity, unitPrice: Number(product.price),
          imageUrl: image?.imageUrl ? resolveApiAssetUrl(image.imageUrl) : '',
          teamName: product.team?.name || product.category?.name || '', seasonName: product.season?.name || '',
          shirtType: product.shirtType, productStatus: product.status, variantStatus: selected.status, stockQuantity: selected.stockQuantity,
        });
      }
      emitCartUpdated();
      toast.success(`Đã thêm ${quantity} áo cỡ ${selected.size} vào giỏ.`, { action: { label: 'Xem giỏ hàng', onClick: () => navigate('/cart') } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAdding(false);
    }
  }

  if (!variants.length) return <Alert tone="warning">Áo này đang hết hàng ở mọi kích cỡ.</Alert>;
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between"><legend className="contents"><span className="text-sm font-semibold">Kích cỡ</span></legend><SizeGuide /></div>
        <div className="grid grid-cols-4 gap-2">
          {variants.map((variant) => <Choice key={variant.id} name="size" value={variant.id} checked={variant.id === variantId} onChange={() => { setVariantId(variant.id); setError(''); }} className="h-12 items-center justify-center font-semibold">{variant.size}</Choice>)}
        </div>
      </fieldset>
      {isStaff
        ? <Alert tone="info">Bạn đang dùng tài khoản quản trị. Hãy đăng nhập bằng tài khoản khách để mua hàng.</Alert>
        : <div className="flex gap-3"><QuantityStepper value={quantity} onChange={setQuantity} disabled={adding} /><Button size="lg" className="flex-1" disabled={adding || checkingSession} onClick={addToCart}>{adding ? 'Đang thêm…' : 'Thêm vào giỏ'}</Button></div>}
      {error && <Alert>{error}</Alert>}
    </div>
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
    return <main className="store-container py-6 lg:py-10"><LoadingRegion label="Đang tải sản phẩm…" className="grid gap-8 lg:grid-cols-12 lg:gap-12"><Skeleton className="aspect-4/5 lg:col-span-7" /><div className="flex flex-col gap-4 lg:col-span-5"><Skeleton className="h-10 w-4/5" /><Skeleton className="h-7 w-1/3" /><Skeleton className="mt-6 h-12" /><Skeleton className="h-12" /></div></LoadingRegion></main>;
  }

  const product = data;
  return (
    <main className="store-container pt-6 lg:pt-10">
      <title>{product.name + ' | 12SPORT'}</title>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-7"><Gallery product={product} /></div>
        <div className="lg:col-span-5">
          <div className="flex flex-col gap-8 lg:sticky lg:top-24">
            <div className="flex flex-col gap-3">
              {product.team && <p><TextLink to={'/shop?teamId=' + product.team.id}>{product.team.name}</TextLink></p>}
              <h1 className="text-3xl wrap-anywhere">{product.name}</h1>
              <Price value={product.price} className="text-xl font-semibold" />
            </div>
            <BuyBox key={product.id} product={product} />
            {product.description && <p className="max-w-[65ch] whitespace-pre-line text-muted-foreground">{product.description}</p>}
            <DefinitionList items={[
              ['Mã sản phẩm', product.productCode],
              ['Loại áo', SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType],
              ...(product.season ? [['Mùa giải', product.season.name]] : []),
              ...(product.category ? [['Danh mục', product.category.name]] : []),
              ['Thanh toán', 'Tiền mặt khi nhận hàng'],
            ]} />
          </div>
        </div>
      </div>
      <RelatedProducts key={product.id} product={product} />
    </main>
  );
}
