import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import ErrorState from '../../components/ErrorState';
import ProductCard from '../../components/ProductCard';
import { PRODUCT_GRID_CLASS, ProductDetailSkeleton } from '../../components/Skeletons';
import { useAuth } from '../../context/auth-context';
import {
  addCustomerCartItem,
  getPublicProductById,
  listPublicProducts,
  resolveApiAssetUrl,
} from '../../services/api';
import { addGuestCartItem } from '../../services/guest-cart';
import { emitCartUpdated } from '../../utils/cart-events';
import { SHIRT_TYPE_LABELS, formatStorePrice } from '../../utils/format';

function sortProductVariants(variants) {
  const sizeOrder = ['S', 'M', 'L', 'XL'];
  return [...variants].sort((a, b) => {
    const sizeA = String(a.size || '').trim().toUpperCase();
    const sizeB = String(b.size || '').trim().toUpperCase();
    const indexA = sizeOrder.indexOf(sizeA);
    const indexB = sizeOrder.indexOf(sizeB);
    if (indexA !== -1 || indexB !== -1) {
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    }
    return sizeA.localeCompare(sizeB, 'vi');
  });
}

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { account, checkingSession } = useAuth();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loadedProductId, setLoadedProductId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getPublicProductById(productId, { signal: controller.signal }).then(async (result) => {
      const current = result.product || result;
      setProduct(current);
      setError('');
      setActiveImage(Math.max(0, (current.images || []).findIndex((image) => image.isPrimary)));
      const variants = sortProductVariants(current.variants || []);
      setSelectedVariant(variants[0]?.id || '');
      const relatedFilter = current.team?.id ? { teamId: current.team.id } : (current.category?.id ? { categoryId: current.category.id } : {});
      if (Object.keys(relatedFilter).length) {
        try {
          const relatedResult = await listPublicProducts({ ...relatedFilter, limit: 5, page: 1, sortBy: 'createdAt', sortOrder: 'desc' }, { signal: controller.signal });
          setRelated((relatedResult.items || []).filter((item) => item.id !== current.id).slice(0, 4));
        } catch (relatedError) {
          if (relatedError.name !== 'AbortError') setRelated([]);
        }
      }
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') { setProduct(null); setError(requestError.status === 404 ? 'Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.' : requestError.message); }
    }).finally(() => { if (!controller.signal.aborted) setLoadedProductId(productId); });
    return () => controller.abort();
  }, [productId, reloadKey]);
  async function handleAddToCart() {
    if (!selectedVariant) { setError('Sản phẩm hiện chưa có kích cỡ khả dụng.'); return; }
    if (checkingSession) return;
    if (account && account.role !== 'CUSTOMER') {
      setError('Giỏ hàng chỉ dành cho tài khoản khách hàng. Hãy đăng nhập bằng tài khoản khách hàng để tiếp tục.');
      return;
    }
    const selected = (product.variants || []).find((variant) => variant.id === selectedVariant);
    if (!selected) { setError('Kích cỡ đã chọn không còn khả dụng.'); return; }
    setAdding(true); setError('');
    try {
      if (!account) {
        addGuestCartItem({
          variantId: selected.id, productId: product.id, productName: product.name, productCode: product.productCode,
          size: selected.size, quantity, unitPrice: Number(product.price),
          imageUrl: images[0]?.imageUrl ? resolveApiAssetUrl(images[0].imageUrl) : '',
          teamName: product.team?.name || product.category?.name || '', seasonName: product.season?.name || '',
          shirtType: product.shirtType, productStatus: product.status, variantStatus: selected.status, stockQuantity: selected.stockQuantity,
        });
      } else {
        await addCustomerCartItem(selectedVariant, quantity);
      }
      emitCartUpdated();
      toast.success('Đã thêm sản phẩm vào giỏ hàng.', { action: { label: 'Xem giỏ hàng', onClick: () => navigate('/cart') } });
    } catch (requestError) {
      setError(requestError.message || 'Không thể thêm sản phẩm vào giỏ hàng.');
    } finally {
      setAdding(false);
    }
  }
  if (loadedProductId !== productId) return <main className="product-detail-shell theme-store"><ProductDetailSkeleton /></main>;
  if (error && !product) return <main className="product-detail-shell theme-store"><ErrorState title="Không mở được sản phẩm" message={error} onRetry={() => { setLoadedProductId(null); setReloadKey((value) => value + 1); }}><Button asChild size="sm"><Link to="/shop">Quay lại cửa hàng</Link></Button></ErrorState></main>;
  if (!product) return null;
  const images = product.images?.length ? product.images : (product.primaryImage ? [product.primaryImage] : []);
  const selectedImage = images[activeImage] || images[0];
  const imageUrl = selectedImage?.imageUrl ? resolveApiAssetUrl(selectedImage.imageUrl) : '';
  const variants = sortProductVariants(product.variants || []);
  const relatedProducts = related;
  return <main className="product-detail-shell theme-store">
    <div className="product-detail-breadcrumb"><Link to="/home">TRANG CHỦ</Link><span>/</span><Link to="/shop">CỬA HÀNG</Link><span>/</span><strong>{product.productCode}</strong></div>
    <section className="product-detail-grid">
      <div className="product-gallery">
        <div className="product-gallery-main">{imageUrl ? <img src={imageUrl} alt={product.name} /> : <div className="product-gallery-placeholder" aria-hidden="true"><strong>12SPORT</strong><span>FOOTBALL APPAREL</span></div>}</div>
        {images.length > 1 && <div className="product-gallery-thumbs">{images.map((image, index) => <button type="button" key={image.id || image.imageUrl} className={index === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(index)} aria-label={`Xem ảnh ${index + 1}`}><img src={resolveApiAssetUrl(image.imageUrl)} alt={`${product.name} - ảnh ${index + 1}`} /></button>)}</div>}
      </div>
      <div className="product-detail-info">
        <span className="product-detail-vendor">{product.team?.name || product.category?.name || '12SPORT COLLECTION'}</span>
        <h1>{product.name}</h1>
        <strong className="product-detail-price">{formatStorePrice(product.price)}</strong>
        <div className="product-size-block"><div><span>Kích cỡ</span></div><div className="product-size-options">{variants.map((variant) => <button type="button" key={variant.id} className={selectedVariant === variant.id ? 'is-selected' : ''} aria-pressed={selectedVariant === variant.id} onClick={() => { setSelectedVariant(variant.id); setError(''); }}>{variant.size}</button>)}</div>{variants.length === 0 && <p className="product-no-size">Hiện chưa có kích cỡ khả dụng.</p>}</div>
        <button className="product-size-guide-trigger" type="button" onClick={() => setShowSizeGuide(true)}>Xem bảng kích cỡ</button>
        {showSizeGuide && <div className="size-guide-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSizeGuide(false); }}>
          <section className="size-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">
            <div className="size-guide-heading"><div><span className="section-kicker">12SPORT / SIZE GUIDE</span><h2 id="size-guide-title">BẢNG KÍCH CỠ</h2><p>Thông số tham khảo khi chọn áo bóng đá.</p></div><button type="button" className="size-guide-close" onClick={() => setShowSizeGuide(false)} aria-label="Đóng bảng kích cỡ">×</button></div>
            <div className="size-guide-table-wrap"><table className="size-guide-table">
              <thead><tr><th>SIZE</th><th>CHIỀU CAO</th><th>VÒNG NGỰC</th><th>NGANG ÁO</th><th>DÀI ÁO</th></tr></thead>
              <tbody>
                <tr><th>S</th><td>160–165 cm</td><td>84–90 cm</td><td>48 cm</td><td>68 cm</td></tr>
                <tr><th>M</th><td>165–170 cm</td><td>90–96 cm</td><td>50 cm</td><td>70 cm</td></tr>
                <tr><th>L</th><td>170–175 cm</td><td>96–102 cm</td><td>52 cm</td><td>72 cm</td></tr>
                <tr><th>XL</th><td>175–180 cm</td><td>102–108 cm</td><td>54 cm</td><td>74 cm</td></tr>
              </tbody>
            </table></div>
            <div className="size-guide-note"><strong>LƯU Ý</strong><p>Ngang áo được đo khi đặt áo phẳng, từ mép nách bên này sang bên kia. Vòng ngực là số đo cơ thể. Bảng size mang tính tham khảo; số đo thực tế có thể chênh lệch nhẹ tùy mẫu áo và form sản phẩm.</p></div>
            <button type="button" className="size-guide-done" onClick={() => setShowSizeGuide(false)}>ĐÃ HIỂU</button>
          </section>
        </div>}
        <span className="product-quantity-label">Số lượng</span>
        <div className="product-buy-row"><div className="product-quantity"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><span>{quantity}</span><button type="button" aria-label="Tăng số lượng" disabled={quantity >= 99} onClick={() => setQuantity((value) => Math.min(99, value + 1))}>+</button></div><button className="product-add-button" type="button" disabled={adding || checkingSession || variants.length === 0} onClick={handleAddToCart}>{adding ? 'Đang thêm…' : 'Thêm vào giỏ hàng'}</button></div>
        {error && <p className="product-detail-error" role="alert">{error}</p>}
        <div className="product-detail-sections">
          {product.description && <details open><summary>Mô tả sản phẩm</summary><p>{product.description}</p></details>}
          <details open><summary>Thông tin áo</summary><dl>
            <div><dt>Mã sản phẩm</dt><dd>{product.productCode}</dd></div>
            <div><dt>Đội bóng</dt><dd>{product.team?.name || product.category?.name || '12SPORT COLLECTION'}</dd></div>
            <div><dt>Loại áo</dt><dd>{SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType}</dd></div>
            <div><dt>Mùa giải</dt><dd>{product.season?.name || 'FOOTBALL COLLECTION'}</dd></div>
          </dl></details>
        </div>
      </div>
    </section>
    {relatedProducts.length > 0 && <section className="product-related"><div className="shop-heading"><div><span className="section-kicker">KEEP EXPLORING</span><h2>SẢN PHẨM LIÊN QUAN</h2></div><Link to="/shop">XEM TẤT CẢ ↗</Link></div><div className={PRODUCT_GRID_CLASS}>{relatedProducts.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}
    <div className="product-detail-back"><Link to="/shop">← TIẾP TỤC KHÁM PHÁ CỬA HÀNG</Link></div>
  </main>;
}
