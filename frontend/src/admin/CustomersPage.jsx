import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { getAdminCustomer, listAdminCustomerOrders, listAdminCustomers, updateAdminCustomerStatus } from '../services/api';
import { formatDate } from '../utils/format';
import { ACCOUNT_STATUS, ORDER_STATUS, PAYMENT_STATUS } from '../utils/labels';
import ActionDialog from './components/ActionDialog';
import AdminPage from './components/AdminPage';
import { DateCell, StatusBadge, TwoLines } from './components/Cells';
import ListTable from './components/ListTable';
import { FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const MAX_REASON = 500;
const NO_FILTERS = { keyword: '', status: '', sort: 'newest' };
const NO_ORDER_FILTERS = { status: '', paymentStatus: '' };
const toOptions = (map) => Object.entries(map).map(([value, item]) => [value, item.label]);

function CustomerOrders({ customerId }) {
  const query = useListQuery(NO_ORDER_FILTERS);
  const params = { page: query.page, limit: query.limit, ...query.filters };
  const list = useLoad(JSON.stringify(params), (signal) => listAdminCustomerOrders(customerId, params, { signal }));
  const columns = [
    { label: 'Mã đơn', cell: (item) => <TwoLines main={item.orderCode} sub={`${item.itemCount} sản phẩm`} /> },
    { label: 'Ngày đặt', cell: (item) => <DateCell value={item.createdAt} /> },
    { label: 'Trạng thái', cell: (item) => <StatusBadge map={ORDER_STATUS} value={item.status} /> },
    { label: 'Thanh toán', cell: (item) => <StatusBadge map={PAYMENT_STATUS} value={item.paymentStatus} /> },
    { label: 'Tổng tiền', numeric: true, cell: (item) => <Price value={item.totalAmount} /> },
  ];
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-base">Đơn hàng</h3>
      <Toolbar><FilterSelect label="Lọc trạng thái đơn" all="Mọi trạng thái" options={toOptions(ORDER_STATUS)} value={query.filters.status} onChange={(value) => query.setFilter('status', value)} /><FilterSelect label="Lọc thanh toán" all="Mọi thanh toán" options={toOptions(PAYMENT_STATUS)} value={query.filters.paymentStatus} onChange={(value) => query.setFilter('paymentStatus', value)} className="sm:w-44" /></Toolbar>
      <ListTable label="Đơn hàng của khách" list={list} query={query} columns={columns} rows={3} unit="đơn hàng" emptyTitle="Khách chưa đặt đơn nào" />
    </section>
  );
}

function CustomerDetail({ customer }) {
  const counts = customer.orderCountsByStatus || {};
  const usedStatuses = Object.entries(ORDER_STATUS).filter(([key]) => counts[key] > 0);
  return (
    <div className="flex flex-col gap-8">
      <DefinitionList items={[
        ['Trạng thái', <StatusBadge key="status" map={ACCOUNT_STATUS} value={customer.status} />],
        ['Email', customer.email],
        ['Số điện thoại', customer.phone || 'Chưa có'],
        ['Tổng số đơn', customer.orderCount.toLocaleString('vi-VN')],
        ['Đơn đã giao', customer.deliveredOrderCount.toLocaleString('vi-VN')],
        ['Tổng tiền đơn đã giao', <Price key="total" value={customer.deliveredOrderTotal} />],
      ]} />
      {usedStatuses.length > 0 && <section><h3 className="mb-3 text-base">Đơn theo trạng thái</h3><ul className="flex flex-wrap gap-x-6 gap-y-2">{usedStatuses.map(([key]) => <li key={key} className="flex items-center gap-2"><StatusBadge map={ORDER_STATUS} value={key} /><span className="font-semibold">{counts[key]}</span></li>)}</ul></section>}
      <section><h3 className="mb-3 text-base">Địa chỉ giao hàng</h3>
        {customer.addresses.length > 0
          ? <ul className="border-t">{customer.addresses.map((address) => <li key={address.id} className="border-b py-3 text-sm"><p className="font-semibold">{address.recipientName}, {address.recipientPhone}{address.isDefault && <span className="font-normal text-muted-foreground"> (mặc định)</span>}</p><p className="text-muted-foreground">{[address.detailAddress, address.ward, address.province].filter(Boolean).join(', ')}</p></li>)}</ul>
          : <p className="text-sm text-muted-foreground">Khách chưa lưu địa chỉ nào.</p>}
      </section>
      <CustomerOrders customerId={customer.id} />
    </div>
  );
}

function CustomerSheet({ summary, onClose, onChanged }) {
  const { data, error, loading, reload } = useLoad(summary.id, () => getAdminCustomer(summary.id));
  const [changing, setChanging] = useState(false);
  const customer = data?.customer;
  const locking = customer?.status === 'ACTIVE';

  async function changeStatus(reason) {
    await updateAdminCustomerStatus(customer.id, locking ? 'LOCKED' : 'ACTIVE', locking ? reason : undefined);
    setChanging(false);
    reload();
    onChanged();
    toast.success(`${locking ? 'Đã khóa' : 'Đã mở khóa'} tài khoản ${customer.fullName}.`);
  }
  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="sm:max-w-2xl" title={summary.fullName} description={'Tham gia ' + formatDate(summary.createdAt)} footer={customer && <Button variant={locking ? 'destructive-outline' : 'default'} disabled={loading} onClick={() => setChanging(true)}>{locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}</Button>}>
        {error ? <ErrorState title="Không tải được khách hàng" message={error} onRetry={reload} /> : customer ? <CustomerDetail customer={customer} /> : <PanelSkeleton label="Đang tải khách hàng…" />}
        {changing && <ActionDialog title={locking ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'} description={locking ? `${customer.fullName} sẽ bị đăng xuất và không đăng nhập lại được cho tới khi mở khóa.` : `${customer.fullName} sẽ đăng nhập và mua hàng lại được.`} confirmLabel={locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'} destructive={locking} reasonLabel={locking ? 'Lý do khóa' : undefined} maxReason={MAX_REASON} onSubmit={changeStatus} onClose={() => setChanging(false)} />}
      </SheetContent>
    </Sheet>
  );
}

export default function CustomersPage() {
  const query = useListQuery(NO_FILTERS);
  const [selected, setSelected] = useState(null);
  const { filters, setFilter } = query;
  const params = { page: query.page, limit: query.limit, ...filters, keyword: filters.keyword.trim() };
  const list = useLoad(JSON.stringify(params), (signal) => listAdminCustomers(params, { signal }), { delay: 220 });
  const columns = [
    { label: 'Khách hàng', cell: (item) => <button type="button" className="text-left font-semibold underline-offset-4 hover:underline" onClick={() => setSelected(item)}>{item.fullName}</button> },
    { label: 'Email', cell: (item) => item.email },
    { label: 'Số điện thoại', cell: (item) => <span className="whitespace-nowrap">{item.phone || '—'}</span> },
    { label: 'Ngày tham gia', cell: (item) => <DateCell value={item.createdAt} /> },
    { label: 'Số đơn', numeric: true, cell: (item) => item.orderCount.toLocaleString('vi-VN') },
    { label: 'Trạng thái', cell: (item) => <StatusBadge map={ACCOUNT_STATUS} value={item.status} /> },
    { label: 'Thao tác', pin: true, cell: (item) => <Button variant="outline" size="sm" aria-label={'Xem ' + item.fullName} onClick={() => setSelected(item)}>Xem</Button> },
  ];
  return (
    <AdminPage title="Khách hàng" actions={<RefreshButton loading={list.loading} onClick={list.reload} />}>
      <Toolbar>
        <SearchBox aria-label="Tìm khách hàng" placeholder="Tìm tên, email, số điện thoại" value={filters.keyword} onChange={(event) => setFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc trạng thái" all="Mọi trạng thái" options={toOptions(ACCOUNT_STATUS)} value={filters.status} onChange={(value) => setFilter('status', value)} />
        <FilterSelect label="Sắp xếp" options={[['newest', 'Mới tham gia trước'], ['oldest', 'Cũ nhất trước']]} value={filters.sort} onChange={(value) => setFilter('sort', value)} className="sm:w-48" />
      </Toolbar>
      <ListTable label="Danh sách khách hàng" list={list} query={query} columns={columns} unit="khách hàng" emptyTitle="Chưa có khách hàng nào" emptyDescription="Khách đăng ký tài khoản sẽ hiện ở đây." />
      {selected && <CustomerSheet key={selected.id} summary={selected} onClose={() => setSelected(null)} onChanged={list.reload} />}
    </AdminPage>
  );
}
