import { useState } from 'react';
import { MapPinIcon, PackageIcon } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { NativeSelect } from '@/components/ui/native-select';
import { Pager } from '@/components/ui/pager';
import { Price } from '@/components/ui/price';
import { ListSkeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { deleteCustomerAddress, getCustomerProfile, listCustomerAddresses, listCustomerOrders } from '../services/api';
import { formatDate } from '../utils/format';
import { ORDER_STATUS } from '../utils/labels';
import AddressDialog from './components/AddressDialog';
import OrderDetailSheet from './components/OrderDetailSheet';
import ProfileDialog from './components/ProfileDialog';

const MAX_ADDRESSES = 5;
const cardClass = 'bg-background px-4 text-sm shadow-soft';
const quietButton = 'h-9 border-border px-3 font-normal';

/** Một mục trong tài khoản: tên bên trái, nút bên phải, nội dung trong khung nổi nhẹ. */
function Section({ title, action, children }) {
  return <section className="flex flex-col gap-3"><div className="flex min-h-9 items-center justify-between gap-4"><h2 className="text-base font-normal">{title}</h2>{action}</div>{children}</section>;
}

function Contact({ profile: { data, error, reload, setData } }) {
  const [editing, setEditing] = useState(false);
  const rows = data && [['Họ và tên', data.fullName], ['Email', data.email], ['Số điện thoại', data.phone]];
  return (
    <Section title="Liên hệ" action={data && <Button variant="outline" className={quietButton} aria-label="Sửa thông tin liên hệ" onClick={() => setEditing(true)}>Sửa</Button>}>
      {error ? <ErrorState title="Không tải được thông tin" message={error} onRetry={reload} />
        : !data ? <ListSkeleton rows={2} label="Đang tải thông tin…" />
          : <dl className={cardClass}>{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-6 py-2 first:pt-4 last:pb-4"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className={cn('min-w-0 text-right wrap-anywhere', !value && 'text-muted-foreground')}>{value || 'Chưa có'}</dd></div>)}</dl>}
      {editing && <ProfileDialog profile={data} onClose={() => setEditing(false)} onSaved={(customer) => { setData(customer); setEditing(false); toast.success('Đã lưu thông tin.'); }} />}
    </Section>
  );
}

function Addresses({ profile }) {
  const { data, error, reload } = useLoad('addresses', async (signal) => (await listCustomerAddresses({ signal })).addresses || []);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  const isFull = data?.length >= MAX_ADDRESSES;

  async function removeAddress(address) {
    if (!(await confirm({ title: 'Xóa địa chỉ này?', description: `${address.detailAddress}, ${address.ward}, ${address.province}`, confirmLabel: 'Xóa địa chỉ' }))) return;
    setBusy(true);
    setActionError('');
    try {
      await deleteCustomerAddress(address.id);
      reload();
      toast.success('Đã xóa địa chỉ.');
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  const startAdding = () => setEditing({ recipientName: profile?.fullName, recipientPhone: profile?.phone, isDefault: !data.length });

  return (
    <Section title="Địa chỉ" action={data && !isFull && <Button variant="outline" className={quietButton} aria-label="Thêm địa chỉ" onClick={startAdding}>Thêm</Button>}>
      {actionError && <Alert>{actionError}</Alert>}
      {error ? <ErrorState title="Không tải được địa chỉ" message={error} onRetry={reload} />
        : !data ? <ListSkeleton rows={1} label="Đang tải địa chỉ…" />
          : !data.length ? <div className={cn(cardClass, 'flex items-center gap-4 py-4 text-muted-foreground')}><span className="flex size-10 shrink-0 items-center justify-center bg-muted text-foreground"><MapPinIcon className="size-4" aria-hidden="true" /></span>Chưa có địa chỉ nào</div>
            : <ul className={cardClass}>{data.map((address) => (
              <li key={address.id} className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t py-4 first:border-t-0">
                <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1"><p>{address.recipientName}, {address.recipientPhone}</p><p className="text-muted-foreground wrap-anywhere">{address.detailAddress}, {address.ward}, {address.province}</p>{address.isDefault && <p className="text-muted-foreground">Địa chỉ mặc định</p>}</div>
                <div className="flex gap-5"><TextLink disabled={busy} onClick={() => setEditing(address)}>Sửa</TextLink><TextLink disabled={busy} onClick={() => removeAddress(address)}>Xóa</TextLink></div>
              </li>
            ))}</ul>}
      {isFull && <p className="text-sm text-muted-foreground">Bạn đã lưu đủ {MAX_ADDRESSES} địa chỉ. Xóa bớt một địa chỉ để thêm mới.</p>}
      {editing && <AddressDialog address={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); toast.success('Đã lưu địa chỉ.'); }} />}
      {confirmDialog}
    </Section>
  );
}

function Orders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const query = { page, limit: 8, ...(status ? { status } : {}) };
  const { data, error, loading, reload } = useLoad(JSON.stringify(query), (signal) => listCustomerOrders(query, { signal }));
  const orders = data?.items || [];
  const totalPages = data?.pagination?.totalPages || 1;
  const totalItems = data?.pagination?.totalItems || 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3"><h2 className="text-base font-normal">Đơn hàng</h2><NativeSelect className="h-9 border-border" wrapperClassName="w-48" aria-label="Lọc theo trạng thái" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">Mọi trạng thái</option>{Object.entries(ORDER_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></div>
      {error ? <ErrorState title="Không tải được đơn hàng" message={error} onRetry={reload} />
        : !data ? <ListSkeleton label="Đang tải đơn hàng…" />
          : !orders.length ? <EmptyState icon={PackageIcon} title={status ? 'Không có đơn nào ở trạng thái này' : 'Bạn chưa có đơn hàng nào'} description={status ? undefined : 'Đơn hàng sẽ hiện ở đây sau khi bạn đặt.'}>{!status && <Button asChild size="lg"><Link to="/shop">Xem tất cả áo</Link></Button>}</EmptyState>
            : (
              <ul className={cardClass} aria-busy={loading}>{orders.map((order) => (
                <li key={order.id} className="border-t first:border-t-0">
                  <button type="button" onClick={() => setSelected(order)} className="group grid w-full grid-cols-2 items-center gap-x-6 gap-y-2 py-4 text-left md:grid-cols-[1fr_1fr_auto_4rem]">
                    <span className="flex flex-col"><span className="font-normal">{order.orderCode}</span><span className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</span></span>
                    <Badge tone={ORDER_STATUS[order.status]?.tone} className="max-md:justify-self-end">{ORDER_STATUS[order.status]?.label || order.status}</Badge>
                    <span className="flex flex-col md:items-end"><Price value={order.totalAmount} className="font-normal" /><span className="text-sm text-muted-foreground">{order.itemCount} mẫu áo</span></span>
                    <span className="justify-self-end underline decoration-input underline-offset-4 group-hover:decoration-current">Chi tiết</span>
                  </button>
                </li>
              ))}</ul>
            )}
      {!error && totalPages > 1 && <Pager page={page} totalPages={totalPages} disabled={loading} onPage={setPage} summary={`${totalItems.toLocaleString('vi-VN')} đơn hàng`} />}
      <OrderDetailSheet order={selected} onClose={() => setSelected(null)} onChanged={reload} />
    </div>
  );
}

function SideLink({ to, active, children }) {
  return <Link to={to} aria-current={active ? 'page' : undefined} className="flex min-h-9 items-center text-lg text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground max-lg:aria-[current=page]:underline max-lg:aria-[current=page]:decoration-1 max-lg:aria-[current=page]:underline-offset-8">{children}</Link>;
}

export default function AccountPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const profile = useLoad('profile', async (signal) => (await getCustomerProfile({ signal })).customer);
  const isOrders = params.get('tab') === 'orders';

  async function handleSignOut() {
    try {
      await signOut();
      toast.success('Bạn đã đăng xuất.');
      navigate('/home', { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <main className="store-container min-h-[60dvh] pt-4 lg:pt-6">
      <title>Tài khoản | 12SPORT</title>
      <h1 className="sr-only">Tài khoản</h1>
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_40rem]">
        <nav aria-label="Mục trong tài khoản" className="flex gap-6 lg:flex-col lg:gap-0"><SideLink to="/account?tab=orders" active={isOrders}>Đơn hàng</SideLink><SideLink to="/account" active={!isOrders}>Thông tin</SideLink></nav>
        {isOrders ? <Orders /> : <div className="flex min-w-0 flex-col gap-7"><Contact profile={profile} /><Addresses profile={profile.data} /><Button variant="outline" className={cn(quietButton, 'mt-2 h-10 self-start px-4')} onClick={handleSignOut}>Đăng xuất</Button></div>}
      </div>
    </main>
  );
}
