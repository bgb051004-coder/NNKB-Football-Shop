import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Columns3Icon, EllipsisIcon, KeyboardIcon, PlusIcon, UploadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Pager } from '@/components/ui/pager';
import { Price } from '@/components/ui/price';
import { TabBar } from '@/components/ui/tab-bar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableStatus } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { Tooltip } from '@/components/ui/tooltip';
import { useLoad } from '../hooks/use-load';
import { bulkCopyAdminProducts, bulkDeleteAdminProducts, copyAdminProduct, exportAdminProducts, importAdminProducts, listAdminCatalog, listAdminProducts, resolveApiAssetUrl, updateAdminProductStatus } from '../services/api';
import { errorMessage } from '../utils/error-messages';
import { SHIRT_TYPE_LABELS, formatDate } from '../utils/format';
import { PRODUCT_STATUS } from '../utils/labels';
import { saveFile } from '../utils/save-file';
import AdminPage from './components/AdminPage';
import ExportMenu from './components/ExportMenu';
import { FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';
import ProductDetail from './products/ProductDetail';
import ProductEditor from './products/ProductEditor';
import ShortcutsDialog from './products/ShortcutsDialog';

const MAX_BULK = 100;
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const PAGE_SIZES = [10, 15];
const NO_FILTERS = { keyword: '', status: '', categoryId: '', teamId: '', seasonId: '', shirtType: '' };
const EMPTY_CATALOG = { categories: [], teams: [], seasons: [] };

const SORTS = [
  ['createdAt:desc', 'Mới tạo trước'], ['createdAt:asc', 'Cũ nhất trước'],
  ['updatedAt:desc', 'Mới cập nhật trước'], ['updatedAt:asc', 'Lâu chưa cập nhật'],
  ['name:asc', 'Tên A đến Z'], ['name:desc', 'Tên Z đến A'],
  ['productCode:asc', 'Mã tăng dần'], ['productCode:desc', 'Mã giảm dần'],
  ['price:asc', 'Giá thấp đến cao'], ['price:desc', 'Giá cao đến thấp'],
];

const COLUMNS = [
  { key: 'image', label: 'Ảnh', visible: true },
  { key: 'productCode', label: 'Mã', visible: true },
  { key: 'name', label: 'Tên sản phẩm', visible: true },
  { key: 'category', label: 'Danh mục', visible: true },
  { key: 'team', label: 'Đội bóng', visible: true },
  { key: 'season', label: 'Mùa giải', visible: false },
  { key: 'shirtType', label: 'Loại áo', visible: true },
  { key: 'totalStock', label: 'Số lượng', visible: true, numeric: true },
  { key: 'unit', label: 'Đơn vị', visible: true },
  { key: 'price', label: 'Giá bán', visible: true, numeric: true },
  { key: 'description', label: 'Mô tả', visible: false },
  { key: 'status', label: 'Trạng thái', visible: true },
  { key: 'createdAt', label: 'Ngày tạo', visible: false },
  { key: 'updatedAt', label: 'Cập nhật', visible: false },
];
const DEFAULT_COLUMN_KEYS = COLUMNS.filter((column) => column.visible).map((column) => column.key);
// Đổi hậu tố phiên bản khi thêm cột mới để cấu hình đã lưu không làm ẩn cột đó.
const COLUMN_STORAGE_KEY = 'nnkb.admin.products.columns.v2';

function readColumnKeys() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMN_STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch { /* Cấu hình hỏng thì dùng mặc định. */ }
  return DEFAULT_COLUMN_KEYS;
}

async function loadCatalog(signal) {
  const [categories, teams, seasons] = await Promise.all(['categories', 'teams', 'seasons'].map((entity) => listAdminCatalog(entity, { page: 1, limit: 100 }, { signal })));
  return { categories: categories.items || [], teams: teams.items || [], seasons: seasons.items || [] };
}

function Cell({ product, column, onOpen }) {
  switch (column) {
    case 'image': return product.primaryImageUrl ? <img className="h-12 w-10 bg-muted object-cover" src={resolveApiAssetUrl(product.primaryImageUrl)} alt="" loading="lazy" /> : <span className="flex h-12 w-10 items-center justify-center bg-muted text-xs text-muted-foreground"><span aria-hidden="true">—</span><span className="sr-only">Chưa có ảnh</span></span>;
    case 'productCode': return <span className="whitespace-nowrap">{product.productCode}</span>;
    case 'name': return <button type="button" className="min-w-36 text-left font-semibold underline-offset-4 hover:underline" onClick={onOpen}>{product.name}</button>;
    case 'category': return product.category?.name || '—';
    case 'team': return product.team?.name || '—';
    case 'season': return product.season?.name || '—';
    case 'shirtType': return <span className="whitespace-nowrap">{SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType || '—'}</span>;
    case 'totalStock': return product.totalStock.toLocaleString('vi-VN');
    case 'unit': return product.unit;
    case 'price': return <Price value={product.price} />;
    case 'description': return <span className="line-clamp-2 min-w-56" title={product.description || undefined}>{product.description || '—'}</span>;
    case 'status': return <Badge tone={PRODUCT_STATUS[product.status]?.tone}>{PRODUCT_STATUS[product.status]?.label || product.status}</Badge>;
    default: return <span className="whitespace-nowrap">{formatDate(product[column])}</span>;
  }
}

/** Gộp lý do thất bại của thao tác hàng loạt: mỗi lý do hiện một lần. */
function failureReasons(failed = []) {
  return [...new Set(failed.map((item) => errorMessage(item.errorCode, item.message)))].join(' ');
}

export default function ProductsPage() {
  const searchRef = useRef(null);
  const importRef = useRef(null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState(SORTS[0][0]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(PAGE_SIZES[0]);
  const [columnKeys, setColumnKeys] = useState(readColumnKeys);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editor, setEditor] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [confirm, confirmDialog] = useConfirm();

  const [sortBy, sortOrder] = sort.split(':');
  const query = { ...filters, keyword: filters.keyword.trim(), sortBy, sortOrder };
  const { data, error, loading, reload } = useLoad(JSON.stringify({ ...query, page, limit }), (signal) => listAdminProducts({ ...query, page, limit }, { signal }), { delay: 250 });
  const { data: catalogData, error: catalogError, reload: reloadCatalog } = useLoad('catalog', loadCatalog);
  const catalog = catalogData || EMPTY_CATALOG;
  const products = data?.items || [];
  const pagination = data?.pagination || { totalItems: 0, totalPages: 0 };
  const columns = COLUMNS.filter((column) => columnKeys.includes(column.key));
  const filtered = Object.values(filters).some(Boolean);
  const pageSelected = products.filter((product) => selectedIds.includes(product.id)).length;

  function changeFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }
  function saveColumns(keys) {
    setColumnKeys(keys);
    try { localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(keys)); } catch { /* Trình duyệt chặn lưu trữ: chỉ mất phần ghi nhớ. */ }
  }
  function refresh() {
    setNotice(null);
    reload();
  }

  async function run(action) {
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch (requestError) {
      setNotice({ tone: 'destructive', text: requestError.message });
    } finally {
      setBusy(false);
    }
  }
  /** Xong hết thì báo bằng thông báo nổi; có mục thất bại thì giữ lại trên trang kèm lý do. */
  function report(done, failed) {
    if (failed.length) setNotice({ tone: 'warning', text: `${done} ${failed.length} sản phẩm không làm được: ${failureReasons(failed)}` });
    else toast.success(done);
  }

  const copyProducts = (ids) => run(async () => {
    if (ids.length === 1) await copyAdminProduct(ids[0]);
    const result = ids.length === 1 ? { summary: { copiedCount: 1 }, failed: [] } : await bulkCopyAdminProducts(ids);
    setSelectedIds([]);
    reload();
    report(`Đã sao chép ${result.summary.copiedCount} sản phẩm. Bản sao đang ngừng bán, tồn kho 0.`, result.failed || []);
  });
  const deleteProducts = (ids) => run(async () => {
    const result = await bulkDeleteAdminProducts(ids);
    const failedIds = (result.failed || []).map((item) => item.productId);
    setSelectedIds((current) => current.filter((id) => !ids.includes(id) || failedIds.includes(id)));
    if (page > 1 && result.summary.deletedCount >= products.length) setPage(page - 1);
    reload();
    report(`Đã xóa ${result.summary.deletedCount} sản phẩm.`, result.failed || []);
  });
  const toggleStatus = (product) => run(async () => {
    const next = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await updateAdminProductStatus(product.id, next);
    reload();
    toast.success(next === 'ACTIVE' ? `Đã mở bán ${product.name}.` : `Đã ngừng bán ${product.name}.`);
  });
  const withinBulkLimit = () => {
    if (selectedIds.length <= MAX_BULK) return true;
    setNotice({ tone: 'destructive', text: `Mỗi lần làm tối đa ${MAX_BULK} sản phẩm. Bạn đang chọn ${selectedIds.length}.` });
    return false;
  };
  async function copySelected() {
    if (withinBulkLimit() && await confirm({ title: `Sao chép ${selectedIds.length} sản phẩm?`, description: 'Bản sao có mã mới, đang ngừng bán và tồn kho bằng 0.', confirmLabel: 'Sao chép', destructive: false })) copyProducts(selectedIds);
  }
  async function deleteSelected() {
    if (withinBulkLimit() && await confirm({ title: `Xóa ${selectedIds.length} sản phẩm?`, description: 'Không khôi phục lại được. Sản phẩm đã có đơn hàng hoặc lịch sử kho sẽ được giữ lại.', confirmLabel: `Xóa ${selectedIds.length} sản phẩm` })) deleteProducts(selectedIds);
  }
  async function deleteOne(product) {
    if (await confirm({ title: `Xóa ${product.name}?`, description: `Mã ${product.productCode}. Không khôi phục lại được.`, confirmLabel: 'Xóa sản phẩm' })) deleteProducts([product.id]);
  }
  const exportProducts = (format) => run(async () => {
    const file = await exportAdminProducts({ ...query, format });
    saveFile(file.blob, file.filename);
    toast.success(`Đã xuất ${file.filename}.`);
  });
  function importProducts(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { setNotice({ tone: 'destructive', text: 'File nhập không được quá 10 MB.' }); return; }
    run(async () => {
      const form = new FormData();
      form.append('file', file);
      const { summary, failedRecordsDownload: failures } = await importAdminProducts(form);
      reload();
      if (failures?.content) saveFile(new Blob([failures.content], { type: failures.contentType || 'application/json' }), failures.fileName || 'product-import-errors.json');
      const done = `Đã nhập ${summary.importedCount} trên ${summary.totalRecords} sản phẩm, tồn kho bắt đầu từ 0.`;
      if (summary.failedCount) setNotice({ tone: 'warning', text: `${done} ${summary.failedCount} dòng lỗi nằm trong file vừa tải về.` });
      else toast.success(done);
    });
  }

  function openEditor(productId) {
    setDetailId(null);
    setEditor({ productId });
  }
  function withOneSelected(action) {
    if (selectedIds.length === 1) action(selectedIds[0]);
    else setNotice({ tone: 'warning', text: 'Hãy tick đúng một sản phẩm rồi dùng phím tắt này.' });
  }
  function withSelection(action) {
    if (selectedIds.length) action();
    else setNotice({ tone: 'warning', text: 'Hãy tick ít nhất một sản phẩm rồi dùng phím tắt này.' });
  }

  const handleShortcut = useEffectEvent((event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName) || (target.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'file'].includes(target.type)));
    if (typing || event.metaKey || event.repeat) return;
    if (showShortcuts && (event.key === '?' || (event.altKey && event.code === 'KeyH'))) { event.preventDefault(); setShowShortcuts(false); return; }
    // Đang mở hộp thoại hoặc menu thì phím tắt của trang tạm nghỉ.
    if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
    const altActions = {
      KeyN: () => openEditor(null),
      KeyV: () => withOneSelected(setDetailId),
      KeyE: () => withOneSelected(openEditor),
      KeyD: () => withSelection(deleteSelected),
      KeyC: () => withSelection(copySelected),
      KeyQ: () => searchRef.current?.focus(),
      KeyI: () => importRef.current?.click(),
      KeyX: () => setExportOpen(true),
      KeyH: () => setShowShortcuts(true),
    };
    let action;
    if (event.altKey && !event.ctrlKey) action = altActions[event.code];
    else if (!event.altKey && !event.ctrlKey && event.key === '?') action = altActions.KeyH;
    else if (!event.altKey && (event.key === '/' || (event.ctrlKey && event.key.toLowerCase() === 'k'))) action = altActions.KeyQ;
    if (!action) return;
    event.preventDefault();
    if (!busy) action();
  });
  useEffect(() => {
    const listener = (event) => handleShortcut(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const names = (items) => items.map((item) => [item.id, item.name]);
  return (
    <AdminPage title="Sản phẩm" actions={<>
      <RefreshButton loading={loading} onClick={refresh} />
      <Button variant="outline" disabled={busy} onClick={() => importRef.current?.click()}><UploadIcon aria-hidden="true" />Nhập file</Button>
      <ExportMenu open={exportOpen} onOpenChange={setExportOpen} busy={busy} onExport={exportProducts} />
      <Button onClick={() => openEditor(null)}><PlusIcon aria-hidden="true" />Thêm sản phẩm</Button>
      <input ref={importRef} type="file" accept=".xlsx,.json,.xml" hidden aria-label="Chọn file để nhập sản phẩm" onChange={importProducts} />
    </>}>
      <TabBar label="Lọc theo trạng thái" value={filters.status} onChange={(value) => changeFilter('status', value)} items={[['', 'Tất cả'], ['ACTIVE', 'Đang bán'], ['INACTIVE', 'Ngừng bán']].map(([value, label]) => ({ value, label, count: value === filters.status && data ? pagination.totalItems : undefined }))} />
      <Toolbar>
        <SearchBox ref={searchRef} aria-label="Tìm sản phẩm" placeholder="Tìm tên, mã, mô tả, đội bóng" value={filters.keyword} onChange={(event) => changeFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc danh mục" all="Mọi danh mục" options={names(catalog.categories)} value={filters.categoryId} onChange={(value) => changeFilter('categoryId', value)} />
        <FilterSelect label="Lọc đội bóng" all="Mọi đội bóng" options={names(catalog.teams)} value={filters.teamId} onChange={(value) => changeFilter('teamId', value)} />
        <FilterSelect label="Lọc mùa giải" all="Mọi mùa giải" options={names(catalog.seasons)} value={filters.seasonId} onChange={(value) => changeFilter('seasonId', value)} />
        <FilterSelect label="Lọc loại áo" all="Mọi loại áo" options={Object.entries(SHIRT_TYPE_LABELS)} value={filters.shirtType} onChange={(value) => changeFilter('shirtType', value)} />
        <FilterSelect label="Sắp xếp" options={SORTS} value={sort} onChange={(value) => { setSort(value); setPage(1); }} className="sm:w-48" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="outline"><Columns3Icon aria-hidden="true" />Cột</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Cột hiển thị</DropdownMenuLabel>
            {COLUMNS.map((column) => <DropdownMenuCheckboxItem key={column.key} checked={columnKeys.includes(column.key)} onCheckedChange={(checked) => saveColumns(checked ? [...columnKeys, column.key] : columnKeys.filter((key) => key !== column.key))}>{column.label}</DropdownMenuCheckboxItem>)}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => saveColumns(DEFAULT_COLUMN_KEYS)}>Về mặc định</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Toolbar>

      {catalogError && <Alert onRetry={reloadCatalog}>Không tải được danh mục, đội bóng và mùa giải. {catalogError}</Alert>}
      {error && products.length > 0 && <Alert onRetry={refresh}>{error}</Alert>}
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {selectedIds.length > 0 && (
        <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 bg-primary px-4 py-2 text-primary-foreground">
          <span role="status" className="mr-2 font-semibold">Đã chọn {selectedIds.length}</span>
          <Button size="sm" className="border-white/40" disabled={busy} onClick={copySelected}>Sao chép</Button>
          <Button size="sm" className="border-white/40" disabled={busy} onClick={deleteSelected}>Xóa</Button>
          <TextLink className="ml-auto" onClick={() => setSelectedIds([])}>Bỏ chọn</TextLink>
        </div>
      )}

      <div className="border">
        <Table label="Danh sách sản phẩm" aria-busy={loading}>
          <TableHeader><TableRow>
            <TableHead className="w-10"><Checkbox className="align-middle" aria-label="Chọn mọi sản phẩm trên trang" checked={products.length > 0 && pageSelected === products.length} indeterminate={pageSelected > 0 && pageSelected < products.length} disabled={!products.length} onChange={(event) => { const ids = products.map((product) => product.id); setSelectedIds((current) => event.target.checked ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id))); }} /></TableHead>
            {columns.map((column) => <TableHead key={column.key} numeric={column.numeric}>{column.label}</TableHead>)}
            <TableHead pin><span className="sr-only">Thao tác</span></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {products.length === 0 && <TableStatus loading={loading} error={error} onRetry={refresh} colSpan={columns.length + 2} loadingLabel="Đang tải sản phẩm…" emptyTitle={filtered ? 'Không có sản phẩm nào khớp' : 'Chưa có sản phẩm nào'} emptyDescription={filtered ? 'Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.' : 'Thêm sản phẩm đầu tiên hoặc nhập từ file Excel, JSON, XML.'} emptyAction={filtered ? <Button variant="outline" onClick={() => { setFilters(NO_FILTERS); setPage(1); }}>Bỏ lọc</Button> : <Button onClick={() => openEditor(null)}>Thêm sản phẩm</Button>} />}
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell><Checkbox className="align-middle" aria-label={'Chọn ' + product.name} checked={selectedIds.includes(product.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /></TableCell>
                {columns.map((column) => <TableCell key={column.key} numeric={column.numeric}><Cell product={product} column={column.key} onOpen={() => setDetailId(product.id)} /></TableCell>)}
                <TableCell pin><div className="flex justify-end gap-1">
                  <Button variant="outline" size="sm" className="max-sm:hidden" aria-label={'Sửa ' + product.name} onClick={() => openEditor(product.id)}>Sửa</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={'Thao tác khác với ' + product.name}><EllipsisIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setDetailId(product.id)}>Xem chi tiết</DropdownMenuItem>
                      <DropdownMenuItem className="sm:hidden" onSelect={() => openEditor(product.id)}>Sửa</DropdownMenuItem>
                      <DropdownMenuItem disabled={busy} onSelect={() => copyProducts([product.id])}>Sao chép</DropdownMenuItem>
                      <DropdownMenuItem disabled={busy} onSelect={() => toggleStatus(product)}>{product.status === 'ACTIVE' ? 'Ngừng bán' : 'Mở bán'}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive disabled={busy} onSelect={() => deleteOne(product)}>Xóa</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager page={page} totalPages={pagination.totalPages} disabled={loading} onPage={setPage} pageSize={limit} pageSizes={PAGE_SIZES} onPageSize={(size) => { setLimit(size); setPage(1); }} summary={<span className="flex items-center gap-3"><span>{products.length} trên {pagination.totalItems.toLocaleString('vi-VN')} sản phẩm</span><Tooltip label="Phím tắt (?)"><Button variant="ghost" size="icon-sm" aria-label="Xem phím tắt" onClick={() => setShowShortcuts(true)}><KeyboardIcon aria-hidden="true" /></Button></Tooltip></span>} />

      {editor && <ProductEditor key={editor.productId || 'new'} productId={editor.productId} catalog={catalog} onClose={(changed) => { setEditor(null); if (changed) reload(); }} onSaved={(message) => { setEditor(null); setSelectedIds([]); reload(); toast.success(message); }} />}
      {detailId && <ProductDetail productId={detailId} onClose={() => setDetailId(null)} onEdit={() => openEditor(detailId)} />}
      <ShortcutsDialog open={showShortcuts} onClose={() => setShowShortcuts(false)} />
      {confirmDialog}
    </AdminPage>
  );
}
