import { useEffect, useState } from 'react';
import { ShoppingBagIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { ListSkeleton } from '../../components/Skeletons';
import { useAuth } from '../../context/auth-context';
import {
  clearCustomerCart,
  deleteCustomerCartItem,
  getCustomerCart,
  updateCustomerCartItem,
} from '../../services/api';
import {
  clearGuestCart,
  getGuestCartSnapshot,
  removeGuestCartItem,
  updateGuestCartItem,
} from '../../services/guest-cart';
import { emitCartUpdated } from '../../utils/cart-events';
import { formatStorePrice } from '../../utils/format';

export default function CartPage() {
  const navigate = useNavigate();
  const { account, checkingSession, cartSyncWarning } = useAuth();
  const isCustomer = account?.role === 'CUSTOMER';
  const [cart, setCart] = useState({ items: [], subtotal: 0, warnings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busyItemId, setBusyItemId] = useState('');
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (checkingSession) return undefined;
    const controller = new AbortController();
    if (isCustomer) {
      getCustomerCart({ signal: controller.signal }).then((snapshot) => {
        if (!controller.signal.aborted) setCart(snapshot || { items: [], subtotal: 0, warnings: [] });
      }).catch((requestError) => {
        if (requestError.name !== 'AbortError') setLoadError(requestError.message || 'Không thể tải giỏ hàng.');
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    } else {
      const timer = window.setTimeout(() => {
        try {
          setCart(getGuestCartSnapshot());
        } catch (storageError) {
          setLoadError(storageError.message || 'Không thể đọc giỏ hàng tạm.');
        } finally {
          setLoading(false);
        }
      }, 0);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    return () => controller.abort();
  }, [checkingSession, isCustomer, refreshKey]);

  function reloadCart() {
    setError(''); setLoadError(''); setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  const displayNotice = notice || cartSyncWarning;

  async function changeQuantity(item, quantity) {
    if (quantity < 1 || quantity > 99 || busyItemId) return;
    const itemId = item.cartItemId || item.variantId;
    setBusyItemId(itemId); setError(''); setNotice('');
    try {
      if (isCustomer) {
        const snapshot = await updateCustomerCartItem(item.cartItemId, quantity);
        setCart(snapshot || { items: [], subtotal: 0, warnings: [] });
      } else setCart(updateGuestCartItem(item.variantId, quantity));
      emitCartUpdated();
    } catch (requestError) { setError(requestError.message || 'Không thể cập nhật số lượng.'); }
    finally { setBusyItemId(''); }
  }

  async function removeItem(item) {
    if (busyItemId) return;
    const itemId = item.cartItemId || item.variantId;
    setBusyItemId(itemId); setError(''); setNotice('');
    try {
      if (isCustomer) {
        await deleteCustomerCartItem(item.cartItemId);
        setCart((current) => {
          const items = current.items.filter((entry) => entry.cartItemId !== item.cartItemId);
          return { ...current, items, subtotal: items.reduce((sum, entry) => sum + Number(entry.lineTotal || 0), 0), warnings: (current.warnings || []).filter((entry) => entry.variantId !== item.variantId) };
        });
      } else setCart(removeGuestCartItem(item.variantId));
      emitCartUpdated();
      toast.success('Đã xóa sản phẩm khỏi giỏ hàng.');
    } catch (requestError) { setError(requestError.message || 'Không thể xóa sản phẩm khỏi giỏ hàng.'); }
    finally { setBusyItemId(''); }
  }

  async function emptyCart() {
    if (!cart.items.length || clearing) return;
    if (!window.confirm('Bạn có chắc muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) return;
    setClearing(true); setError(''); setNotice('');
    try {
      if (isCustomer) await clearCustomerCart();
      else clearGuestCart();
      emitCartUpdated();
      setCart({ items: [], subtotal: 0, warnings: [] });
      toast.success('Đã làm trống giỏ hàng.');
    } catch (requestError) { setError(requestError.message || 'Không thể làm trống giỏ hàng.'); }
    finally { setClearing(false); }
  }

  function handleCheckout() {
    if (!account) {
      setNotice('Để tiếp tục đặt hàng, bạn cần đăng nhập hoặc tạo tài khoản. Giỏ hàng tạm vẫn được giữ nguyên.');
      return;
    }
    if (hasBlockedItems) {
      setNotice('Vui lòng xử lý các sản phẩm chưa khả dụng trước khi đặt hàng.');
      return;
    }
    navigate('/checkout');
  }

  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const hasBlockedItems = cart.items.some((item) => !item.canCheckout);
  return <main className="cart-page">
    <div className="cart-page-top"><div><span className="section-kicker">12SPORT / YOUR SELECTION</span><h1>GIỎ HÀNG<br/><em>CỦA BẠN.</em></h1><p>{account ? 'Kiểm tra lựa chọn của bạn trước khi tiếp tục.' : 'Giỏ hàng tạm được lưu trên trình duyệt của bạn.'}</p></div><Link to="/shop">← TIẾP TỤC MUA SẮM</Link></div>
    <div className="cart-page-rule"/>
    {error && <ErrorState inline message={error} onRetry={reloadCart} retryLabel="Tải lại" className="mb-6" />}
    {displayNotice && <div className="cart-alert cart-alert-success" role="status">{displayNotice}{!account && displayNotice.includes('đăng nhập') && <> <Link to="/login">ĐĂNG NHẬP ↗</Link></>}</div>}
    {loading ? <ListSkeleton label="Đang tải giỏ hàng…" /> : loadError ? <ErrorState title="Không tải được giỏ hàng" message={loadError} onRetry={reloadCart} /> : cart.items.length === 0 ? <EmptyState icon={ShoppingBagIcon} title="Giỏ hàng đang trống" description="Chọn chiếc áo tiếp theo của bạn trong cửa hàng."><Button asChild><Link to="/shop">Xem cửa hàng</Link></Button></EmptyState> : <>
      <div className="cart-content-grid">
        <section className="cart-items-panel" aria-label="Sản phẩm trong giỏ hàng">
          <div className="cart-items-heading"><strong>SẢN PHẨM ĐÃ CHỌN</strong><span>{itemCount} MÓN</span><button type="button" onClick={emptyCart} disabled={clearing || Boolean(busyItemId)}>{clearing ? 'ĐANG XÓA…' : 'XÓA TẤT CẢ'}</button></div>
          {cart.items.map((item) => {
            const itemId = item.cartItemId || item.variantId;
            const image = item.imageUrl || '';
            const productPath = item.productId ? '/products/' + item.productId : '/shop';
            return <article className="cart-item" key={itemId}>
              <Link className="cart-item-art" to={productPath} aria-label={'Xem ' + item.productName}>{image ? <img src={image} alt={item.productName} /> : <><strong>12</strong><span>SPORT</span></>}</Link>
              <div className="cart-item-info"><span className="cart-item-kicker">{item.teamName || 'FOOTBALL APPAREL'} / {item.size}</span><Link to={productPath} className="cart-item-name">{item.productName}</Link><span className="cart-item-size">KÍCH CỠ: <strong>{item.size}</strong></span>{!item.canCheckout && <p className="cart-item-warning" role="alert">{item.warningMessage || 'Sản phẩm hiện chưa thể đặt hàng.'}</p>}<button className="cart-item-remove" type="button" disabled={busyItemId === itemId} onClick={() => removeItem(item)}>XÓA SẢN PHẨM</button></div>
              <div className="cart-item-controls"><strong className="cart-item-price">{formatStorePrice(item.unitPrice)}</strong><div className="cart-quantity"><button type="button" aria-label="Giảm số lượng" disabled={item.quantity <= 1 || Boolean(busyItemId)} onClick={() => changeQuantity(item, item.quantity - 1)}>−</button><span>{busyItemId === itemId ? '…' : item.quantity}</span><button type="button" aria-label="Tăng số lượng" disabled={item.quantity >= 99 || Boolean(busyItemId)} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button></div><strong className="cart-line-total">{formatStorePrice(item.lineTotal)}</strong></div>
            </article>;
          })}
        </section>
        <aside className="cart-summary">
          <span className="section-kicker">ORDER SUMMARY</span><h2>TỔNG QUAN</h2>
          <div className="cart-summary-line"><span>Tạm tính ({itemCount} sản phẩm)</span><strong>{formatStorePrice(cart.subtotal)}</strong></div>
          <div className="cart-summary-line"><span>Phí vận chuyển</span><strong>Được tính ở bước tiếp theo</strong></div>
          <div className="cart-summary-total"><span>TỔNG TẠM TÍNH</span><strong>{formatStorePrice(cart.subtotal)}</strong></div>
          {hasBlockedItems && <p className="cart-summary-warning">Có sản phẩm không còn khả dụng hoặc vượt tồn kho. Hãy điều chỉnh giỏ hàng trước khi đặt hàng.</p>}
          <button className="cart-checkout-button" type="button" disabled={Boolean(account) && hasBlockedItems} onClick={handleCheckout}>TIẾP TỤC ĐẶT HÀNG</button>
          <p className="cart-summary-note">{account ? 'Thanh toán khi nhận hàng (COD). Kiểm tra địa chỉ và tổng tiền ở bước xác nhận.' : 'Bạn có thể thêm sản phẩm vào giỏ hàng mà chưa cần đăng nhập. Đăng nhập chỉ bắt buộc khi đặt hàng.'}</p>
        </aside>
      </div>
    </>}
  </main>;
}
