import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { TabBar } from '@/components/ui/tab-bar';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { getAdminOrder, listAdminOrders, performAdminOrderAction } from '../services/api';
import { SHIRT_TYPE_LABELS, endOfDayIso, formatDate, startOfDayIso } from '../utils/format';
import { ORDER_STATUS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS } from '../utils/labels';
import ActionDialog from './components/ActionDialog';
import AdminPage from './components/AdminPage';
import { DateCell, StatusBadge, TwoLines } from './components/Cells';
import ListTable from './components/ListTable';
import { DateRange, FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const MAX_REASON = 1000;
const MAX_DELIVERY_FAILURES = 3;
const NO_FILTERS = { keyword: '', status: '', paymentStatus: '', from: '', to: '', sort: 'createdAt:desc' };
const SORTS = [['createdAt:desc', 'Mới đặt trước'], ['createdAt:asc', 'Cũ nhất trước'], ['totalAmount:desc', 'Giá trị cao trước'], ['totalAmount:asc', 'Giá trị thấp trước'], ['orderCode:asc', 'Mã đơn tăng dần'], ['orderCode:desc', 'Mã đơn giảm dần']];

/** endpoint: phần cuối của /v1/admin/orders/:id/<endpoint>. reasonLabel: thao tác bắt buộc có lý do. */
const ACTIONS = {
  confirm: { endpoint: 'confirm', label: 'Xác nhận đơn', description: 'Khách sẽ được báo là đơn đã xác nhận.', done: 'Đã xác nhận đơn' },
  reject: { endpoint: 'reject', label: 'Từ chối đơn', description: 'Đơn bị từ chối không mở lại được. Tồn kho được cộng trả.', reasonLabel: 'Lý do từ chối', destructive: true, done: 'Đã từ chối đơn' },
  ship: { endpoint: 'ship', label: 'Giao cho vận chuyển', description: 'Đơn chuyển sang trạng thái Đang giao.', done: 'Đã giao cho vận chuyển đơn' },
  deliver: { endpoint: 'deliver', label: 'Xác nhận đã giao', description: 'Doanh thu của đơn được ghi nhận khi xác nhận.', done: 'Đã giao xong đơn' },
  fail: { endpoint: 'delivery-failures', label: 'Ghi nhận giao không thành công', description: `Sau ${MAX_DELIVERY_FAILURES} lần không thành công mới được hủy đơn.`, reasonLabel: 'Lý do', done: 'Đã ghi nhận lần giao không thành công của đơn' },
  cancel: { endpoint: 'cancel', label: 'Hủy đơn', description: 'Đơn đã hủy không mở lại được. Tồn kho được cộng trả.', reasonLabel: 'Lý do hủy', destructive: true, done: 'Đã hủy đơn' },
  collectCod: { endpoint: 'confirm-payment', label: 'Xác nhận đã thu tiền', description: 'Dùng khi đã nhận đủ tiền mặt của đơn này.', done: 'Đã ghi nhận thanh toán của đơn' },
  confirmTransfer: { endpoint: 'confirm-payment', label: 'Xác nhận đã nhận chuyển khoản', description: 'Hãy kiểm tra tài khoản ngân hàng đã nhận đủ tiền trước khi xác nhận.', done: 'Đã ghi nhận chuyển khoản của đơn' },
};

/** Việc làm được với đơn ở trạng thái hiện tại. Việc chính đứng cuối, là nút đậm. */
function availableActions(order) {
  const unpaid = order.paymentStatus === 'UNPAID';
  const transfer = order.paymentMethod === 'BANK_TRANSFER';
  switch (order.status) {
    case 'PENDING_CONFIRMATION': return ['reject', transfer && unpaid ? 'confirmTransfer' : 'confirm'];
    case 'CONFIRMED': return ['ship'];
    case 'SHIPPING': return [(order.deliveryFailures || []).length < MAX_DELIVERY_FAILURES ? 'fail' : 'cancel', 'deliver'];
    case 'DELIVERED': return unpaid && !transfer ? ['collectCod'] : [];
    default: return [];
  }
}

function OrderDetail({ order }) {
  const failures = order.deliveryFailures || [];
  const heading = 'mb-3 text-base';
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-x-6 gap-y-2"><StatusBadge map={ORDER_STATUS} value={order.status} /><StatusBadge map={PAYMENT_STATUS} value={order.paymentStatus} /></div>
      {failures.length > 0 && <Alert tone="warning"><p className="font-semibold">Giao không thành công {failures.length} trên {MAX_DELIVERY_FAILURES} lần</p><ul>{failures.map((failure) => <li key={failure.id}>{formatDate(failure.attemptedAt)}: {failure.reason}</li>)}</ul></Alert>}
      <section><h3 className={heading}>Sản phẩm</h3><ul className="border-t">{order.orderItems.map((item) => <li key={item.id} className="flex justify-between gap-6 border-b py-3 text-sm"><span className="flex min-w-0 flex-col gap-1"><span className="font-semibold">{item.productNameSnapshot}</span><span className="text-muted-foreground">{item.productCodeSnapshot}, {(SHIRT_TYPE_LABELS[item.shirtTypeSnapshot] || item.shirtTypeSnapshot).toLowerCase()}, cỡ {item.sizeSnapshot}, số lượng {item.quantity}</span></span><Price value={item.lineTotal} /></li>)}</ul></section>
      <DefinitionList items={[
        ['Tạm tính', <Price key="subtotal" value={order.subtotal} />],
        [order.couponCodeSnapshot ? `Giảm giá (${order.couponCodeSnapshot})` : 'Giảm giá', <Price key="discount" value={-Number(order.discountAmount)} />],
        ['Phí giao hàng', <Price key="shipping" value={order.shippingFee} />],
        ['Tổng cộng', <Price key="total" value={order.totalAmount} className="text-lg" />],
        ['Thanh toán', PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod],
        ...(order.codPayment ? [['Đã thu tiền mặt', formatDate(order.codPayment.paidAt)]] : []),
      ]} />
      <div className="grid gap-8 sm:grid-cols-2">
        <section className="text-sm"><h3 className={heading}>Giao tới</h3><p className="font-semibold">{order.recipientNameSnapshot}</p><p>{order.recipientPhoneSnapshot}</p><p className="text-muted-foreground">{[order.detailAddressSnapshot, order.wardSnapshot, order.provinceSnapshot].filter(Boolean).join(', ')}</p></section>
        <section className="min-w-0 text-sm"><h3 className={heading}>Tài khoản đặt</h3><p className="font-semibold">{order.customer?.fullName || '—'}</p><p className="wrap-anywhere">{order.customer?.email || '—'}</p><p>{order.customer?.phone || 'Chưa có số điện thoại'}</p></section>
      </div>
      <section><h3 className={heading}>Tiến trình</h3><ol className="border-t">{order.statusHistories.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-x-6 border-b py-3 text-sm"><span className="font-semibold">{item.oldStatus === item.newStatus ? 'Cập nhật thanh toán' : ORDER_STATUS[item.newStatus]?.label || item.newStatus}</span><time dateTime={item.createdAt} className="text-muted-foreground">{formatDate(item.createdAt)}</time><span className="basis-full text-muted-foreground">{item.changedByNameSnapshot || 'Hệ thống'}{item.reason ? ': ' + item.reason : ''}</span></li>)}</ol></section>
    </div>
  );
}

function OrderSheet({ summary, onClose, onChanged }) {
  const { data, error, loading, reload } = useLoad(summary.id, () => getAdminOrder(summary.id));
  const [actionKey, setActionKey] = useState(null);
  const order = data?.order;
  const actions = order ? availableActions(order) : [];
  const action = ACTIONS[actionKey];

  async function submitAction(reason) {
    await performAdminOrderAction(order.id, action.endpoint, action.reasonLabel ? { reason } : undefined);
    setActionKey(null);
    reload();
    onChanged();
    toast.success(`${action.done} ${order.orderCode}.`);
  }
  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent title={'Đơn ' + summary.orderCode} description={'Đặt lúc ' + formatDate(summary.createdAt)} footer={actions.length > 0 && actions.map((key, index) => <Button key={key} disabled={loading} variant={index === actions.length - 1 ? 'default' : ACTIONS[key].destructive ? 'destructive-outline' : 'outline'} onClick={() => setActionKey(key)}>{ACTIONS[key].label}</Button>)}>
        {error ? <ErrorState title="Không tải được đơn hàng" message={error} onRetry={reload} /> : order ? <OrderDetail order={order} /> : <PanelSkeleton label="Đang tải đơn hàng…" />}
        {action && <ActionDialog key={actionKey} title={`${action.label}?`} description={`Đơn ${order.orderCode}. ${action.description}`} confirmLabel={action.label} destructive={action.destructive} reasonLabel={action.reasonLabel} maxReason={MAX_REASON} onSubmit={submitAction} onClose={() => setActionKey(null)} />}
      </SheetContent>
    </Sheet>
  );
}

export default function OrdersPage() {
  const query = useListQuery(NO_FILTERS);
  const [selected, setSelected] = useState(null);
  const { filters, setFilter } = query;
  const [sortBy, sortOrder] = filters.sort.split(':');
  const params = { page: query.page, limit: query.limit, keyword: filters.keyword.trim(), status: filters.status, paymentStatus: filters.paymentStatus, dateFrom: startOfDayIso(filters.from), dateTo: endOfDayIso(filters.to), sortBy, sortOrder };
  const list = useLoad(JSON.stringify(params), (signal) => listAdminOrders(params, { signal }), { delay: 220 });
  const columns = [
    { label: 'Mã đơn', cell: (item) => <button type="button" className="font-semibold whitespace-nowrap underline-offset-4 hover:underline" onClick={() => setSelected(item)}>{item.orderCode}</button> },
    { label: 'Khách hàng', cell: (item) => <TwoLines main={item.customer.fullName} sub={item.customer.email || item.customer.phone} /> },
    { label: 'Ngày đặt', cell: (item) => <DateCell value={item.createdAt} /> },
    { label: 'Trạng thái', cell: (item) => <StatusBadge map={ORDER_STATUS} value={item.status} /> },
    { label: 'Thanh toán', cell: (item) => <StatusBadge map={PAYMENT_STATUS} value={item.paymentStatus} /> },
    { label: 'Tổng tiền', numeric: true, cell: (item) => <Price value={item.totalAmount} /> },
    { label: 'Thao tác', pin: true, cell: (item) => <Button variant="outline" size="sm" aria-label={'Xem đơn ' + item.orderCode} onClick={() => setSelected(item)}>Xem</Button> },
  ];
  return (
    <AdminPage title="Đơn hàng" actions={<RefreshButton loading={list.loading} onClick={list.reload} />}>
      <TabBar label="Lọc theo trạng thái đơn" value={filters.status} onChange={(value) => setFilter('status', value)} items={[{ value: '', label: 'Tất cả' }, ...Object.entries(ORDER_STATUS).map(([value, status]) => ({ value, label: status.label }))].map((item) => ({ ...item, count: item.value === filters.status && list.data ? list.data.pagination.totalItems : undefined }))} />
      <Toolbar>
        <SearchBox aria-label="Tìm đơn hàng" placeholder="Tìm mã đơn, tên, email, số điện thoại" value={filters.keyword} onChange={(event) => setFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc thanh toán" all="Mọi thanh toán" options={Object.entries(PAYMENT_STATUS).map(([value, status]) => [value, status.label])} value={filters.paymentStatus} onChange={(value) => setFilter('paymentStatus', value)} className="sm:w-44" />
        <DateRange from={filters.from} to={filters.to} onChange={setFilter} />
        <FilterSelect label="Sắp xếp" options={SORTS} value={filters.sort} onChange={(value) => setFilter('sort', value)} className="sm:w-48" />
      </Toolbar>
      <ListTable label="Danh sách đơn hàng" list={list} query={query} columns={columns} unit="đơn hàng" emptyTitle="Chưa có đơn hàng nào" emptyDescription="Đơn mới của khách sẽ hiện ở đây." />
      {selected && <OrderSheet key={selected.id} summary={selected} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </AdminPage>
  );
}
