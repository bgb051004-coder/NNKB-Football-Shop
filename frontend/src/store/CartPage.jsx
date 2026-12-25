import { useState } from 'react';
import { ShoppingBagIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ListSkeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { clearCustomerCart, deleteCustomerCartItem, getCustomerCart, getPublicCheckoutConfig, getPublicProductById, updateCustomerCartItem } from '../services/api';
import { clearGuestCart, getGuestCartSnapshot, removeGuestCartItem, updateGuestCartItem } from '../services/guest-cart';
import { emitCartUpdated } from '../utils/cart-events';
import OrderSummary from './components/OrderSummary';
import ProductImage from './components/ProductImage';

const EMPTY_CART = { items: [], subtotal: 0, warnings: [] };
const itemKey = (item) => item.cartItemId || item.variantId;

/** Giỏ của khách đã đăng nhập không kèm ảnh, nên lấy ảnh và tên đội theo từng sản phẩm. */
function useProductPictures(items) {
  const ids = [...new Set(items.filter((item) => !item.imageUrl).map((item) => item.productId))].filter(Boolean).sort();
  const { data } = useLoad(ids.length ? ids.join() : null, async (signal) => {
    const results = await Promise.allSettled(ids.map((id) => getPublicProductById(id, { signal })));
    return Object.fromEntries(results.map((result, index) => {
      const product = result.value?.product || result.value;
      return [ids[index], { src: (product?.images?.find((image) => image.isPrimary) || product?.images?.[0] || product?.primaryImage)?.imageUrl || '', team: product?.team?.name }];
    }));
  });
  return data || {};
}

function CartItem({ item, picture, busy, onQuantity, onRemove }) {
  const path = item.productId ? '/products/' + item.productId : '/shop';
  return (
    <li className="grid grid-cols-[6rem_1fr] gap-4 border-b py-6 sm:grid-cols-[8rem_1fr] sm:gap-6" aria-busy={busy}>
      <Link to={path} tabIndex={-1} aria-hidden="true"><ProductImage src={picture?.src} team={picture?.team || item.teamName} /></Link>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
          <div className="flex min-w-0 flex-col gap-1"><h2 className="text-base font-normal"><Link to={path} className="underline-offset-4 hover:underline">{item.productName}</Link></h2><p className="text-sm text-muted-foreground">Cỡ {item.size}{item.teamName && `, ${item.teamName}`}</p></div>
          <div className="flex flex-col sm:items-end"><Price value={item.lineTotal} className="font-semibold" />{item.quantity > 1 && <span className="text-sm text-muted-foreground"><Price value={item.unitPrice} /> mỗi áo</span>}</div>
        </div>
        {!item.canCheckout && <Alert tone="warning">{item.warningMessage || 'Áo này hiện chưa đặt được.'}</Alert>}
        <div className="flex items-center gap-6"><QuantityStepper value={item.quantity} disabled={busy} onChange={onQuantity} label={`Số lượng ${item.productName}, cỡ ${item.size}`} /><TextLink disabled={busy} onClick={onRemove} aria-label={`Xóa ${item.productName}, cỡ ${item.size}`}>Xóa</TextLink></div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { account, checkingSession, cartSyncWarning } = useAuth();
  const isCustomer = account?.role === 'CUSTOMER';
  const { data, error: loadError, loading, reload, setData } = useLoad(checkingSession ? null : isCustomer ? 'customer' : 'guest', async (signal) => (isCustomer ? await getCustomerCart({ signal }) : getGuestCartSnapshot()) || EMPTY_CART);
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  const cart = data || EMPTY_CART;
  const pictures = useProductPictures(cart.items);
  // Lấy đúng mức phí admin đang đặt. Chưa lấy được thì trang thanh toán sẽ tính.
  const { data: checkoutConfig } = useLoad('shipping-fee', (signal) => getPublicCheckoutConfig({ signal }));
  const shippingFee = checkoutConfig?.shippingFee;
  const hasFee = Number.isSafeInteger(shippingFee);
  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const blocked = cart.items.some((item) => !item.canCheckout);

  async function run(key, action) {
    setBusyKey(key);
    setError('');
    try {
      await action();
      emitCartUpdated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyKey('');
    }
  }
  const changeQuantity = (item, quantity) => run(itemKey(item), async () => setData((isCustomer ? await updateCustomerCartItem(item.cartItemId, quantity) : updateGuestCartItem(item.variantId, quantity)) || EMPTY_CART));
  const removeItem = (item) => run(itemKey(item), async () => {
    if (isCustomer) {
      await deleteCustomerCartItem(item.cartItemId);
      setData((current) => {
        const items = current.items.filter((entry) => entry.cartItemId !== item.cartItemId);
        return { ...current, items, subtotal: items.reduce((sum, entry) => sum + Number(entry.lineTotal || 0), 0) };
      });
    } else setData(removeGuestCartItem(item.variantId));
    toast.success('Đã xóa áo khỏi giỏ.');
  });
  async function emptyCart() {
    if (!(await confirm({ title: 'Xóa hết giỏ hàng?', description: `${itemCount} áo trong giỏ sẽ bị xóa.`, confirmLabel: 'Xóa hết' }))) return;
    run('all', async () => {
      if (isCustomer) await clearCustomerCart(); else clearGuestCart();
      setData(EMPTY_CART);
      toast.success('Đã xóa hết giỏ hàng.');
    });
  }

  return (
    <main className="store-container pt-10 lg:pt-16">
      <title>Giỏ hàng | 12SPORT</title>
      <h1 className="mb-8 text-3xl lg:text-4xl">Giỏ hàng</h1>
      {cartSyncWarning && <Alert tone="warning" className="mb-6">{cartSyncWarning}</Alert>}
      {error && <Alert className="mb-6" onRetry={() => { setError(''); reload(); }} retryLabel="Tải lại giỏ">{error}</Alert>}
      {!data && (loading || checkingSession) ? <ListSkeleton label="Đang tải giỏ hàng…" />
        : loadError ? <ErrorState title="Không tải được giỏ hàng" message={loadError} onRetry={reload} />
          : !cart.items.length ? <EmptyState icon={ShoppingBagIcon} title="Giỏ hàng đang trống" description="Áo bạn chọn sẽ nằm ở đây cho tới khi đặt hàng."><Button asChild size="lg"><Link to="/shop">Xem tất cả áo</Link></Button></EmptyState>
            : (
              <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
                <section aria-label="Áo trong giỏ">
                  <ul className="border-t">{cart.items.map((item) => <CartItem key={itemKey(item)} item={item} picture={item.imageUrl ? { src: item.imageUrl } : pictures[item.productId]} busy={Boolean(busyKey)} onQuantity={(quantity) => changeQuantity(item, quantity)} onRemove={() => removeItem(item)} />)}</ul>
                  <div className="flex justify-between gap-4 pt-6"><TextLink to="/shop">Chọn thêm áo</TextLink><TextLink disabled={Boolean(busyKey)} onClick={emptyCart}>Xóa hết giỏ hàng</TextLink></div>
                </section>
                <OrderSummary title="Tóm tắt" lines={[[`Tạm tính (${itemCount} áo)`, Number(cart.subtotal)], ['Phí giao hàng', hasFee ? shippingFee : 'Tính ở bước sau']]} totalLabel={hasFee ? 'Tổng cộng' : 'Tổng tạm tính'} total={Number(cart.subtotal) + (hasFee ? shippingFee : 0)}>
                  {blocked && <Alert tone="warning">Hãy chỉnh hoặc xóa những áo chưa đặt được trước khi đặt hàng.</Alert>}
                  {isCustomer
                    ? (blocked ? <Button size="lg" disabled>Đặt hàng</Button> : <Button asChild size="lg"><Link to="/checkout">Đặt hàng</Link></Button>)
                    : <><Button asChild size="lg"><Link to="/login" state={{ from: { pathname: '/checkout' } }}>Đăng nhập để đặt hàng</Link></Button><p className="text-sm text-muted-foreground">Giỏ hàng đang lưu trên trình duyệt này và sẽ được chuyển vào tài khoản sau khi đăng nhập.</p></>}
                </OrderSummary>
              </div>
            )}
      {confirmDialog}
    </main>
  );
}
