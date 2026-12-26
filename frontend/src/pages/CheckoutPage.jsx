import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import StoreFooter from '../components/StoreFooter';
import {
  createCustomerOrder,
  reportCustomerBankTransfer,
  getCustomerCart,
  getPublicCheckoutConfig,
  listCustomerAddresses,
  validateCustomerCoupon,
} from '../services/api';

const money = (value) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(Number(value || 0));

function createIdempotencyKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return '12sport-' + Date.now() + '-' + Math.random().toString(36).slice(2, 14);
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedCartItemIds = location.state?.selectedCartItemIds;
  const [cart, setCart] = useState({ items: [], subtotal: 0, warnings: [] });
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [shippingFee, setShippingFee] = useState(null);
  const [bankTransfer, setBankTransfer] = useState({ enabled: false });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [transferReported, setTransferReported] = useState(false);
  const [reportingTransfer, setReportingTransfer] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [couponBusy, setCouponBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);
  const submissionRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      getCustomerCart({ signal: controller.signal }),
      listCustomerAddresses({ signal: controller.signal }),
      getPublicCheckoutConfig({ signal: controller.signal }),
    ]).then((results) => {
      if (controller.signal.aborted) return;
      const [cartResult, addressResult, configResult] = results;
      if (cartResult.status === 'fulfilled') {
        const snapshot = cartResult.value || { items: [], subtotal: 0, warnings: [] };
        if (Array.isArray(selectedCartItemIds)) {
          const selectedIds = new Set(selectedCartItemIds);
          const selectedItems = snapshot.items.filter((item) => selectedIds.has(item.cartItemId));
          if (selectedItems.length !== selectedIds.size) {
            setError('Một số sản phẩm đã chọn không còn trong giỏ hàng. Vui lòng quay lại giỏ hàng và chọn lại.');
          }
          const validSelection = selectedItems.length === selectedIds.size;
          setCart({
            ...snapshot,
            items: validSelection ? selectedItems : [],
            subtotal: validSelection ? selectedItems.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0) : 0,
            warnings: validSelection ? selectedItems.filter((item) => !item.canCheckout) : [],
          });
        } else {
          setCart({ ...snapshot, items: [], subtotal: 0, warnings: [] });
          setError('Vui lòng quay lại giỏ hàng và chọn sản phẩm cần thanh toán.');
        }
      } else if (cartResult.reason?.name !== 'AbortError') {
        setError(cartResult.reason?.message || 'Không thể tải giỏ hàng.');
      }
      if (addressResult.status === 'fulfilled') {
        const nextAddresses = addressResult.value.addresses || [];
        setAddresses(nextAddresses);
        setAddressId(nextAddresses.find((item) => item.isDefault)?.id || nextAddresses[0]?.id || '');
      } else if (addressResult.reason?.name !== 'AbortError') {
        setError(addressResult.reason?.message || 'Không thể tải địa chỉ giao hàng.');
      }
      if (configResult.status === 'fulfilled') {
        setShippingFee(Number(configResult.value.shippingFee));
        setBankTransfer(configResult.value.bankTransfer || { enabled: false });
      } else if (configResult.reason?.name !== 'AbortError') {
        setError(configResult.reason?.message || 'Không thể tải phí vận chuyển.');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [selectedCartItemIds]);

  const subtotal = Number(cart.subtotal || 0);
  const discount = Number(appliedCoupon?.discountAmount || 0);
  const total = Number.isSafeInteger(shippingFee) ? Math.max(0, subtotal - discount) + shippingFee : null;
  const blockedItems = cart.items.filter((item) => !item.canCheckout);
  const missingCartSnapshot = cart.items.some((item) => !item.cartItemId || !item.cartItemUpdatedAt);

  async function applyCoupon(event) {
    if (event?.preventDefault) event.preventDefault();
    const code = couponCode.trim();
    if (!code || couponBusy) return;
    setCouponBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await validateCustomerCoupon(code, cart.items.map((item) => item.cartItemId));
      setAppliedCoupon(result.coupon);
      setCouponCode(result.coupon.code);
      submissionRef.current = null;
      setNotice('Mã giảm giá đã được áp dụng.');
    } catch (requestError) {
      setAppliedCoupon(null);
      setError(requestError.message || 'Mã giảm giá không hợp lệ.');
    } finally {
      setCouponBusy(false);
    }
  }

  function removeCoupon() {
    setCouponCode('');
    setAppliedCoupon(null);
    submissionRef.current = null;
    setNotice('Đã bỏ mã giảm giá.');
    setError('');
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (submitting || createdOrder) return;
    setError('');
    setNotice('');
    if (!addressId) {
      setError('Vui lòng chọn địa chỉ giao hàng.');
      return;
    }
    if (!cart.items.length) {
      setError('Không có sản phẩm được chọn để thanh toán. Vui lòng quay lại giỏ hàng.');
      return;
    }
    if (blockedItems.length || missingCartSnapshot) {
      setError('Giỏ hàng có sản phẩm chưa đủ điều kiện đặt hàng. Vui lòng quay lại giỏ hàng để tải lại và kiểm tra.');
      return;
    }
    if (!Number.isSafeInteger(shippingFee) || shippingFee < 0) {
      setError('Chưa thể xác định phí vận chuyển. Vui lòng thử tải lại trang.');
      return;
    }

    const body = {
      addressId,
      items: cart.items.map((item) => ({
        variantId: item.variantId,
        quantity: Number(item.quantity),
        expectedUnitPrice: Number(item.unitPrice),
        cartItemId: item.cartItemId,
        cartItemUpdatedAt: item.cartItemUpdatedAt,
      })),
      coupon: appliedCoupon ? { code: appliedCoupon.code } : null,
      expectedShippingFee: shippingFee,
      paymentMethod,
    };
    const fingerprint = JSON.stringify(body);
    if (!submissionRef.current || submissionRef.current.fingerprint !== fingerprint) {
      submissionRef.current = { fingerprint, key: createIdempotencyKey(), body };
    }

    setSubmitting(true);
    try {
      const result = await createCustomerOrder(submissionRef.current.body, submissionRef.current.key);
      setCreatedOrder(result.order);
      submissionRef.current = null;
      window.dispatchEvent(new Event('12sport:cart-updated'));
    } catch (requestError) {
      setError(requestError.message || 'Không thể tạo đơn hàng. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main className="checkout-page"><div className="checkout-loading"><span /> ĐANG CHUẨN BỊ ĐƠN HÀNG…</div></main>;

  const transferQrUrl = createdOrder?.paymentMethod === 'BANK_TRANSFER' && bankTransfer.enabled
    ? 'https://img.vietqr.io/image/' + encodeURIComponent(bankTransfer.bankCode) + '-' + encodeURIComponent(bankTransfer.accountNumber) + '-compact2.png?' + new URLSearchParams({ amount: String(createdOrder.totalAmount), addInfo: createdOrder.orderCode, accountName: bankTransfer.accountName })
    : '';

  async function submitTransferReport() {
    if (!createdOrder || reportingTransfer || transferReported) return;
    setReportingTransfer(true); setError('');
    try { await reportCustomerBankTransfer(createdOrder.id); setTransferReported(true); setNotice('Đã gửi thông báo. 12SPORT sẽ đối chiếu giao dịch trước khi xác nhận thanh toán.'); }
    catch (e) { setError(e.message || 'Không thể gửi thông báo chuyển khoản.'); }
    finally { setReportingTransfer(false); }
  }

  if (createdOrder) return <main className="checkout-page checkout-page-success">
    <section className="checkout-success">
      {error && <div className="checkout-feedback error" role="alert">{error}</div>}
      {notice && <div className="checkout-feedback success" role="status">{notice}</div>}
      <span className="section-kicker">12SPORT / ORDER CONFIRMED</span>
      <div className="checkout-success-mark">✓</div>
      <h1>ĐẶT HÀNG<br /><em>THÀNH CÔNG.</em></h1>
      <p>Đơn hàng của bạn đã được ghi nhận và đang chờ 12SPORT xác nhận.</p>
      <div className="checkout-success-code"><span>MÃ ĐƠN HÀNG</span><strong>{createdOrder.orderCode}</strong></div>
      <div className="checkout-success-meta"><span>THANH TOÁN</span><strong>{createdOrder.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản ngân hàng' : 'Thanh toán khi nhận hàng (COD)'}</strong><span>TRẠNG THÁI</span><strong>{createdOrder.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chờ xác nhận'}</strong></div>
      {createdOrder.paymentMethod === 'BANK_TRANSFER' && <div className="checkout-bank-transfer">
        <h2>THÔNG TIN CHUYỂN KHOẢN</h2>
        {transferQrUrl && <img src={transferQrUrl} alt="Mã QR chuyển khoản VietQR" />}
        <p><strong>{bankTransfer.bankName}</strong> · {bankTransfer.accountNumber}</p>
        <p>Chủ tài khoản: <strong>{bankTransfer.accountName}</strong></p>
        <p>Số tiền: <strong>{money(createdOrder.totalAmount)}</strong></p>
        <p>Nội dung chuyển khoản: <strong>{createdOrder.orderCode}</strong></p>
        <small>Chỉ báo đã chuyển khoản sau khi thực hiện giao dịch. Thanh toán chỉ được xác nhận sau khi Admin đối chiếu tiền thực nhận.</small>
        <button type="button" onClick={submitTransferReport} disabled={reportingTransfer || transferReported}>{transferReported ? 'ĐÃ GỬI THÔNG BÁO' : reportingTransfer ? 'ĐANG GỬI…' : 'TÔI ĐÃ CHUYỂN KHOẢN'}</button>
      </div>}
      <div className="checkout-success-actions"><button type="button" onClick={() => navigate('/account')}>QUẢN LÝ TÀI KHOẢN ↗</button><Link to="/shop">TIẾP TỤC MUA SẮM</Link></div>
    </section>
    <StoreFooter />
  </main>;

  return <main className="checkout-page">
    <div className="checkout-top">
      <div><span className="section-kicker">12SPORT / FINAL STEP</span><h1>XÁC NHẬN<br /><em>ĐƠN HÀNG.</em></h1><p>Kiểm tra địa chỉ, sản phẩm và tổng thanh toán trước khi đặt hàng.</p></div>
      <Link to="/cart">← QUAY LẠI GIỎ HÀNG</Link>
    </div>
    <div className="checkout-rule" />
    {error && <div className="checkout-feedback error" role="alert">{error}<button type="button" onClick={() => window.location.reload()}>TẢI LẠI</button></div>}
    {notice && <div className="checkout-feedback success" role="status">{notice}</div>}
    {!cart.items.length ? <section className="checkout-no-address">
      <h2>CHƯA CÓ SẢN PHẨM ĐƯỢC CHỌN.</h2>
      <p>Hãy quay lại giỏ hàng và chọn ít nhất một sản phẩm trước khi thanh toán.</p>
      <Link to="/cart">QUAY LẠI GIỎ HÀNG ↗</Link>
    </section> : !addresses.length ? <section className="checkout-no-address">
      <h2>BẠN CHƯA CÓ ĐỊA CHỈ GIAO HÀNG.</h2>
      <p>Hãy thêm địa chỉ trong khu vực Tài khoản trước khi đặt hàng.</p>
      <Link to="/account">QUẢN LÝ ĐỊA CHỈ ↗</Link>
    </section> : <form className="checkout-grid" onSubmit={submitOrder}>
      <div className="checkout-main">
        <section className="checkout-section">
          <div className="checkout-section-heading"><div><span className="section-kicker">01 / DELIVERY</span><h2>ĐỊA CHỈ GIAO HÀNG</h2></div><Link to="/account">QUẢN LÝ ĐỊA CHỈ ↗</Link></div>
          <div className="checkout-address-list">
            {addresses.map((address) => <label className={'checkout-address-card' + (addressId === address.id ? ' selected' : '')} key={address.id}>
              <input type="radio" name="deliveryAddress" value={address.id} checked={addressId === address.id} onChange={() => { setAddressId(address.id); submissionRef.current = null; }} />
              <span className="checkout-radio" />
              <span className="checkout-address-copy"><strong>{address.recipientName} <small>{address.recipientPhone}</small></strong><span>{address.detailAddress}, {address.ward}, {address.province}</span>{address.isDefault && <em>ĐỊA CHỈ MẶC ĐỊNH</em>}</span>
            </label>)}
          </div>
        </section>
        <section className="checkout-section">
          <div className="checkout-section-heading"><div><span className="section-kicker">02 / YOUR LINEUP</span><h2>SẢN PHẨM ĐẶT HÀNG</h2></div><Link to="/cart">CHỈNH SỬA GIỎ HÀNG ↗</Link></div>
          <div className="checkout-items">
            {cart.items.map((item) => <article className="checkout-item" key={item.cartItemId || item.variantId}>
              <div><strong>{item.productName}</strong><span>SIZE {item.size} · SỐ LƯỢNG {item.quantity}</span>{!item.canCheckout && <small className="checkout-item-warning">{item.warningMessage}</small>}</div>
              <b>{money(item.lineTotal)}</b>
            </article>)}
          </div>
        </section>
        <section className="checkout-section checkout-payment">
          <div className="checkout-section-heading"><div><span className="section-kicker">03 / PAYMENT</span><h2>PHƯƠNG THỨC THANH TOÁN</h2></div></div>
          <label className={'checkout-cod-card' + (paymentMethod === 'COD' ? ' selected' : '')}><input type="radio" name="paymentMethod" checked={paymentMethod === 'COD'} onChange={() => { setPaymentMethod('COD'); submissionRef.current = null; }} /><span className="checkout-cod-icon">COD</span><div><strong>THANH TOÁN KHI NHẬN HÀNG (COD)</strong><p>Bạn thanh toán trực tiếp cho đơn vị vận chuyển khi nhận được sản phẩm.</p></div>{paymentMethod === 'COD' && <span className="checkout-cod-selected">ĐÃ CHỌN</span>}</label>
          {bankTransfer.enabled && <label className={'checkout-cod-card' + (paymentMethod === 'BANK_TRANSFER' ? ' selected' : '')}><input type="radio" name="paymentMethod" checked={paymentMethod === 'BANK_TRANSFER'} onChange={() => { setPaymentMethod('BANK_TRANSFER'); submissionRef.current = null; }} /><span className="checkout-cod-icon">QR</span><div><strong>CHUYỂN KHOẢN NGÂN HÀNG</strong><p>Quét mã VietQR theo đúng số tiền và nội dung của đơn hàng. Admin sẽ xác nhận sau khi đối chiếu.</p></div>{paymentMethod === 'BANK_TRANSFER' && <span className="checkout-cod-selected">ĐÃ CHỌN</span>}</label>}
        </section>
      </div>
      <aside className="checkout-summary">
        <span className="section-kicker">ORDER SUMMARY</span><h2>TỔNG THANH TOÁN</h2>
        <div className="checkout-coupon">
          <label htmlFor="checkout-coupon-code">MÃ GIẢM GIÁ</label>
          <div><input id="checkout-coupon-code" value={couponCode} onChange={(event) => { setCouponCode(event.target.value); setAppliedCoupon(null); submissionRef.current = null; }} placeholder="Nhập mã giảm giá" maxLength={50} /><button type="button" onClick={applyCoupon} disabled={couponBusy || !couponCode.trim()}>{couponBusy ? '…' : 'ÁP DỤNG'}</button></div>
          {appliedCoupon && <p className="checkout-coupon-applied">Đã áp dụng {appliedCoupon.code} <button type="button" onClick={removeCoupon}>BỎ MÃ</button></p>}
        </div>
        <div className="checkout-summary-line"><span>Tạm tính ({cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)} sản phẩm)</span><strong>{money(subtotal)}</strong></div>
        <div className="checkout-summary-line"><span>Giảm giá</span><strong className="discount">−{money(discount)}</strong></div>
        <div className="checkout-summary-line"><span>Phí vận chuyển</span><strong>{Number.isSafeInteger(shippingFee) ? money(shippingFee) : 'Chưa xác định'}</strong></div>
        <div className="checkout-summary-total"><span>TỔNG CỘNG</span><strong>{total === null ? '—' : money(total)}</strong></div>
        {blockedItems.length > 0 && <p className="checkout-summary-warning">Có sản phẩm không còn khả dụng hoặc vượt tồn kho. Hãy quay lại giỏ hàng để điều chỉnh.</p>}
        {missingCartSnapshot && <p className="checkout-summary-warning">Giỏ hàng chưa có đủ thông tin đồng bộ. Vui lòng tải lại giỏ hàng.</p>}
        <button className="checkout-submit" type="submit" disabled={submitting || !cart.items.length || !addressId || blockedItems.length > 0 || missingCartSnapshot || !Number.isSafeInteger(shippingFee)}>
          {submitting ? 'ĐANG TẠO ĐƠN HÀNG…' : 'XÁC NHẬN ĐẶT HÀNG'}
        </button>
        <p className="checkout-summary-note">Chỉ các sản phẩm được chọn từ giỏ hàng mới được đưa vào đơn. Những sản phẩm khác vẫn được giữ nguyên trong giỏ.</p>
      </aside>
    </form>}
    <StoreFooter />
  </main>;
}
