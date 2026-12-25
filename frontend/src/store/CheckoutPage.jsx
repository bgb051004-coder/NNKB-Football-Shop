import { useRef, useState } from 'react';
import { ShoppingBagIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import { DefinitionList } from '@/components/ui/definition-list';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Price } from '@/components/ui/price';
import { ListSkeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { createCustomerOrder, getCustomerCart, getPublicCheckoutConfig, listCustomerAddresses, validateCustomerCoupon } from '../services/api';
import { emitCartUpdated } from '../utils/cart-events';
import { ORDER_STATUS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS } from '../utils/labels';
import AddressForm from './components/AddressForm';
import BankTransferPanel from './components/BankTransferPanel';
import OrderSummary from './components/OrderSummary';

const MAX_ADDRESSES = 5;
const PAYMENT_NOTES = {
  COD: 'Trả tiền mặt cho người giao khi nhận áo.',
  BANK_TRANSFER: 'Quét mã QR bằng ứng dụng ngân hàng sau khi đặt. Có 30 phút để chuyển.',
};

function createIdempotencyKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return '12sport-' + Date.now() + '-' + Math.random().toString(36).slice(2, 14);
}

/** Ba nguồn độc lập: hỏng một nguồn thì báo đúng chỗ đó, phần còn lại vẫn hiện. */
async function loadCheckout(signal) {
  const [cart, addresses, config] = await Promise.allSettled([getCustomerCart({ signal }), listCustomerAddresses({ signal }), getPublicCheckoutConfig({ signal })]);
  if (cart.status === 'rejected') throw cart.reason;
  return {
    cart: cart.value || { items: [], subtotal: 0 },
    addresses: addresses.value?.addresses || [],
    addressError: addresses.reason?.message || '',
    shippingFee: config.status === 'fulfilled' ? Number(config.value.shippingFee) : null,
    shippingError: config.reason?.message || '',
    paymentMethods: config.value?.paymentMethods || ['COD'],
  };
}

function Section({ title, action, children }) {
  return <section className="flex flex-col gap-4"><div className="flex items-baseline justify-between gap-4"><h2 className="text-xl">{title}</h2>{action}</div>{children}</section>;
}

function OrderPlaced({ order: placed }) {
  const [order, setOrder] = useState(placed);
  const intro = order.bankTransfer
    ? 'Hãy chuyển khoản để cửa hàng xác nhận đơn. Đóng trang này vẫn xem lại được mã trong mục Đơn hàng.'
    : order.status === 'CANCELLED'
      ? 'Đơn đã bị hủy. Bạn xem lý do trong mục Đơn hàng.'
      : 'Cửa hàng sẽ xác nhận đơn trước khi giao. Bạn theo dõi tiến trình trong mục Đơn hàng.';
  return (
    <main className="store-container flex max-w-3xl flex-col items-start gap-8 pt-16 lg:pt-24">
      <title>Đã đặt hàng | 12SPORT</title>
      <h1 className="text-3xl lg:text-4xl">Đã nhận đơn của bạn</h1>
      <p className="max-w-[60ch] text-lg text-muted-foreground">{intro}</p>
      {order.bankTransfer && <BankTransferPanel orderId={order.id} transfer={order.bankTransfer} onOrderChange={setOrder} />}
      {order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'PAID' && <Alert tone="success">Cửa hàng đã nhận được tiền chuyển khoản.</Alert>}
      <DefinitionList className="w-full" items={[['Mã đơn hàng', order.orderCode], ['Trạng thái', ORDER_STATUS[order.status]?.label || 'Chờ xác nhận'], ['Thanh toán', PAYMENT_METHOD_LABELS[order.paymentMethod] || PAYMENT_METHOD_LABELS.COD], ...(order.paymentMethod === 'BANK_TRANSFER' ? [['Tiền chuyển khoản', PAYMENT_STATUS[order.paymentStatus]?.label || order.paymentStatus]] : []), ...(order.totalAmount !== undefined ? [['Tổng cộng', <Price key="total" value={order.totalAmount} />]] : [])]} />
      <div className="flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/account?tab=orders">Xem đơn hàng</Link></Button><Button asChild size="lg" variant="outline"><Link to="/shop">Xem thêm áo</Link></Button></div>
    </main>
  );
}

export default function CheckoutPage() {
  const { account, cartSyncWarning } = useAuth();
  const { data, error: loadError, loading, reload, setData } = useLoad('checkout', loadCheckout);
  const [pickedAddressId, setPickedAddressId] = useState('');
  const [addingAddress, setAddingAddress] = useState(false);
  const [pickedMethod, setPickedMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const submissionRef = useRef(null);

  if (order) return <OrderPlaced order={order} />;
  const page = (content) => <main className="store-container pt-10 lg:pt-16"><title>Đặt hàng | 12SPORT</title><h1 className="mb-8 text-3xl lg:text-4xl">Đặt hàng</h1>{content}</main>;
  if (loadError) return page(<ErrorState title="Không tải được đơn hàng" message={loadError} onRetry={reload} />);
  if (!data) return page(<ListSkeleton label="Đang chuẩn bị đơn hàng…" />);

  const { cart, addresses, addressError, shippingFee, shippingError, paymentMethods } = data;
  const paymentMethod = paymentMethods.includes(pickedMethod) ? pickedMethod : 'COD';
  if (!cart.items.length) return page(<EmptyState icon={ShoppingBagIcon} title="Giỏ hàng đang trống" description="Hãy chọn áo trước khi đặt hàng."><Button asChild size="lg"><Link to="/shop">Xem tất cả áo</Link></Button></EmptyState>);

  const addressId = (addresses.find((item) => item.id === pickedAddressId) || addresses.find((item) => item.isDefault) || addresses[0])?.id || '';
  const subtotal = Number(cart.subtotal || 0);
  const discount = Number(coupon?.discountAmount || 0);
  const hasFee = Number.isSafeInteger(shippingFee) && shippingFee >= 0;
  const total = hasFee ? Math.max(0, subtotal - discount) + shippingFee : null;
  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  // Backend đối chiếu từng dòng giỏ, nên thiếu mã dòng hoặc thời điểm sửa thì chưa đặt được.
  const blocked = cart.items.some((item) => !item.canCheckout || !item.cartItemId || !item.cartItemUpdatedAt);
  const showAddressForm = addingAddress || (!addresses.length && !addressError);

  async function applyCoupon(event) {
    event.preventDefault();
    const code = couponCode.trim();
    if (!code) return;
    setCouponBusy(true);
    setCouponError('');
    try {
      const result = await validateCustomerCoupon(code);
      setCoupon(result.coupon);
      setCouponCode('');
    } catch (requestError) {
      setCoupon(null);
      setCouponError(requestError.message);
    } finally {
      setCouponBusy(false);
    }
  }

  async function handleAddressSaved(address) {
    const result = await listCustomerAddresses();
    setData((current) => ({ ...current, addresses: result.addresses || [], addressError: '' }));
    if (address?.id) setPickedAddressId(address.id);
    setAddingAddress(false);
  }

  async function placeOrder() {
    const body = {
      addressId,
      items: cart.items.map((item) => ({ variantId: item.variantId, quantity: Number(item.quantity), expectedUnitPrice: Number(item.unitPrice), cartItemId: item.cartItemId, cartItemUpdatedAt: item.cartItemUpdatedAt })),
      coupon: coupon ? { code: coupon.code } : null,
      expectedShippingFee: shippingFee,
      ...(paymentMethod === 'COD' ? {} : { paymentMethod }),
    };
    // Bấm lại cùng một đơn thì gửi lại đúng khóa cũ, backend không tạo đơn thứ hai.
    const fingerprint = JSON.stringify(body);
    if (submissionRef.current?.fingerprint !== fingerprint) submissionRef.current = { fingerprint, key: createIdempotencyKey() };
    setSubmitting(true);
    setError('');
    try {
      const result = await createCustomerOrder(body, submissionRef.current.key);
      submissionRef.current = null;
      emitCartUpdated();
      window.scrollTo({ top: 0, behavior: 'instant' });
      setOrder(result.order);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return page(
    <div className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-16" aria-busy={loading}>
      <div className="flex min-w-0 flex-col gap-12">
        {cartSyncWarning && <Alert tone="warning">{cartSyncWarning}</Alert>}
        <Section title="Giao tới" action={addresses.length > 0 && !addingAddress && addresses.length < MAX_ADDRESSES && <TextLink onClick={() => setAddingAddress(true)}>Thêm địa chỉ</TextLink>}>
          {addressError && <Alert onRetry={reload}>Không tải được địa chỉ. {addressError}</Alert>}
          {addresses.length > 0 && (
            <fieldset className="grid gap-3"><legend className="sr-only">Chọn địa chỉ nhận hàng</legend>
              {addresses.map((address) => <Choice key={address.id} name="address" value={address.id} checked={address.id === addressId} onChange={() => setPickedAddressId(address.id)} className="flex-col gap-1 p-4"><span className="font-semibold">{address.recipientName}, {address.recipientPhone}</span><span className="text-muted-foreground">{address.detailAddress}, {address.ward}, {address.province}</span>{address.isDefault && <span className="text-sm">Địa chỉ mặc định</span>}</Choice>)}
            </fieldset>
          )}
          {showAddressForm && <AddressForm address={{ recipientName: account?.fullName, isDefault: !addresses.length }} onSaved={handleAddressSaved} onCancel={addresses.length ? () => setAddingAddress(false) : undefined} />}
        </Section>
        <Section title="Thanh toán">
          <fieldset className="grid gap-3"><legend className="sr-only">Chọn cách thanh toán</legend>
            {paymentMethods.map((method) => <Choice key={method} name="payment-method" value={method} checked={method === paymentMethod} onChange={() => setPickedMethod(method)} className="flex-col gap-1 p-4"><span className="font-semibold">{PAYMENT_METHOD_LABELS[method] || method}</span><span className="text-muted-foreground">{PAYMENT_NOTES[method]}</span></Choice>)}
          </fieldset>
        </Section>
        <Section title="Áo trong đơn" action={<TextLink to="/cart">Sửa giỏ hàng</TextLink>}>
          <ul className="border-t">{cart.items.map((item) => <li key={item.cartItemId || item.variantId} className="flex flex-col gap-3 border-b py-4"><div className="flex justify-between gap-6"><div className="flex min-w-0 flex-col gap-1"><span>{item.productName}</span><span className="text-sm text-muted-foreground">Cỡ {item.size}, số lượng {item.quantity}</span></div><Price value={item.lineTotal} className="font-semibold" /></div>{!item.canCheckout && <Alert tone="warning">{item.warningMessage}</Alert>}</li>)}</ul>
        </Section>
      </div>
      <OrderSummary title="Tóm tắt" totalLabel="Tổng cộng" total={total} lines={[[`Tạm tính (${itemCount} áo)`, subtotal], ...(coupon ? [[`Mã ${coupon.code}`, -discount]] : []), ['Phí giao hàng', hasFee ? shippingFee : 'Chưa có']]}>
        {coupon
          ? <p className="text-sm">Đang dùng mã <span className="font-semibold">{coupon.code}</span>. <TextLink onClick={() => setCoupon(null)}>Bỏ mã</TextLink></p>
          : <form onSubmit={applyCoupon} className="flex flex-col gap-2"><Field label="Mã giảm giá" error={couponError}><Input controlSize="lg" value={couponCode} maxLength={50} autoComplete="off" onChange={(event) => { setCouponCode(event.target.value); setCouponError(''); }} /></Field><Button type="submit" variant="outline" size="lg" disabled={couponBusy || !couponCode.trim()}>{couponBusy ? 'Đang kiểm tra…' : 'Áp dụng mã'}</Button></form>}
        {shippingError && <Alert tone="warning" onRetry={reload}>{shippingError}</Alert>}
        {blocked && <Alert tone="warning">Có áo chưa đặt được. Hãy <TextLink to="/cart">sửa giỏ hàng</TextLink> trước.</Alert>}
        {error && <Alert onRetry={() => { setError(''); reload(); }} retryLabel="Tải lại đơn">{error}</Alert>}
        <div className="flex flex-col gap-3"><Button size="lg" disabled={submitting || loading || !addressId || blocked || !hasFee} onClick={placeOrder}>{submitting ? 'Đang đặt hàng…' : 'Đặt hàng'}</Button>{!addressId && <p className="text-sm text-muted-foreground">Hãy lưu địa chỉ nhận hàng để tiếp tục.</p>}</div>
      </OrderSummary>
    </div>,
  );
}
