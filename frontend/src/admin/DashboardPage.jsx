import { useState } from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useLoad } from '../hooks/use-load';
import { getAdminDashboard } from '../services/api';
import { formatPrice } from '../utils/format';
import { ORDER_STATUS } from '../utils/labels';
import AdminPage from './components/AdminPage';
import BarChart from './components/BarChart';
import { StatusBadge } from './components/Cells';
import { FilterSelect, RefreshButton } from './components/Toolbar';

const PERIODS = [['day', '7 ngày gần nhất'], ['month', '6 tháng gần nhất']];
const count = (value) => Number(value || 0).toLocaleString('vi-VN');

/** "2026-12-24" thành "24/12", "2026-12" thành "12/2026". */
function bucketLabel(bucket) {
  const [year, month, day] = bucket.split('-');
  return day ? `${day}/${month}` : `${month}/${year}`;
}

function Figure({ label, value, note }) {
  return <div className="flex flex-col gap-1 border-t border-foreground pt-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-xl font-semibold sm:text-2xl">{value}</dd>{note && <dd className="text-muted-foreground">{note}</dd>}</div>;
}

function RevenueCard({ trends, period }) {
  const [showTable, setShowTable] = useState(false);
  const unit = period === 'month' ? 'tháng' : 'ngày';
  const bars = trends.map((item) => ({ key: item.bucket, label: bucketLabel(item.bucket), value: Number(item.revenue), detail: `${bucketLabel(item.bucket)}: ${formatPrice(item.revenue)}, ${count(item.orderCount)} đơn` }));
  const hasRevenue = bars.some((bar) => bar.value > 0);
  return (
    <Card title={`Doanh thu theo ${unit}`} description="Tính trên đơn đã giao, đơn vị đồng." action={<Button variant="outline" size="sm" aria-pressed={showTable} onClick={() => setShowTable(!showTable)}>{showTable ? 'Xem biểu đồ' : 'Xem bảng số'}</Button>}>
      {showTable
        ? <Table label={`Doanh thu và số đơn theo ${unit}`}><TableHeader><TableRow><TableHead>{period === 'month' ? 'Tháng' : 'Ngày'}</TableHead><TableHead numeric>Doanh thu</TableHead><TableHead numeric>Số đơn</TableHead></TableRow></TableHeader><TableBody>{trends.map((item) => <TableRow key={item.bucket}><TableCell>{bucketLabel(item.bucket)}</TableCell><TableCell numeric>{formatPrice(item.revenue)}</TableCell><TableCell numeric>{count(item.orderCount)}</TableCell></TableRow>)}</TableBody></Table>
        : hasRevenue ? <BarChart label={`Biểu đồ cột doanh thu theo ${unit}`} bars={bars} />
          : <EmptyState title="Chưa có doanh thu trong thời gian này" description="Doanh thu được tính khi đơn chuyển sang Đã giao." />}
    </Card>
  );
}

function OrdersCard({ counts }) {
  const total = Object.values(counts).reduce((sum, value) => sum + Number(value), 0);
  return (
    <Card title="Đơn hàng hiện có" description={`${count(total)} đơn, tính từ trước tới nay.`} action={<Button asChild variant="outline" size="sm"><Link to="/admin/orders">Xem đơn hàng</Link></Button>}>
      <ul className="border-t">{Object.keys(ORDER_STATUS).map((key) => <li key={key} className="flex justify-between gap-4 border-b py-3"><StatusBadge map={ORDER_STATUS} value={key} /><span className="font-semibold tabular-nums">{count(counts[key])}</span></li>)}</ul>
    </Card>
  );
}

function StockCard({ inventory }) {
  const rows = [['Cỡ áo đang bán', inventory.activeVariantCount], [`Sắp hết (còn ${count(inventory.lowStockThreshold)} trở xuống)`, inventory.lowStockVariantCount], ['Hết hàng', inventory.outOfStockVariantCount]];
  return (
    <Card title="Kho hàng" action={<Button asChild variant="outline" size="sm"><Link to="/admin/inventory">Xem kho</Link></Button>}>
      <dl className="border-t">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b py-3"><dt>{label}</dt><dd className="font-semibold tabular-nums">{count(value)}</dd></div>)}</dl>
    </Card>
  );
}

function TopProductsCard({ products }) {
  return (
    <Card title="Bán chạy trong kỳ">
      {products.length > 0
        ? <ol className="border-t">{products.map((item, index) => <li key={item.productId} className="flex items-baseline gap-4 border-b py-3"><span className="w-4 text-muted-foreground tabular-nums">{index + 1}</span><span className="min-w-0 flex-1 font-semibold">{item.productName}</span><span className="whitespace-nowrap tabular-nums">{count(item.quantitySold)} đã bán</span></li>)}</ol>
        : <EmptyState title="Chưa bán được sản phẩm nào trong kỳ" />}
    </Card>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState('day');
  const { data, error, loading, reload } = useLoad(period, (signal) => getAdminDashboard({ period }, { signal }));
  const dashboard = data?.dashboard;
  const waiting = dashboard?.orderStatusCounts.PENDING_CONFIRMATION || 0;
  const sum = (key) => dashboard.trends.reduce((total, item) => total + Number(item[key] || 0), 0);
  return (
    <AdminPage title="Tổng quan" actions={<><FilterSelect label="Khoảng thời gian" options={PERIODS} value={period} onChange={setPeriod} className="sm:w-48" /><RefreshButton loading={loading} onClick={reload} /></>}>
      {error && (dashboard ? <Alert onRetry={reload}>{error}</Alert> : <ErrorState title="Không tải được số liệu" message={error} onRetry={reload} />)}
      {!dashboard && !error && <PanelSkeleton label="Đang tải số liệu…" />}
      {dashboard && (
        <div aria-busy={loading} className={cn('flex flex-col gap-6 transition-opacity', loading && 'opacity-60')}>
          {waiting > 0 && <Link to="/admin/orders" className="flex items-center justify-between gap-4 bg-primary px-4 py-3 text-primary-foreground lg:px-6"><span><span className="font-semibold">{count(waiting)} đơn</span> đang chờ xác nhận</span><ArrowRightIcon className="size-4 shrink-0" aria-hidden="true" /></Link>}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 xl:grid-cols-4">
            <Figure label="Doanh thu trong kỳ" value={formatPrice(sum('revenue'))} note="Đơn đã giao" />
            <Figure label="Đơn trong kỳ" value={count(sum('orderCount'))} />
            <Figure label="Cỡ áo sắp hết" value={count(dashboard.inventory.lowStockVariantCount)} note={`Còn ${count(dashboard.inventory.lowStockThreshold)} trở xuống`} />
            <Figure label="Cỡ áo hết hàng" value={count(dashboard.inventory.outOfStockVariantCount)} note={`Trên ${count(dashboard.inventory.activeVariantCount)} cỡ đang bán`} />
          </dl>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-6"><RevenueCard trends={dashboard.trends} period={dashboard.period.type} /><TopProductsCard products={dashboard.topProducts} /></div>
            <div className="flex min-w-0 flex-col gap-6"><OrdersCard counts={dashboard.orderStatusCounts} /><StockCard inventory={dashboard.inventory} /></div>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
