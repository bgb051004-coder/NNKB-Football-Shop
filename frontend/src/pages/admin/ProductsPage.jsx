import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminProductDetailDialog from '../../components/admin/AdminProductDetailDialog';
import AdminProductEditorDialog from '../../components/admin/AdminProductEditorDialog';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import {
  bulkCopyAdminProducts,
  bulkDeleteAdminProducts,
  copyAdminProduct,
  exportAdminProducts,
  importAdminProducts,
  listAdminCatalog,
  listAdminProducts,
  resolveApiAssetUrl,
  updateAdminProductStatus,
} from '../../services/api';
import { SHIRT_TYPE_LABELS, formatDate, formatPrice } from '../../utils/format';

const DEFAULT_COLUMNS = [
  { key: 'image', label: 'Ảnh', visible: true },
  { key: 'productCode', label: 'Mã sản phẩm', visible: true },
  { key: 'name', label: 'Tên sản phẩm', visible: true },
  { key: 'category', label: 'Danh mục', visible: true },
  { key: 'team', label: 'Đội bóng', visible: true },
  { key: 'season', label: 'Mùa giải', visible: false },
  { key: 'shirtType', label: 'Loại áo', visible: true },
  { key: 'totalStock', label: 'Số lượng', visible: true },
  { key: 'unit', label: 'Đơn vị', visible: true },
  { key: 'price', label: 'Giá bán', visible: true },
  { key: 'description', label: 'Mô tả', visible: false },
  { key: 'status', label: 'Trạng thái', visible: true },
  { key: 'createdAt', label: 'Ngày tạo', visible: false },
  { key: 'updatedAt', label: 'Cập nhật', visible: false },
];

// Đổi hậu tố phiên bản khi thêm cột mới để cấu hình đã lưu không làm ẩn cột đó.
const COLUMN_STORAGE_KEY = 'nnkb.admin.products.columns.v2';

const STATUS_TABS = [
  ['', 'Tất cả sản phẩm'],
  ['ACTIVE', 'Đang bán'],
  ['INACTIVE', 'Ngừng bán'],
];

const PRODUCT_SHORTCUTS = [
  ['Thêm sản phẩm mới', 'Alt + N'],
  ['Xem chi tiết sản phẩm đã chọn', 'Alt + V'],
  ['Cập nhật sản phẩm đã chọn', 'Alt + E'],
  ['Xóa các sản phẩm đã chọn (có xác nhận)', 'Alt + D'],
  ['Sao chép các sản phẩm đã chọn', 'Alt + C'],
  ['Lưu biểu mẫu đang mở', 'Alt + S'],
  ['Tìm kiếm', 'Alt + Q', '/ hoặc Ctrl + K'],
  ['Nhập dữ liệu', 'Alt + I'],
  ['Xuất dữ liệu', 'Alt + X'],
  ['Mở / đóng bảng phím tắt', '?', 'hoặc Alt + H'],
  ['Hủy / đóng bảng đang mở', 'Esc'],
];

const adminProductCache = new Map();

function rememberAdminProductResult(key, value) {
  if (adminProductCache.size >= 20 && !adminProductCache.has(key)) {
    adminProductCache.delete(adminProductCache.keys().next().value);
  }
  adminProductCache.set(key, value);
}

function readColumns() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMN_STORAGE_KEY));
    if (Array.isArray(saved)) {
      const visibleKeys = new Set(saved);
      return DEFAULT_COLUMNS.map((column) => ({ ...column, visible: visibleKeys.has(column.key) }));
    }
  } catch {
    // Invalid local preferences are ignored.
  }
  return DEFAULT_COLUMNS;
}

function ProductWorkspace({ account, onLogout }) {
  const searchRef = useRef(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [shirtType, setShirtType] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(readColumns);
  const [showColumns, setShowColumns] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const initialQueryKey = JSON.stringify({ page: 1, limit: 10, keyword: '', status: '', categoryId: '', teamId: '', seasonId: '', shirtType: '', sortBy: 'createdAt', sortOrder: 'desc' });
  const [result, setResult] = useState(() => adminProductCache.get(initialQueryKey) || { items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(() => !adminProductCache.has(initialQueryKey));
  const refreshLockRef = useRef(false);
  const forceRefreshRef = useRef(false);
  const [error, setError] = useState('');
  const [catalogOptions, setCatalogOptions] = useState({ categories: [], teams: [], seasons: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorProductId, setEditorProductId] = useState(null);
  const [detailProductId, setDetailProductId] = useState(null);
  const [rowMenu, setRowMenu] = useState(null);
  const [operationBusy, setOperationBusy] = useState(false);
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [operationMessage, setOperationMessage] = useState('');
  const importInputRef = useRef(null);
  const visibleColumns = useMemo(() => columns.filter((column) => column.visible), [columns]);

  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    const query = { page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder };
    const cacheKey = JSON.stringify(query);
    try {
      const data = await listAdminProducts(query, { signal });
      rememberAdminProductResult(cacheKey, data);
      setResult(data);
    } catch (loadError) {
      if (loadError.name !== 'AbortError') setError(loadError.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder]);

  useEffect(() => {
    let active = true;
    Promise.all([listAdminCatalog('categories', { page: 1, limit: 100 }), listAdminCatalog('teams', { page: 1, limit: 100 }), listAdminCatalog('seasons', { page: 1, limit: 100 })])
      .then(([categories, teams, seasons]) => { if (active) setCatalogOptions({ categories: categories.items || [], teams: teams.items || [], seasons: seasons.items || [] }); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const query = { page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder };
    const cached = adminProductCache.get(JSON.stringify(query));
    if (cached && !forceRefreshRef.current) {
      setResult(cached);
      setError('');
      setLoading(false);
      refreshLockRef.current = false;
      return undefined;
    }
    forceRefreshRef.current = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadProducts(controller.signal), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadProducts, refreshKey, page, limit, keyword, status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder]);

  useEffect(() => {
    localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(columns.filter((column) => column.visible).map((column) => column.key)));
  }, [columns]);

  function handleRefresh() {
    if (refreshLockRef.current || loading || operationBusy) return;
    refreshLockRef.current = true;
    forceRefreshRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }


  async function handleProductStatus(product) {
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { await updateAdminProductStatus(product.id, product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'); adminProductCache.clear(); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleCopyProduct(product) {
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { await copyAdminProduct(product.id); adminProductCache.clear(); setOperationMessage('Đã tạo bản sao sản phẩm ' + product.productCode + '. Bản sao ở trạng thái ngừng bán, tồn kho bằng 0.'); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleBulkCopy() {
    if (selectedIds.length > 100) { setError('Chỉ có thể sao chép tối đa 100 sản phẩm mỗi lần.'); return; }
    if (!selectedIds.length || !window.confirm('Sao chép ' + selectedIds.length + ' sản phẩm đã chọn?')) return;
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { const data = await bulkCopyAdminProducts(selectedIds); setOperationMessage('Sao chép hoàn tất: ' + data.summary.copiedCount + ' thành công, ' + data.summary.failedCount + ' thất bại.'); setSelectedIds([]); adminProductCache.clear(); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleDeleteProduct(product) {
    if (!window.confirm('Xóa sản phẩm ' + product.productCode + ' – ' + product.name + '? Không thể hoàn tác.')) return;
    setOperationBusy(true); setError(''); setOperationMessage('');
    try {
      const data = await bulkDeleteAdminProducts([product.id]);
      if (data.summary.deletedCount) {
        setOperationMessage('Đã xóa sản phẩm ' + product.productCode + '.');
        setSelectedIds((current) => current.filter((id) => id !== product.id));
      } else {
        setError('Không thể xóa ' + product.productCode + ' vì đã có đơn hàng hoặc lịch sử kho. Hãy chuyển sang Ngừng bán.');
      }
      adminProductCache.clear(); setRefreshKey((value) => value + 1);
    }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleBulkDelete() {
    if (selectedIds.length > 100) { setError('Chỉ có thể xóa tối đa 100 sản phẩm mỗi lần.'); return; }
    if (!selectedIds.length || !window.confirm('Xóa ' + selectedIds.length + ' sản phẩm? Sản phẩm có lịch sử đơn hàng hoặc điều chỉnh kho sẽ bị từ chối xóa.')) return;
    setOperationBusy(true); setError(''); setOperationMessage('');
    try { const data = await bulkDeleteAdminProducts(selectedIds); setOperationMessage('Xóa hoàn tất: ' + data.summary.deletedCount + ' đã xóa, ' + data.summary.failedCount + ' không thể xóa do ràng buộc dữ liệu.'); setSelectedIds([]); adminProductCache.clear(); setRefreshKey((value) => value + 1); }
    catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleExportProducts() {
    setOperationBusy(true); setError(''); setOperationMessage('');
    try {
      const file = await exportAdminProducts({ keyword: keyword.trim(), status, categoryId, teamId, seasonId, shirtType, sortBy, sortOrder, format: exportFormat });
      const url = window.URL.createObjectURL(file.blob); const anchor = document.createElement('a');
      anchor.href = url; anchor.download = file.filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      setOperationMessage('Đã xuất ' + file.filename + '. Giới hạn 5.000 sản phẩm mỗi lần xuất.');
    } catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }
  async function handleImportProducts(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('File nhập không được vượt quá 10 MB.'); return; }
    setOperationBusy(true); setError(''); setOperationMessage('');
    try {
      const form = new FormData(); form.append('file', file);
      const data = await importAdminProducts(form);
      setOperationMessage('Nhập hoàn tất: ' + data.summary.importedCount + '/' + data.summary.totalRecords + ' thành công, ' + data.summary.failedCount + ' thất bại. Biến thể nhập vào được khởi tạo tồn kho 0.');
      if (data.failedRecordsDownload?.content) {
        const blob = new Blob([data.failedRecordsDownload.content], { type: data.failedRecordsDownload.contentType || 'application/json' });
        const url = window.URL.createObjectURL(blob); const anchor = document.createElement('a');
        anchor.href = url; anchor.download = data.failedRecordsDownload.fileName || 'product-import-errors.json';
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
      adminProductCache.clear(); setRefreshKey((value) => value + 1);
    } catch (e) { setError(e.message); }
    finally { setOperationBusy(false); }
  }

  function openEditor(productId) {
    setDetailProductId(null);
    setEditorProductId(productId);
    setEditorOpen(true);
  }
  function toggleRowMenu(event, product) {
    if (rowMenu?.product.id === product.id) { setRowMenu(null); return; }
    const box = event.currentTarget.getBoundingClientRect();
    const menuHeight = 170;
    const top = box.bottom + menuHeight > window.innerHeight ? box.top - menuHeight - 4 : box.bottom + 4;
    setRowMenu({ product, top: Math.max(8, top), right: Math.max(8, document.documentElement.clientWidth - box.right) });
  }
  function runRowAction(action) {
    const { product } = rowMenu;
    setRowMenu(null);
    action(product);
  }
  // Menu đặt theo vị trí nút nên đóng lại khi trang cuộn hoặc đổi kích thước.
  const rowMenuOpen = Boolean(rowMenu);
  useEffect(() => {
    if (!rowMenuOpen) return undefined;
    const close = () => setRowMenu(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [rowMenuOpen]);
  const closeEditor = useCallback(() => setEditorOpen(false), []);

  function withSingleSelection(action) {
    if (selectedIds.length === 1) { setError(''); action(selectedIds[0]); }
    else setError('Hãy tick chọn đúng một sản phẩm rồi dùng phím tắt này.');
  }
  function withSelection(action) {
    if (selectedIds.length) action();
    else setError('Hãy tick chọn ít nhất một sản phẩm rồi dùng phím tắt này.');
  }

  // Đăng ký lại sau mỗi lần render để phím tắt luôn dùng lựa chọn và bộ lọc mới nhất.
  useEffect(() => {
    const altActions = {
      KeyN: () => openEditor(null),
      KeyV: () => withSingleSelection(setDetailProductId),
      KeyE: () => withSingleSelection(openEditor),
      KeyD: () => withSelection(handleBulkDelete),
      KeyC: () => withSelection(handleBulkCopy),
      KeyQ: () => searchRef.current?.focus(),
      KeyI: () => importInputRef.current?.click(),
      KeyX: () => handleExportProducts(),
      KeyH: () => setShowShortcuts(true),
    };
    function handleShortcut(event) {
      if (editorOpen) return;
      if (event.key === 'Escape') { setShowShortcuts(false); setShowColumns(false); setDetailProductId(null); setRowMenu(null); return; }
      const target = event.target;
      const isTyping = target instanceof HTMLElement && (target.isContentEditable
        || ['TEXTAREA', 'SELECT'].includes(target.tagName)
        || (target.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'file'].includes(target.type)));
      if (isTyping || event.metaKey || event.repeat) return;
      if (!event.altKey && !event.ctrlKey && event.key === '?') {
        event.preventDefault();
        setShowShortcuts((current) => !current);
        return;
      }
      if (detailProductId || showShortcuts) return;
      if (!event.altKey && (event.key === '/' || (event.ctrlKey && event.key.toLowerCase() === 'k'))) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      const action = event.altKey && !event.ctrlKey ? altActions[event.code] : undefined;
      if (!action) return;
      event.preventDefault();
      if (!operationBusy) action();
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  });

  function toggleColumn(key) {
    setColumns((current) => current.map((column) => column.key === key ? { ...column, visible: !column.visible } : column));
  }

  function renderCell(product, key) {
    switch (key) {
      case 'image': return product.primaryImageUrl ? <img className="product-thumb" src={resolveApiAssetUrl(product.primaryImageUrl)} alt={product.name} loading="lazy" /> : <span className="product-thumb is-empty">Chưa có</span>;
      case 'productCode': return <span className="code-text">{product.productCode}</span>;
      case 'name': return <button className="product-name" type="button" onClick={() => setDetailProductId(product.id)}>{product.name}</button>;
      case 'category': return product.category?.name || '—';
      case 'team': return product.team?.name || '—';
      case 'season': return product.season?.name || '—';
      case 'shirtType': return SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType || '—';
      case 'price': return <strong>{formatPrice(product.price)}</strong>;
      case 'status': return <span className={`status-pill ${product.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>{product.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}</span>;
      case 'totalStock': return product.totalStock.toLocaleString('vi-VN');
      case 'unit': return product.unit;
      case 'description': return <span className="product-description-cell" title={product.description || ''}>{product.description || '—'}</span>;
      case 'createdAt': return formatDate(product.createdAt);
      case 'updatedAt': return formatDate(product.updatedAt);
      default: return '—';
    }
  }

  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar">
          <div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Sản phẩm</strong></div>
          <div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div>
        </header>
        <section className="page-content">
          <div className="page-heading">
            <div><h1>Quản lý sản phẩm</h1><p className="muted">Quản lý danh mục áo đấu, thông tin bán hàng và trạng thái kinh doanh.</p></div>
            <div className="heading-actions product-heading-actions">
              <div className="product-heading-primary">
                <AdminRefreshButton loading={loading || operationBusy} onRefresh={handleRefresh} />
                <button className="btn btn-primary catalog-create" type="button" onClick={() => openEditor(null)}>＋ Thêm sản phẩm</button>
              </div>
              <div className="product-heading-tools" aria-label="Công cụ nhập xuất dữ liệu">
                <span className="product-heading-tools-label">DỮ LIỆU</span>
                <div className="product-heading-tool-group">
                  <select className="form-select form-select-sm" aria-label="Định dạng xuất sản phẩm" value={exportFormat} onChange={(event) => setExportFormat(event.target.value)} disabled={operationBusy}><option value="xlsx">Excel (.xlsx)</option><option value="json">JSON (.json)</option><option value="xml">XML (.xml)</option></select>
                  <button className="btn btn-sm btn-outline-secondary" type="button" disabled={operationBusy} onClick={handleExportProducts}>↓ Xuất file</button>
                </div>
                <span className="product-heading-tools-divider" aria-hidden="true" />
                <button className="btn btn-sm btn-outline-secondary product-import-button" type="button" disabled={operationBusy} onClick={() => importInputRef.current?.click()}>↑ Nhập dữ liệu</button>
                <input ref={importInputRef} type="file" accept=".xlsx,.json,.xml" hidden onChange={handleImportProducts} />
              </div>
            </div>
          </div>
          <section className="table-panel">
            <div className="status-tabs" role="group" aria-label="Lọc trạng thái">
              {STATUS_TABS.map(([value, label]) => <button key={value} type="button" className={status === value ? 'is-active' : ''} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label}{status === value && <span>{result.pagination.totalItems.toLocaleString('vi-VN')}</span>}</button>)}
            </div>
            <div className="toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input ref={searchRef} value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Tìm tên, mã, mô tả, đội bóng…" aria-label="Tìm kiếm sản phẩm" /><kbd>/</kbd></div>
              <select className="form-select filter-select" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }} aria-label="Lọc danh mục"><option value="">Mọi danh mục</option>{catalogOptions.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={teamId} onChange={(event) => { setTeamId(event.target.value); setPage(1); }} aria-label="Lọc đội bóng"><option value="">Mọi đội bóng</option>{catalogOptions.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={seasonId} onChange={(event) => { setSeasonId(event.target.value); setPage(1); }} aria-label="Lọc mùa giải"><option value="">Mọi mùa giải</option>{catalogOptions.seasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
              <select className="form-select filter-select" value={shirtType} onChange={(event) => { setShirtType(event.target.value); setPage(1); }} aria-label="Lọc loại áo"><option value="">Mọi loại áo</option><option value="HOME">Sân nhà</option><option value="AWAY">Sân khách</option><option value="THIRD">Áo thứ ba</option><option value="GOALKEEPER">Thủ môn</option><option value="TRAINING">Tập luyện</option></select>
              <select className="form-select filter-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sắp xếp theo">
                <option value="createdAt">Ngày tạo</option><option value="name">Tên sản phẩm</option><option value="productCode">Mã sản phẩm</option><option value="price">Giá bán</option><option value="updatedAt">Ngày cập nhật</option>
              </select>
              <button className="btn btn-light border" type="button" onClick={() => setSortOrder((value) => value === 'asc' ? 'desc' : 'asc')} title="Đổi chiều sắp xếp">{sortOrder === 'asc' ? '↑' : '↓'}</button>
              <div className="column-menu-wrap">
                <button className="btn btn-light border" type="button" onClick={() => setShowColumns((value) => !value)} aria-expanded={showColumns}>☷ Cột</button>
                {showColumns && <div className="column-menu"><strong>Hiển thị cột</strong>
                  {columns.map((column) => <label key={column.key} className="column-option"><input type="checkbox" checked={column.visible} onChange={() => toggleColumn(column.key)} />{column.label}</label>)}
                  <button className="btn btn-sm btn-link px-0" type="button" onClick={() => setColumns(DEFAULT_COLUMNS)}>Khôi phục mặc định</button>
                </div>}
              </div>
            </div>
            {operationMessage && <div className="alert alert-info m-3" role="status">{operationMessage}</div>}
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            {selectedIds.length > 0 && <div className="product-bulk-toolbar"><strong>Đã chọn {selectedIds.length} sản phẩm</strong><button className="btn btn-sm btn-outline-secondary" type="button" disabled={operationBusy} onClick={handleBulkCopy}>Sao chép đã chọn</button><button className="btn btn-sm btn-outline-danger" type="button" disabled={operationBusy} onClick={handleBulkDelete}>Xóa hàng loạt</button><button className="btn btn-sm btn-link" type="button" onClick={() => setSelectedIds([])}>Bỏ chọn</button></div>}
            <div className="table-responsive">
              <table className="table product-table align-middle mb-0">
                <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả sản phẩm trên trang" checked={result.items.length > 0 && result.items.every((item) => selectedIds.includes(item.id))} onChange={(event) => setSelectedIds((current) => event.target.checked ? Array.from(new Set([...current, ...result.items.map((item) => item.id)])) : current.filter((id) => !result.items.some((item) => item.id === id)))} /></th>{visibleColumns.map((column) => <th key={column.key}>{column.label}</th>)}<th className="text-end">Thao tác</th></tr></thead>
                <tbody>
                  {loading && result.items.length === 0 && <tr><td colSpan={visibleColumns.length + 2} className="empty-state">Đang tải dữ liệu sản phẩm…</td></tr>}
                  {!loading && result.items.length === 0 && <tr><td colSpan={visibleColumns.length + 2} className="empty-state">Không tìm thấy sản phẩm phù hợp.</td></tr>}
                  {result.items.map((product) => <tr key={product.id}>
                    <td><input type="checkbox" aria-label={'Chọn ' + product.name} checked={selectedIds.includes(product.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /></td>
                    {visibleColumns.map((column) => <td key={column.key}>{renderCell(product, column.key)}</td>)}
                    <td><div className="product-row-actions"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => openEditor(product.id)}>Sửa</button><button className="btn btn-sm btn-outline-secondary" type="button" aria-label={'Thao tác khác với ' + product.name} aria-haspopup="menu" aria-expanded={rowMenu?.product.id === product.id} onClick={(event) => toggleRowMenu(event, product)}>⋯</button></div></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <footer className="table-footer">
              <span>Hiển thị {result.items.length} / {result.pagination.totalItems} sản phẩm</span>
              <div className="pagination-controls">
                <select className="form-select form-select-sm page-size" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }}><option value={10}>10 / trang</option><option value={15}>15 / trang</option></select>
                <button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button>
                <span className="page-number">{page} / {Math.max(result.pagination.totalPages, 1)}</span>
                <button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= result.pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button>
              </div>
            </footer>
          </section>
          <p className="keyboard-hint">Phím tắt: <kbd>Alt + N</kbd> thêm <kbd>Alt + E</kbd> sửa <kbd>Alt + V</kbd> xem <kbd>Alt + D</kbd> xóa <kbd>Alt + S</kbd> lưu <span>·</span> Nhấn <kbd>?</kbd> để xem tất cả.</p>
        </section>
      </main>
      {rowMenu && <div className="row-menu-layer" role="presentation" onClick={() => setRowMenu(null)}>
        <div className="row-menu" role="menu" aria-label={'Thao tác với ' + rowMenu.product.name} style={{ top: rowMenu.top, right: rowMenu.right }} onClick={(event) => event.stopPropagation()}>
          <button type="button" role="menuitem" autoFocus onClick={() => runRowAction((product) => setDetailProductId(product.id))}>Xem chi tiết</button>
          <button type="button" role="menuitem" disabled={operationBusy} onClick={() => runRowAction(handleCopyProduct)}>Sao chép</button>
          <button type="button" role="menuitem" disabled={operationBusy} onClick={() => runRowAction(handleProductStatus)}>{rowMenu.product.status === 'ACTIVE' ? 'Ngừng bán' : 'Kích hoạt'}</button>
          <button type="button" role="menuitem" className="is-danger" disabled={operationBusy} onClick={() => runRowAction(handleDeleteProduct)}>Xóa</button>
        </div>
      </div>}
      {editorOpen && <AdminProductEditorDialog productId={editorProductId} catalogOptions={catalogOptions} onClose={closeEditor} onSaved={() => { setEditorOpen(false); adminProductCache.clear(); setSelectedIds([]); setRefreshKey((value) => value + 1); }} />}
      {detailProductId && <AdminProductDetailDialog key={detailProductId} productId={detailProductId} onClose={() => setDetailProductId(null)} onEdit={() => openEditor(detailProductId)} />}
      {showShortcuts && <div className="modal-backdrop-custom" role="presentation" onClick={() => setShowShortcuts(false)}>
        <section className="shortcut-dialog" role="dialog" aria-modal="true" aria-labelledby="shortcut-title" onClick={(event) => event.stopPropagation()}>
          <div className="dialog-heading"><h2 id="shortcut-title">Phím tắt</h2><button type="button" className="btn-close" onClick={() => setShowShortcuts(false)} aria-label="Đóng" /></div>
          {PRODUCT_SHORTCUTS.map(([label, keys, alternative]) => <div className="shortcut-row" key={label}><span>{label}</span><span><kbd>{keys}</kbd>{alternative && <span className="muted"> {alternative}</span>}</span></div>)}
        </section>
      </div>}
    </div>
  );
}

export default function ProductsPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <ProductWorkspace account={account} onLogout={handleLogout} />; }
