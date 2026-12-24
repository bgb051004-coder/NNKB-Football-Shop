import { useEffect, useState } from 'react';
import ErrorState from '../ErrorState';
import { PanelSkeleton } from '../Skeletons';
import { getAdminProduct, resolveApiAssetUrl } from '../../services/api';
import { SHIRT_TYPE_LABELS, formatDate, formatPrice } from '../../utils/format';

export default function AdminProductDetailDialog({ productId, onClose, onEdit }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminProduct(productId)
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [productId]);

  const product = data?.product;
  const totalStock = (data?.variants || []).reduce((total, variant) => total + variant.stockQuantity, 0);
  const images = [...(data?.images || [])].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  return (
    <div className="modal-backdrop-custom" role="presentation" onClick={onClose}>
      <section className="catalog-dialog product-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="product-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">PRODUCT DETAIL</span><h2 id="product-detail-title">{product?.name || 'Chi tiết sản phẩm'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" onClick={onClose} /></div>
        {error && <ErrorState inline message={error} />}
        {!product && !error && <PanelSkeleton cards={0} label="Đang tải dữ liệu sản phẩm…" />}
        {product && <>
          <div className="product-detail-images">
            {images.map((image) => <img key={image.id} src={resolveApiAssetUrl(image.imageUrl)} alt={image.isPrimary ? 'Ảnh chính của ' + product.name : 'Ảnh của ' + product.name} />)}
            {!images.length && <p className="product-editor-note">Sản phẩm chưa có ảnh.</p>}
          </div>
          <dl className="product-detail-list">
            <div><dt>Mã sản phẩm</dt><dd>{product.productCode}</dd></div>
            <div><dt>Trạng thái</dt><dd>{product.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}</dd></div>
            <div><dt>Danh mục</dt><dd>{product.category?.name || '—'}</dd></div>
            <div><dt>Loại áo</dt><dd>{SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType}</dd></div>
            <div><dt>Đội bóng</dt><dd>{product.team?.name || '—'}</dd></div>
            <div><dt>Mùa giải</dt><dd>{product.season?.name || '—'}</dd></div>
            <div><dt>Giá bán</dt><dd>{formatPrice(product.price)}</dd></div>
            <div><dt>Tổng số lượng</dt><dd>{totalStock.toLocaleString('vi-VN')} {product.unit}</dd></div>
            <div><dt>Ngày tạo</dt><dd>{formatDate(product.createdAt)}</dd></div>
            <div><dt>Ngày cập nhật</dt><dd>{formatDate(product.updatedAt)}</dd></div>
            <div className="product-editor-wide"><dt>Mô tả</dt><dd className="product-detail-description">{product.description || '—'}</dd></div>
          </dl>
          <div className="product-editor-section"><h3>Tồn kho theo kích cỡ</h3>
            <div className="product-variant-chips mt-2">{data.variants.map((variant) => <span key={variant.id}>{variant.size}: {variant.stockQuantity.toLocaleString('vi-VN')}{variant.status === 'INACTIVE' ? ' (đã tắt)' : ''}</span>)}</div>
          </div>
        </>}
        <div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" onClick={onClose}>Đóng</button><button className="btn btn-primary" type="button" disabled={!product} onClick={onEdit}>Sửa sản phẩm</button></div>
      </section>
    </div>
  );
}
