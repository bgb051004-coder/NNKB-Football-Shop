import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { TextLink } from '@/components/ui/text-link';
import { useAddToCart } from '../../hooks/use-add-to-cart';
import { sortVariants } from '../../utils/sort-variants';
import SizePicker from './SizePicker';
import SizeTable from './SizeTable';

function SizeGuide() {
  return (
    <Dialog>
      <DialogTrigger asChild><TextLink className="text-sm">Bảng kích cỡ</TextLink></DialogTrigger>
      <DialogContent title="Bảng kích cỡ" description="Số đo tính bằng cm. Áo thật có thể lệch nhẹ tùy mẫu.">
        <SizeTable />
      </DialogContent>
    </Dialog>
  );
}

/** Chọn cỡ, số lượng, thêm vào giỏ. Mua ngay: thêm vào giỏ rồi sang trang đặt hàng. */
export default function BuyBox({ product, onAdded }) {
  const navigate = useNavigate();
  const variants = sortVariants(product.variants || []);
  const [variantId, setVariantId] = useState(variants[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const { addToCart, adding, error, clearError, disabled, isStaff } = useAddToCart(product);

  const selected = variants.find((variant) => variant.id === variantId);
  async function handleAdd() {
    if (await addToCart(selected, quantity)) onAdded?.();
  }
  async function handleBuyNow() {
    if (await addToCart(selected, quantity, { quiet: true })) navigate('/checkout');
  }

  if (!variants.length) return <Alert tone="warning">Áo này đang hết hàng ở mọi kích cỡ.</Alert>;
  return (
    <div className="flex flex-col gap-6">
      <SizePicker variants={variants} value={variantId} onChange={(id) => { setVariantId(id); clearError(); }} aside={<SizeGuide />} />
      {isStaff ? <Alert tone="info">Bạn đang dùng tài khoản quản trị. Hãy đăng nhập bằng tài khoản khách để mua hàng.</Alert>
        : <>
          <div className="flex flex-col items-start gap-3"><span className="text-sm">Số lượng</span><QuantityStepper value={quantity} onChange={setQuantity} disabled={adding} className="h-11 rounded-full border-border" /></div>
          <div className="grid grid-cols-2 gap-3"><Button variant="outline" size="lg" className="px-2" disabled={disabled} onClick={handleAdd}>{adding ? 'Đang thêm…' : 'Thêm vào giỏ'}</Button><Button size="lg" className="px-2" disabled={disabled} onClick={handleBuyNow}>Mua ngay</Button></div>
        </>}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
