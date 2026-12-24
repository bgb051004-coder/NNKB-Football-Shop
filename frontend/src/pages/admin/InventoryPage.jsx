import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import {
  adjustAdminVariantStock,
  listAdminInventory,
  listAdminInventoryAdjustments,
} from '../../services/api';
import { formatDate } from '../../utils/format';

function AdminInventoryWorkspace({ account, onLogout }) {
  const [view, setView] = useState('stock');
  const [keyword, setKeyword] = useState('');
  const [size, setSize] = useState('');
  const [variantStatus, setVariantStatus] = useState('');
  const [productStatus, setProductStatus] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [outOfStock, setOutOfStock] = useState(false);
  const [sourceType, setSourceType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [stockResult, setStockResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 }, lowStockThreshold: 5 });
  const [historyResult, setHistoryResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [stockQuantity, setStockQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      const load = view === 'stock'
        ? listAdminInventory({
            page, limit: 10, keyword: keyword.trim(), size,
            variantStatus, productStatus, lowStock, outOfStock,
          }, { signal: controller.signal }).then(setStockResult)
        : listAdminInventoryAdjustments({
            page, limit: 10, sourceType,
            from: from ? new Date(from + 'T00:00:00.000Z').toISOString() : '',
            to: to ? new Date(to + 'T23:59:59.999Z').toISOString() : '',
          }, { signal: controller.signal }).then(setHistoryResult);
      load.catch((loadError) => {
        if (loadError.name !== 'AbortError') setError(loadError.message);
      }).finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          refreshLockRef.current = false;
        }
      });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [view, page, keyword, size, variantStatus, productStatus, lowStock, outOfStock, sourceType, from, to, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function changeView(nextView) {
    if (nextView === view) return;
    setView(nextView);
    setPage(1);
    setError('');
  }

  function openStockEditor(item) {
    setEditing(item);
    setStockQuantity(String(item.stockQuantity));
    setFormError('');
  }

  async function saveStock(event) {
    event.preventDefault();
    const nextQuantity = Number(stockQuantity);
    if (!stockQuantity.trim() || !Number.isSafeInteger(nextQuantity) || nextQuantity < 0 || nextQuantity > 2147483647) {
      setFormError('Số lượng tồn phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await adjustAdminVariantStock(editing.productId, editing.id, nextQuantity);
      setEditing(null);
      setView('stock');
      setPage(1);
      setRefreshKey((value) => value + 1);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  const stockPagination = stockResult.pagination;
  const historyPagination = historyResult.pagination;
  const threshold = 5;
  const sourceLabels = {
    MANUAL: 'Điều chỉnh thủ công',
    ORDER_CREATED: 'Tạo đơn hàng',
    ORDER_CANCELLED: 'Hủy đơn hàng',
    ORDER_REJECTED: 'Từ chối đơn hàng',
    DELIVERY_FAILURE_CANCELLED: 'Giao hàng thất bại',
  };

  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Kho hàng</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">INVENTORY / STOCK CONTROL</p><h1>Quản lý kho hàng</h1><p className="muted">Theo dõi số lượng tồn theo từng kích cỡ và kiểm tra lịch sử biến động kho.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /></div></div>
          <div className="inventory-tabs" role="tablist" aria-label="Chế độ quản lý kho">
            <button type="button" role="tab" aria-selected={view === 'stock'} className={view === 'stock' ? 'active' : ''} onClick={() => changeView('stock')}>Tồn kho hiện tại</button>
            <button type="button" role="tab" aria-selected={view === 'history'} className={view === 'history' ? 'active' : ''} onClick={() => changeView('history')}>Lịch sử điều chỉnh</button>
          </div>
          {view === 'stock' ? <>
            <div className="summary-strip inventory-summary">
              <div><span>TỔNG BIẾN THỂ</span><strong>{stockPagination.totalItems.toLocaleString('vi-VN')}</strong><small>Theo điều kiện lọc hiện tại</small></div>
              <div><span>SẮP HẾT HÀNG</span><strong>1–4</strong><small>Số lượng tồn của mỗi biến thể</small></div>
              <div><span>ĐANG HIỂN THỊ</span><strong>{stockResult.items.length}</strong><small>Biến thể trên trang này</small></div>
            </div>
            <section className="table-panel">
              <div className="toolbar inventory-toolbar">
                <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Tìm tên hoặc mã sản phẩm…" aria-label="Tìm sản phẩm trong kho" /></div>
                <input className="form-control inventory-size-filter" value={size} onChange={(event) => { setSize(event.target.value); setPage(1); }} placeholder="Kích cỡ" aria-label="Lọc kích cỡ" />
                <select className="form-select filter-select" value={variantStatus} onChange={(event) => { setVariantStatus(event.target.value); setPage(1); }} aria-label="Trạng thái biến thể"><option value="">Mọi trạng thái biến thể</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select>
                <select className="form-select filter-select" value={productStatus} onChange={(event) => { setProductStatus(event.target.value); setPage(1); }} aria-label="Trạng thái sản phẩm"><option value="">Mọi trạng thái sản phẩm</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option></select>
                <label className="inventory-check"><input type="checkbox" checked={lowStock} onChange={(event) => { setLowStock(event.target.checked); setOutOfStock(false); setPage(1); }} /> Sắp hết</label>
                <label className="inventory-check"><input type="checkbox" checked={outOfStock} onChange={(event) => { setOutOfStock(event.target.checked); setLowStock(false); setPage(1); }} /> Hết hàng</label>
              </div>
              {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
              <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Sản phẩm</th><th>Mã</th><th>Kích cỡ</th><th>Tồn kho</th><th>Trạng thái</th><th>Cập nhật</th><th className="text-end">Thao tác</th></tr></thead><tbody>
                {loading && stockResult.items.length === 0 && <tr><td colSpan="7" className="empty-state">Đang tải dữ liệu tồn kho…</td></tr>}
                {!loading && stockResult.items.length === 0 && <tr><td colSpan="7" className="empty-state">Không tìm thấy biến thể phù hợp.</td></tr>}
                {stockResult.items.map((item) => <tr key={item.id}><td><span className="product-name">{item.product.name}</span></td><td><span className="code-text">{item.product.productCode}</span></td><td>{item.size}</td><td><strong className={item.stockQuantity === 0 ? 'inventory-quantity is-empty' : item.stockQuantity < threshold ? 'inventory-quantity is-low' : 'inventory-quantity'}>{item.stockQuantity.toLocaleString('vi-VN')}</strong></td><td><span className={'status-pill ' + (item.status === 'ACTIVE' ? 'is-active' : 'is-inactive')}>{item.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}</span></td><td>{formatDate(item.updatedAt)}</td><td><div className="catalog-row-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openStockEditor(item)}>Điều chỉnh</button></div></td></tr>)}
              </tbody></table></div>
              <footer className="table-footer"><span>Hiển thị {stockResult.items.length} / {stockPagination.totalItems} biến thể</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= stockPagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
            </section>
          </> : <>
            <div className="summary-strip inventory-summary">
              <div><span>TỔNG BẢN GHI</span><strong>{historyPagination.totalItems.toLocaleString('vi-VN')}</strong><small>Lịch sử theo bộ lọc hiện tại</small></div>
              <div><span>TRANG HIỆN TẠI</span><strong>{historyPagination.page} <i>/ {Math.max(historyPagination.totalPages, 1)}</i></strong><small>Phân trang lịch sử</small></div>
              <div><span>ĐANG HIỂN THỊ</span><strong>{historyResult.items.length}</strong><small>Giao dịch trên trang này</small></div>
            </div>
            <section className="table-panel">
              <div className="toolbar inventory-history-toolbar">
                <select className="form-select filter-select" value={sourceType} onChange={(event) => { setSourceType(event.target.value); setPage(1); }} aria-label="Lọc loại điều chỉnh"><option value="">Tất cả nguồn biến động</option>{Object.entries(sourceLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select>
                <label className="inventory-date-filter"><span>Từ ngày</span><input className="form-control" type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
                <label className="inventory-date-filter"><span>Đến ngày</span><input className="form-control" type="date" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
              </div>
              {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
              <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Thời gian</th><th>Sản phẩm</th><th>Kích cỡ</th><th>Nguồn</th><th>Trước đó</th><th>Sau đó</th><th>Thay đổi</th><th>Mã đơn</th></tr></thead><tbody>
                {loading && historyResult.items.length === 0 && <tr><td colSpan="8" className="empty-state">Đang tải lịch sử kho…</td></tr>}
                {!loading && historyResult.items.length === 0 && <tr><td colSpan="8" className="empty-state">Chưa có lịch sử điều chỉnh phù hợp.</td></tr>}
                {historyResult.items.map((item) => { const delta = item.quantityAfter - item.quantityBefore; return <tr key={item.id}><td>{formatDate(item.createdAt)}</td><td><span className="product-name">{item.product.name}</span><small className="inventory-subline">{item.product.productCode}</small></td><td>{item.size}</td><td><span className="inventory-source">{sourceLabels[item.sourceType] || item.sourceType}</span></td><td>{item.quantityBefore.toLocaleString('vi-VN')}</td><td>{item.quantityAfter.toLocaleString('vi-VN')}</td><td><strong className={'inventory-delta ' + (delta > 0 ? 'is-positive' : delta < 0 ? 'is-negative' : '')}>{delta > 0 ? '+' : ''}{delta.toLocaleString('vi-VN')}</strong></td><td>{item.orderId ? <span className="code-text">{item.orderId.slice(0, 8).toUpperCase()}</span> : '—'}</td></tr>; })}
              </tbody></table></div>
              <footer className="table-footer"><span>Hiển thị {historyResult.items.length} / {historyPagination.totalItems} giao dịch</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= historyPagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
            </section>
          </>}
        </section>
      </main>
      {editing && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setEditing(null)}><section className="catalog-dialog inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="inventory-dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><h2 id="inventory-dialog-title">Điều chỉnh tồn kho</h2><button type="button" className="btn-close" onClick={() => !saving && setEditing(null)} aria-label="Đóng" disabled={saving} /></div><p className="inventory-edit-product">{editing.product.name} <span>{editing.product.productCode} · Size {editing.size}</span></p><div className="inventory-current-stock"><span>SỐ LƯỢNG HIỆN TẠI</span><strong>{editing.stockQuantity.toLocaleString('vi-VN')}</strong></div><form onSubmit={saveStock}><label htmlFor="inventory-stock-quantity">Số lượng tồn mới</label><input id="inventory-stock-quantity" className="form-control" type="number" min="0" max="2147483647" step="1" value={stockQuantity} onChange={(event) => setStockQuantity(event.target.value)} autoFocus required /><p className="inventory-dialog-hint">Hệ thống sẽ ghi nhận biến động loại MANUAL và lưu lịch sử điều chỉnh.</p>{formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)} disabled={saving}>Hủy</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Đang cập nhật…' : 'Xác nhận điều chỉnh'}</button></div></form></section></div>}
    </div>
  );
}

export default function InventoryPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminInventoryWorkspace account={account} onLogout={handleLogout} />; }
