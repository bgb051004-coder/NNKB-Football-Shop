import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/auth-context';
import { addCustomerCartItem, resolveApiAssetUrl } from '../services/api';
import { addGuestCartItem } from '../services/guest-cart';
import { emitCartUpdated } from '../utils/cart-events';

/** Thêm một cỡ áo vào giỏ của khách hoặc giỏ tạm. quiet: không hiện thông báo. addToCart trả true khi xong; lỗi nằm ở error. */
export function useAddToCart(product) {
  const navigate = useNavigate();
  const { account, checkingSession } = useAuth();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  async function addToCart(variant, quantity = 1, { quiet = false } = {}) {
    if (!variant) { setError('Hãy chọn kích cỡ.'); return false; }
    setAdding(true);
    setError('');
    try {
      if (account) await addCustomerCartItem(variant.id, quantity);
      else {
        const image = product.images?.find((item) => item.isPrimary) || product.images?.[0] || product.primaryImage;
        addGuestCartItem({
          variantId: variant.id, productId: product.id, productName: product.name, productCode: product.productCode,
          size: variant.size, quantity, unitPrice: Number(product.price),
          imageUrl: image?.imageUrl ? resolveApiAssetUrl(image.imageUrl) : '',
          teamName: product.team?.name || product.category?.name || '', seasonName: product.season?.name || '',
          shirtType: product.shirtType, productStatus: product.status, variantStatus: variant.status, stockQuantity: variant.stockQuantity,
        });
      }
      emitCartUpdated();
      if (!quiet) toast.success(`Đã thêm ${quantity} áo cỡ ${variant.size} vào giỏ.`, { action: { label: 'Xem giỏ hàng', onClick: () => navigate('/cart') } });
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setAdding(false);
    }
  }
  return { addToCart, adding, error, clearError: () => setError(''), disabled: adding || checkingSession, isStaff: Boolean(account) && account.role !== 'CUSTOMER' };
}
