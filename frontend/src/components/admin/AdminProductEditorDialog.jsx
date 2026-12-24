import { useEffect, useRef, useState } from 'react';
import { PanelSkeleton } from '../Skeletons';
import {
  adjustAdminVariantStock,
  createAdminProduct,
  createAdminVariant,
  deleteAdminVariant,
  getAdminProduct,
  getAdminProductImageHistory,
  resolveApiAssetUrl,
  retryAdminProductImageEmbedding,
  updateAdminProduct,
  updateAdminVariantStatus,
} from '../../services/api';
import { VND_INPUT_STEP, formatDate, isValidVndAmount } from '../../utils/format';

const PRODUCT_UNIT_SUGGESTIONS = ['Cái', 'Bộ', 'Chiếc', 'Combo'];

export default function AdminProductEditorDialog({ productId, catalogOptions, onClose, onSaved }) {
  const [loading, setLoading] = useState(Boolean(productId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ name: '', description: '', categoryId: '', teamId: '', seasonId: '', shirtType: 'HOME', price: '0', unit: 'Cái' });
  const [originalProduct, setOriginalProduct] = useState(null);
  const [originalPrimaryImageId, setOriginalPrimaryImageId] = useState('');
  const [variants, setVariants] = useState([{ size: 'S', stockQuantity: '0' }, { size: 'M', stockQuantity: '0' }, { size: 'L', stockQuantity: '0' }, { size: 'XL', stockQuantity: '0' }]);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [primaryImageId, setPrimaryImageId] = useState('');
  const [stockDrafts, setStockDrafts] = useState({});
  const [variantBusyId, setVariantBusyId] = useState(null);
  const [newVariantSize, setNewVariantSize] = useState('');
  const [imageHistory, setImageHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const formRef = useRef(null);

  // Trong biểu mẫu, Alt + S và Esc phải dùng được cả khi con trỏ đang ở ô nhập.
  useEffect(() => {
    function handleEditorShortcut(event) {
      if (saving || event.repeat) return;
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyS') {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    }
    window.addEventListener('keydown', handleEditorShortcut);
    return () => window.removeEventListener('keydown', handleEditorShortcut);
  }, [saving, onClose]);

  useEffect(() => {
    if (!productId) return undefined;
    let active = true;
    getAdminProduct(productId).then((data) => {
      if (!active) return;
      const product = data.product;
      setOriginalProduct(product);
      setDraft({
        name: product.name || '',
        description: product.description || '',
        categoryId: product.categoryId,
        teamId: product.teamId,
        seasonId: product.seasonId || '',
        shirtType: product.shirtType,
        price: String(product.price),
        unit: product.unit
      });
      setVariants(data.variants || []);
      setStockDrafts(Object.fromEntries((data.variants || []).map((variant) => [variant.id, String(variant.stockQuantity)])));
      setExistingImages(data.images || []);
      const primaryId = data.images?.find((image) => image.isPrimary)?.id || '';
      setPrimaryImageId(primaryId);
      setOriginalPrimaryImageId(primaryId);
    }).catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

  function setField(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function saveVariantStock(variant) {
    const quantity = Number(stockDrafts[variant.id]);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 2147483647) {
      setError('Tồn kho phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    if (quantity === variant.stockQuantity) return;
    setVariantBusyId(variant.id); setError('');
    try {
      await adjustAdminVariantStock(productId, variant.id, quantity);
      setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, stockQuantity: quantity } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }
  async function addExistingProductVariant() {
    const size = newVariantSize.trim().toUpperCase();
    if (!size || size.length > 10) { setError('Kích cỡ phải có từ 1 đến 10 ký tự.'); return; }
    if (variants.some((item) => item.size.toUpperCase() === size)) { setError('Kích cỡ này đã tồn tại.'); return; }
    if (variants.length >= 20) { setError('Mỗi sản phẩm được tối đa 20 biến thể.'); return; }
    setVariantBusyId('create'); setError('');
    try { const result = await createAdminVariant(productId, size); setVariants((current) => [...current, result.variant].sort((a, b) => a.size.localeCompare(b.size))); setStockDrafts((current) => ({ ...current, [result.variant.id]: '0' })); setNewVariantSize(''); }
    catch (e) { setError(e.message); } finally { setVariantBusyId(null); }
  }
  async function removeExistingProductVariant(variant) {
    if (!window.confirm(`Xóa biến thể size ${variant.size}? Chỉ xóa được biến thể chưa có lịch sử kho, giỏ hàng hoặc đơn hàng và tồn kho bằng 0.`)) return;
    setVariantBusyId(variant.id); setError('');
    try { await deleteAdminVariant(productId, variant.id); setVariants((current) => current.filter((item) => item.id !== variant.id)); setStockDrafts((current) => { const next = { ...current }; delete next[variant.id]; return next; }); }
    catch (e) { setError(e.message); } finally { setVariantBusyId(null); }
  }
  async function toggleVariantStatus(variant) {
    setVariantBusyId(variant.id); setError('');
    try {
      const next = variant.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await updateAdminVariantStatus(productId, variant.id, next);
      setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, status: next } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }
  async function openImageHistory(image) {
    setHistoryLoading(true); setImageHistory(null); setError('');
    try {
      const data = await getAdminProductImageHistory(productId, image.id, { page: 1, limit: 10 });
      setImageHistory({ image, ...data });
    } catch (e) { setError(e.message); }
    finally { setHistoryLoading(false); }
  }
  async function retryImageEmbedding(image) {
    setVariantBusyId(image.id); setError('');
    try {
      await retryAdminProductImageEmbedding(productId, image.id);
      setExistingImages((current) => current.map((item) => item.id === image.id ? { ...item, embeddingStatus: 'PROCESSING' } : item));
    } catch (e) { setError(e.message); }
    finally { setVariantBusyId(null); }
  }

  function addVariant() {
    if (variants.length >= 20) return;
    setVariants((current) => [...current, { size: '', stockQuantity: '0' }]);
  }
  function updateVariant(index, key, value) {
    setVariants((current) => current.map((variant, i) => i === index ? { ...variant, [key]: value } : variant));
  }
  function removeVariant(index) {
    setVariants((current) => current.filter((_, i) => i !== index));
  }
  function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const total = (productId ? existingImages.length - removeImageIds.length : 0) + newFiles.length + files.length;
    if (total > 10 || newFiles.length + files.length > 10) {
      setError('Mỗi sản phẩm được quản lý tối đa 10 ảnh.');
      return;
    }
    const invalid = files.find((file) => !['image/jpeg', 'image/png'].includes(file.type) || file.size > 10 * 1024 * 1024);
    if (invalid) {
      setError('Ảnh phải là JPG/PNG và không vượt quá 10 MB mỗi file.');
      return;
    }
    setError('');
    const next = files.map((file, index) => ({ file, clientId: 'upload-' + Date.now() + '-' + newFiles.length + '-' + index }));
    setNewFiles((current) => [...current, ...next]);
    if (!primaryImageId && (existingImages.length - removeImageIds.length === 0)) setPrimaryImageId(next[0].clientId);
  }
  function toggleRemoveImage(image) {
    const removing = !removeImageIds.includes(image.id);
    const next = removing ? [...removeImageIds, image.id] : removeImageIds.filter((id) => id !== image.id);
    setRemoveImageIds(next);
    if (removing && primaryImageId === image.id) {
      const replacement = existingImages.find((item) => item.id !== image.id && !next.includes(item.id));
      setPrimaryImageId(replacement?.id || newFiles[0]?.clientId || '');
    }
    if (!removing && !primaryImageId) setPrimaryImageId(image.id);
  }
  function removeNewFile(clientId) {
    setNewFiles((current) => current.filter((item) => item.clientId !== clientId));
    if (primaryImageId === clientId) {
      const nextFile = newFiles.find((item) => item.clientId !== clientId);
      const nextImage = existingImages.find((item) => !removeImageIds.includes(item.id));
      setPrimaryImageId(nextFile?.clientId || nextImage?.id || '');
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    const price = Number(draft.price);
    if (!isValidVndAmount(price) || price > 2147483647) {
      setError('Giá bán phải là bội số của 1.000 VND và không vượt quá 2.147.483.647.');
      return;
    }
    if (!draft.name.trim() || !draft.categoryId || !draft.teamId) {
      setError('Vui lòng nhập tên sản phẩm, danh mục và đội bóng.');
      return;
    }
    const unit = draft.unit.trim();
    if (!unit || unit.length > 30) { setError('Đơn vị tính phải có từ 1 đến 30 ký tự.'); return; }
    const form = new FormData();
    if (!productId) {
      form.append('name', draft.name.trim());
      form.append('description', draft.description);
      form.append('categoryId', draft.categoryId);
      form.append('teamId', draft.teamId);
      form.append('seasonId', draft.seasonId);
      form.append('shirtType', draft.shirtType);
      form.append('price', String(price));
      form.append('unit', unit);
      if (!newFiles.length) { setError('Cần tải lên ít nhất một ảnh sản phẩm.'); return; }
      if (!variants.length || variants.length > 20) { setError('Sản phẩm cần từ 1 đến 20 biến thể kích cỡ.'); return; }
      const normalizedVariants = variants.map((variant) => ({
        size: String(variant.size || '').trim().toUpperCase(),
        stockQuantity: variant.stockQuantity === '' ? Number.NaN : Number(variant.stockQuantity)
      }));
      if (normalizedVariants.some((variant) => !variant.size || variant.size.length > 10 || !Number.isSafeInteger(variant.stockQuantity) || variant.stockQuantity < 0 || variant.stockQuantity > 2147483647)
        || new Set(normalizedVariants.map((variant) => variant.size)).size !== normalizedVariants.length) {
        setError('Kiểm tra lại kích cỡ (không trùng) và số lượng tồn của từng biến thể.');
        return;
      }
      form.append('variants', JSON.stringify(normalizedVariants));
      const selectedPrimary = primaryImageId || newFiles[0].clientId;
      form.append('imageMetadata', JSON.stringify(newFiles.map((item, index) => ({
        clientId: item.clientId, displayOrder: index, isPrimary: item.clientId === selectedPrimary
      }))));
    } else {
      if (!originalProduct) { setError('Chưa tải được dữ liệu sản phẩm để cập nhật.'); return; }
      const changed = [];
      if (draft.name.trim() !== originalProduct.name) changed.push(['name', draft.name.trim()]);
      if (draft.description !== (originalProduct.description || '')) changed.push(['description', draft.description]);
      if (draft.categoryId !== originalProduct.categoryId) changed.push(['categoryId', draft.categoryId]);
      if (draft.teamId !== originalProduct.teamId) changed.push(['teamId', draft.teamId]);
      if (draft.seasonId !== (originalProduct.seasonId || '')) changed.push(['seasonId', draft.seasonId]);
      if (draft.shirtType !== originalProduct.shirtType) changed.push(['shirtType', draft.shirtType]);
      if (price !== Number(originalProduct.price)) changed.push(['price', String(price)]);
      if (unit !== originalProduct.unit) changed.push(['unit', unit]);
      changed.forEach(([key, value]) => form.append(key, value));
      const remainingCount = existingImages.length - removeImageIds.length + newFiles.length;
      if (remainingCount < 1) { setError('Sản phẩm phải còn ít nhất một ảnh.'); return; }
      const primaryChanged = primaryImageId !== originalPrimaryImageId;
      if (!changed.length && !newFiles.length && !removeImageIds.length && !primaryChanged) {
        setError('Không có thay đổi nào để lưu.');
        return;
      }
      form.append('removeImageIds', JSON.stringify(removeImageIds));
      if (newFiles.length) {
        form.append('imageMetadata', JSON.stringify(newFiles.map((item) => ({ clientId: item.clientId }))));
      }
      if (primaryChanged && primaryImageId) form.append('primaryImageId', primaryImageId);
    }
    newFiles.forEach((item) => form.append('images', item.file));
    setSaving(true);
    try {
      if (productId) await updateAdminProduct(productId, form);
      else await createAdminProduct(form);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const activeCategories = catalogOptions.categories.filter((item) => item.status === 'ACTIVE' || item.id === draft.categoryId);
  const activeTeams = catalogOptions.teams.filter((item) => item.status === 'ACTIVE' || item.id === draft.teamId);
  const activeSeasons = catalogOptions.seasons.filter((item) => item.status === 'ACTIVE' || item.id === draft.seasonId);
  return (
    <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && onClose()}>
      <section className="catalog-dialog product-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="product-editor-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">PRODUCT MANAGEMENT</span><h2 id="product-editor-title">{productId ? 'Chỉnh sửa sản phẩm' : 'Tạo sản phẩm mới'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={saving} onClick={onClose} /></div>
        {loading ? <PanelSkeleton cards={0} label="Đang tải dữ liệu sản phẩm…" /> : <form ref={formRef} onSubmit={submit}>
          <div className="product-editor-grid">
            <div className="product-editor-wide"><label htmlFor="product-edit-name">Tên sản phẩm</label><input id="product-edit-name" className="form-control" maxLength="200" required value={draft.name} onChange={(e) => setField('name', e.target.value)} /></div>
            <div><label htmlFor="product-edit-category">Danh mục</label><select id="product-edit-category" className="form-select" required value={draft.categoryId} onChange={(e) => setField('categoryId', e.target.value)}><option value="">Chọn danh mục</option>{activeCategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.status === 'INACTIVE' ? ' (đã ngừng)' : ''}</option>)}</select></div>
            <div><label htmlFor="product-edit-team">Đội bóng</label><select id="product-edit-team" className="form-select" required value={draft.teamId} onChange={(e) => setField('teamId', e.target.value)}><option value="">Chọn đội bóng</option>{activeTeams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            <div><label htmlFor="product-edit-season">Mùa giải</label><select id="product-edit-season" className="form-select" value={draft.seasonId} onChange={(e) => setField('seasonId', e.target.value)}><option value="">Không chọn</option>{activeSeasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            <div><label htmlFor="product-edit-shirt">Loại áo</label><select id="product-edit-shirt" className="form-select" value={draft.shirtType} onChange={(e) => setField('shirtType', e.target.value)}><option value="HOME">Sân nhà</option><option value="AWAY">Sân khách</option><option value="THIRD">Áo thứ ba</option><option value="GOALKEEPER">Thủ môn</option><option value="TRAINING">Tập luyện</option></select></div>
            <div><label htmlFor="product-edit-price">Giá bán (VND)</label><input id="product-edit-price" className="form-control" type="number" min="0" max="2147483647" step={VND_INPUT_STEP} required value={draft.price} onChange={(e) => setField('price', e.target.value)} /><small className="product-editor-note">Nhập theo bội số 1.000 VND (ví dụ: 150000).</small></div>
            <div><label htmlFor="product-edit-unit">Đơn vị tính</label><input id="product-edit-unit" className="form-control" list="product-unit-options" maxLength="30" required value={draft.unit} onChange={(e) => setField('unit', e.target.value)} /><datalist id="product-unit-options">{PRODUCT_UNIT_SUGGESTIONS.map((unit) => <option key={unit} value={unit} />)}</datalist></div>
            <div className="product-editor-wide"><label htmlFor="product-edit-description">Mô tả</label><textarea id="product-edit-description" className="form-control" rows="3" maxLength="2000" value={draft.description} onChange={(e) => setField('description', e.target.value)} /></div>
          </div>
          {!productId && <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Biến thể kích cỡ và tồn kho</h3><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variants.length >= 20} onClick={addVariant}>＋ Thêm kích cỡ</button></div>
            {variants.map((variant, index) => <div className="product-variant-row" key={index}><input className="form-control" aria-label="Kích cỡ" maxLength="10" placeholder="Size" value={variant.size} onChange={(e) => updateVariant(index, 'size', e.target.value)} /><input className="form-control" aria-label="Số lượng tồn" type="number" min="0" max="2147483647" step="1" value={variant.stockQuantity} onChange={(e) => updateVariant(index, 'stockQuantity', e.target.value)} /><button className="btn btn-sm btn-outline-danger" type="button" disabled={variants.length <= 1} onClick={() => removeVariant(index)}>Xóa</button></div>)}
          </div>}
          {productId && <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Biến thể hiện có</h3><span className="product-editor-note">{variants.length}/20 biến thể</span></div><p className="product-editor-note">Có thể thêm size mới. Chỉ xóa cứng biến thể chưa có đơn hàng, giỏ hàng hoặc lịch sử tồn kho và đang có tồn kho bằng 0; biến thể đã phát sinh dữ liệu chỉ có thể tắt để bảo toàn lịch sử.</p><div className="product-variant-row"><input className="form-control" maxLength="10" value={newVariantSize} onChange={(e) => setNewVariantSize(e.target.value)} placeholder="Size mới (VD: XXL)" aria-label="Kích cỡ mới" disabled={variantBusyId==='create' || variants.length>=20} /><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variantBusyId==='create' || variants.length>=20 || !newVariantSize.trim()} onClick={addExistingProductVariant}>{variantBusyId==='create'?'Đang thêm…':'＋ Thêm size'}</button></div><div className="product-variant-management">{variants.map((variant) => <div className="product-variant-manage-row" key={variant.id}><strong>{variant.size}</strong><input className="form-control" type="number" min="0" max="2147483647" step="1" aria-label={'Tồn kho '+variant.size} value={stockDrafts[variant.id] ?? String(variant.stockQuantity)} onChange={(e) => setStockDrafts((current) => ({ ...current, [variant.id]: e.target.value }))} /><button className="btn btn-sm btn-outline-secondary" type="button" disabled={variantBusyId===variant.id} onClick={() => saveVariantStock(variant)}>Lưu tồn</button><button className={'btn btn-sm '+(variant.status==='ACTIVE'?'btn-outline-danger':'btn-outline-success')} type="button" disabled={variantBusyId===variant.id} onClick={() => toggleVariantStatus(variant)}>{variant.status==='ACTIVE'?'Tắt':'Bật'}</button><button className="btn btn-sm btn-outline-danger" type="button" disabled={variantBusyId===variant.id} onClick={() => removeExistingProductVariant(variant)}>Xóa</button></div>)}</div></div>}
          <div className="product-editor-section"><div className="product-editor-section-heading"><h3>Hình ảnh sản phẩm</h3><label className="btn btn-sm btn-outline-secondary product-file-label">＋ Thêm ảnh<input type="file" accept="image/jpeg,image/png" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} /></label></div>
            <p className="product-editor-note">JPG/PNG, tối đa 10 MB mỗi ảnh và tối đa 10 ảnh/sản phẩm. Ảnh mới sẽ được tạo embedding tự động sau khi lưu.</p>
            <div className="product-image-editor-grid">
              {existingImages.map((image) => <div className={'product-image-editor-card ' + (removeImageIds.includes(image.id) ? 'is-removed' : '')} key={image.id}>
                <img src={resolveApiAssetUrl(image.imageUrl)} alt="Ảnh sản phẩm" />
                <div><strong>{image.isPrimary ? 'Ảnh chính hiện tại' : 'Ảnh sản phẩm'}</strong><small>{image.embeddingStatus}{image.pendingReplacement ? ' · Đang thay ảnh' : ''}</small></div>
                <label><input type="radio" name="product-primary-image" checked={primaryImageId === image.id} disabled={removeImageIds.includes(image.id)} onChange={() => setPrimaryImageId(image.id)} /> Ảnh chính</label>
                <label><input type="checkbox" checked={removeImageIds.includes(image.id)} onChange={() => toggleRemoveImage(image)} /> Xóa ảnh</label>
                <div className="product-image-card-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openImageHistory(image)}>Lịch sử</button>{image.embeddingStatus === 'FAILED' && !image.pendingReplacement && <button type="button" className="btn btn-sm btn-outline-warning" disabled={variantBusyId===image.id} onClick={() => retryImageEmbedding(image)}>Thử lại embedding</button>}</div>
              </div>)}
              {newFiles.map((item) => <div className="product-image-editor-card is-new" key={item.clientId}>
                <div className="product-image-file-icon">IMG</div><div><strong>{item.file.name}</strong><small>{(item.file.size / 1024 / 1024).toFixed(1)} MB · Ảnh mới</small></div>
                <label><input type="radio" name="product-primary-image" checked={primaryImageId === item.clientId} onChange={() => setPrimaryImageId(item.clientId)} /> Ảnh chính</label>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeNewFile(item.clientId)}>Bỏ ảnh</button>
              </div>)}
              {!existingImages.length && !newFiles.length && <p className="muted">Chưa có ảnh. Tải lên ít nhất một ảnh.</p>}
            </div>
            {historyLoading && <p className="product-editor-note">Đang tải lịch sử embedding…</p>}
            {imageHistory && <div className="product-embedding-history"><div><strong>LỊCH SỬ EMBEDDING · {imageHistory.image.id.slice(0,8)}…</strong><button type="button" className="btn btn-sm btn-link" onClick={() => setImageHistory(null)}>Đóng</button></div>{imageHistory.items.length ? imageHistory.items.map((entry) => <section key={entry.id}><span>{entry.status} · {entry.source}</span><small>Bắt đầu {formatDate(entry.startedAt)} · Hoàn tất {formatDate(entry.completedAt)}</small>{entry.errorMessage && <p>{entry.errorMessage}</p>}</section>) : <small>Chưa có lịch sử xử lý.</small>}</div>}
          </div>
          {error && <div className="alert alert-danger mt-4" role="alert">{error}</div>}
          <div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" disabled={saving} onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : productId ? 'Lưu sản phẩm' : 'Tạo sản phẩm'}</button></div>
        </form>}
      </section>
    </div>
  );
}
