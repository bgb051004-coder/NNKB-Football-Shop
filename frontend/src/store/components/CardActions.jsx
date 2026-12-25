import { useRef, useState } from 'react';
import { EyeIcon, ShoppingCartIcon, XIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAddToCart } from '../../hooks/use-add-to-cart';
import { sortVariants } from '../../utils/sort-variants';
import QuickView from './QuickView';
import SizePicker from './SizePicker';

function SizePanel({ product, variants, cart, onClose }) {
  const [variantId, setVariantId] = useState(variants[0].id);
  async function handleSubmit(event) {
    event.preventDefault();
    if (await cart.addToCart(variants.find((variant) => variant.id === variantId))) onClose();
  }
  return (
    <form onSubmit={handleSubmit} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }} aria-label={'Tùy chọn cho ' + product.name} className="absolute inset-x-0 bottom-0 z-10 flex max-h-full animate-in flex-col bg-background duration-200 slide-in-from-bottom-4 fade-in-0">
      <div className="relative min-h-0 overflow-y-auto p-3 sm:p-4">
        <Button autoFocus variant="ghost" size="icon-sm" className="absolute top-1.5 right-1.5 z-10" aria-label="Đóng tùy chọn" onClick={onClose}><XIcon aria-hidden="true" /></Button>
        <SizePicker variants={variants} value={variantId} onChange={(id) => { setVariantId(id); cart.clearError(); }} optionClassName="h-9 min-w-14 px-3 sm:min-w-18" />
        {cart.error && <Alert className="mt-3">{cart.error}</Alert>}
      </div>
      <Button type="submit" className="h-11 w-full shrink-0 rounded-none" disabled={cart.disabled}>{cart.adding ? 'Đang thêm…' : 'Thêm vào giỏ'}</Button>
    </form>
  );
}

/** Thanh ở đáy ảnh: Tùy chọn và Xem nhanh. Hiện khi trỏ vào hoặc Tab tới; màn hình cảm ứng thì luôn hiện. */
export default function CardActions({ product }) {
  const [panel, setPanel] = useState(false);
  const [quick, setQuick] = useState(false);
  const barRef = useRef(null);
  const cart = useAddToCart(product);
  const variants = sortVariants(product.variants || []);

  function closePanel() {
    setPanel(false);
    window.requestAnimationFrame(() => barRef.current?.querySelector('button')?.focus({ preventScroll: true }));
  }
  return (
    <>
      {panel
        ? <SizePanel product={product} variants={variants} cart={cart} onClose={closePanel} />
        : <div ref={barRef} className="absolute inset-x-0 bottom-0 z-10 flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
          {!cart.isStaff && <Button className="h-11 min-w-0 flex-1 rounded-none px-2 font-normal disabled:opacity-100" disabled={!variants.length} aria-label={variants.length ? `Tùy chọn cho ${product.name}` : undefined} onClick={() => setPanel(true)}><ShoppingCartIcon aria-hidden="true" />{variants.length ? 'Tùy chọn' : 'Hết hàng'}</Button>}
          <Button variant="outline" size="icon-lg" className="ml-auto rounded-none border-primary" aria-label={'Xem nhanh ' + product.name} onClick={() => setQuick(true)}><EyeIcon className="size-5" aria-hidden="true" /></Button>
        </div>}
      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </>
  );
}
