import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { TabBar } from '@/components/ui/tab-bar';
import { cn } from '@/lib/utils';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { adjustAdminVariantStock, listAdminInventory, listAdminInventoryAdjustments } from '../services/api';
import { endOfDayIso, startOfDayIso } from '../utils/format';
import { PRODUCT_STATUS } from '../utils/labels';
import AdminPage from './components/AdminPage';
import { DateCell, StatusBadge, TwoLines } from './components/Cells';
import ListTable from './components/ListTable';
import { DateRange, FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const MAX_STOCK = 2147483647;
// Backend cố định bộ lọc "sắp hết" ở mức còn 1 đến 4.
const LOW_STOCK_LIMIT = 5;
const VIEWS = [{ value: 'stock', label: 'Tồn kho' }, { value: 'history', label: 'Lịch sử thay đổi' }];
const SOURCE_LABELS = {
  MANUAL: 'Admin chỉnh tay',
  ORDER_CREATED: 'Khách đặt hàng',
  ORDER_CANCELLED: 'Đơn bị hủy',
  ORDER_REJECTED: 'Đơn bị từ chối',
  DELIVERY_FAILURE_CANCELLED: 'Giao không thành công',
};
const NO_STOCK_FILTERS = { keyword: '', size: '', stock: '', variantStatus: '', productStatus: '' };
const NO_HISTORY_FILTERS = { sourceType: '', from: '', to: '' };

function StockLevel({ quantity }) {
  const note = quantity === 0 ? 'Hết hàng' : quantity < LOW_STOCK_LIMIT ? 'Sắp hết' : '';
  return <span className="inline-flex flex-col"><span className="font-semibold">{quantity.toLocaleString('vi-VN')}</span>{note && <span className={cn('text-xs', quantity === 0 ? 'text-destructive' : 'text-warning')}>{note}</span>}</span>;
}

function StockDialog({ variant, onClose, onSaved }) {
  const [quantity, setQuantity] = useState(String(variant.stockQuantity));
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function handleSubmit(event) {
    event.preventDefault();
    const next = Number(quantity);
    if (!quantity.trim() || !Number.isSafeInteger(next) || next < 0 || next > MAX_STOCK) { setFieldError('Tồn kho phải là số nguyên từ 0 trở lên.'); return; }
    setSaving(true);
    setError('');
    try {
      await adjustAdminVariantStock(variant.productId, variant.id, next);
      onSaved(`Đã lưu tồn kho ${variant.product.name}, cỡ ${variant.size}: ${next.toLocaleString('vi-VN')}.`);
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent size="sm" locked={saving} title="Chỉnh tồn kho" description={`${variant.product.name}, cỡ ${variant.size}. Mã ${variant.product.productCode}.`} footer={<><Button variant="outline" disabled={saving} onClick={onClose}>Đóng</Button><Button type="submit" form="stock-form" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu tồn kho'}</Button></>}>
        <form id="stock-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Field label="Số lượng mới" hint={`Hiện có ${variant.stockQuantity.toLocaleString('vi-VN')}. Thay đổi được ghi vào lịch sử kho.`} error={fieldError}><Input type="number" inputMode="numeric" min="0" max={MAX_STOCK} step="1" value={quantity} onChange={(event) => { setQuantity(event.target.value); setFieldError(''); }} /></Field>
          {error && <Alert>{error}</Alert>}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StockView({ query, list, onAdjust }) {
  const { filters, setFilter } = query;
  const columns = [
    { label: 'Sản phẩm', cell: (item) => <TwoLines main={item.product.name} sub={item.product.productCode} /> },
    { label: 'Cỡ', cell: (item) => item.size },
    { label: 'Tồn kho', numeric: true, cell: (item) => <StockLevel quantity={item.stockQuantity} /> },
    { label: 'Trạng thái cỡ', cell: (item) => <StatusBadge map={PRODUCT_STATUS} value={item.status} /> },
    { label: 'Cập nhật', cell: (item) => <DateCell value={item.updatedAt} /> },
    { label: 'Thao tác', pin: true, cell: (item) => <Button variant="outline" size="sm" aria-label={`Chỉnh tồn kho ${item.product.name}, cỡ ${item.size}`} onClick={() => onAdjust(item)}>Chỉnh</Button> },
  ];
  const statuses = Object.entries(PRODUCT_STATUS).map(([value, status]) => [value, status.label]);
  return (
    <>
      <Toolbar>
        <SearchBox aria-label="Tìm sản phẩm trong kho" placeholder="Tìm tên hoặc mã sản phẩm" value={filters.keyword} onChange={(event) => setFilter('keyword', event.target.value)} />
        <Input className="max-sm:flex-[1_1_6rem] sm:w-24" aria-label="Lọc cỡ" placeholder="Cỡ" value={filters.size} onChange={(event) => setFilter('size', event.target.value)} />
        <FilterSelect label="Lọc mức tồn" all="Mọi mức tồn" options={[['low', 'Sắp hết (còn 1 đến 4)'], ['out', 'Hết hàng']]} value={filters.stock} onChange={(value) => setFilter('stock', value)} className="sm:w-48" />
        <FilterSelect label="Lọc trạng thái cỡ" all="Mọi cỡ" options={statuses} value={filters.variantStatus} onChange={(value) => setFilter('variantStatus', value)} />
        <FilterSelect label="Lọc trạng thái sản phẩm" all="Mọi sản phẩm" options={statuses} value={filters.productStatus} onChange={(value) => setFilter('productStatus', value)} />
      </Toolbar>
      <ListTable label="Tồn kho theo cỡ" list={list} query={query} columns={columns} unit="cỡ áo" emptyTitle="Kho chưa có gì" emptyDescription="Thêm sản phẩm và kích cỡ thì tồn kho sẽ hiện ở đây." />
    </>
  );
}

function HistoryView({ query, list }) {
  const { filters, setFilter } = query;
  const columns = [
    { label: 'Thời gian', cell: (item) => <DateCell value={item.createdAt} /> },
    { label: 'Sản phẩm', cell: (item) => <TwoLines main={item.product.name} sub={item.product.productCode} /> },
    { label: 'Cỡ', cell: (item) => item.size },
    { label: 'Lý do', cell: (item) => <span className="whitespace-nowrap">{SOURCE_LABELS[item.sourceType] || item.sourceType}</span> },
    { label: 'Trước', numeric: true, cell: (item) => item.quantityBefore.toLocaleString('vi-VN') },
    { label: 'Thay đổi', numeric: true, cell: (item) => <span className="font-semibold">{(item.quantityAfter - item.quantityBefore).toLocaleString('vi-VN', { signDisplay: 'exceptZero' })}</span> },
    { label: 'Sau', numeric: true, cell: (item) => item.quantityAfter.toLocaleString('vi-VN') },
    { label: 'Đơn hàng', cell: (item) => item.orderId ? item.orderId.slice(0, 8).toUpperCase() : '—' },
  ];
  return (
    <>
      <Toolbar>
        <FilterSelect label="Lọc lý do thay đổi" all="Mọi lý do" options={Object.entries(SOURCE_LABELS)} value={filters.sourceType} onChange={(value) => setFilter('sourceType', value)} className="sm:w-52" />
        <DateRange from={filters.from} to={filters.to} onChange={setFilter} />
      </Toolbar>
      <ListTable label="Lịch sử thay đổi tồn kho" list={list} query={query} columns={columns} unit="lần thay đổi" emptyTitle="Chưa có thay đổi nào" emptyDescription="Mỗi lần tồn kho tăng hoặc giảm sẽ được ghi lại ở đây." />
    </>
  );
}

export default function InventoryPage() {
  const [view, setView] = useState('stock');
  const [adjusting, setAdjusting] = useState(null);
  const stockQuery = useListQuery(NO_STOCK_FILTERS);
  const historyQuery = useListQuery(NO_HISTORY_FILTERS);
  const { stock, keyword, ...stockFilters } = stockQuery.filters;
  const stockParams = { page: stockQuery.page, limit: stockQuery.limit, ...stockFilters, keyword: keyword.trim(), lowStock: stock === 'low', outOfStock: stock === 'out' };
  const historyParams = { page: historyQuery.page, limit: historyQuery.limit, sourceType: historyQuery.filters.sourceType, from: startOfDayIso(historyQuery.filters.from), to: endOfDayIso(historyQuery.filters.to) };
  const stockList = useLoad(view === 'stock' ? JSON.stringify(stockParams) : null, (signal) => listAdminInventory(stockParams, { signal }), { delay: 220 });
  const historyList = useLoad(view === 'history' ? JSON.stringify(historyParams) : null, (signal) => listAdminInventoryAdjustments(historyParams, { signal }), { delay: 220 });
  const active = view === 'stock' ? stockList : historyList;

  return (
    <AdminPage title="Kho hàng" actions={<RefreshButton loading={active.loading} onClick={active.reload} />}>
      <TabBar label="Chế độ xem kho" value={view} onChange={setView} items={VIEWS} />
      {view === 'stock' ? <StockView query={stockQuery} list={stockList} onAdjust={setAdjusting} /> : <HistoryView query={historyQuery} list={historyList} />}
      {adjusting && <StockDialog variant={adjusting} onClose={() => setAdjusting(null)} onSaved={(message) => { setAdjusting(null); stockList.reload(); toast.success(message); }} />}
    </AdminPage>
  );
}
