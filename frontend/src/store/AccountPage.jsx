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
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Pager } from '@/components/ui/pager';
import { Price } from '@/components/ui/price';
import { ListSkeleton } from '@/components/ui/skeleton';
import { TabBar } from '@/components/ui/tab-bar';
import { TextLink } from '@/components/ui/text-link';
import { useAuth } from '../context/auth-context';
import { useLoad } from '../hooks/use-load';
import { deleteCustomerAddress, getCustomerProfile, listCustomerAddresses, listCustomerOrders, updateCustomerProfile } from '../services/api';
import { formatDate } from '../utils/format';
import { ORDER_STATUS } from '../utils/labels';
import { nameError, phoneError } from '../utils/validation';
import AddressForm from './components/AddressForm';
import OrderDetailSheet from './components/OrderDetailSheet';

const TABS = [{ value: 'profile', label: 'Thông tin' }, { value: 'addresses', label: 'Địa chỉ' }, { value: 'orders', label: 'Đơn hàng' }];
const MAX_ADDRESSES = 5;

function ProfileForm({ profile, onSaved }) {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = { fullName: nameError(fullName), phone: phoneError(phone) };
    setErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.phone) return;
    setSaving(true);
    setFormError('');
    try {
      const result = await updateCustomerProfile({ fullName: fullName.trim(), phone: phone.trim() || null });
      onSaved(result.customer);
      toast.success('Đã lưu thông tin.');
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-md flex-col gap-6">
      {formError && <Alert>{formError}</Alert>}
      <Field label="Họ và tên" error={errors.fullName}><Input controlSize="lg" value={fullName} maxLength={100} autoComplete="name" onChange={(event) => { setFullName(event.target.value); setErrors((current) => ({ ...current, fullName: '' })); }} /></Field>
      <Field label="Số điện thoại" optional error={errors.phone}><Input controlSize="lg" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setErrors((current) => ({ ...current, phone: '' })); }} /></Field>
      <Field label="Email" hint="Email dùng để đăng nhập nên không đổi được."><Input controlSize="lg" value={profile.email} disabled /></Field>
      <Button type="submit" size="lg" className="self-start" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thông tin'}</Button>
    </form>
  );
}

function Profile({ profile: { data, error, reload, setData } }) {
  if (error) return <ErrorState title="Không tải được thông tin" message={error} onRetry={reload} />;
  return data ? <ProfileForm profile={data} onSaved={setData} /> : <ListSkeleton label="Đang tải thông tin…" />;
}

function Addresses({ profile }) {
  const { data, error, reload } = useLoad('addresses', async (signal) => (await listCustomerAddresses({ signal })).addresses || []);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  if (error) return <ErrorState title="Không tải được địa chỉ" message={error} onRetry={reload} />;
  if (!data) return <ListSkeleton label="Đang tải địa chỉ…" />;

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
  const form = editing && <AddressForm key={editing.id || 'new'} address={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); toast.success('Đã lưu địa chỉ.'); }} />;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {actionError && <Alert>{actionError}</Alert>}
      {!data.length && !editing && <EmptyState icon={MapPinIcon} title="Bạn chưa lưu địa chỉ nào" description="Lưu sẵn địa chỉ để đặt hàng nhanh hơn."><Button size="lg" onClick={startAdding}>Thêm địa chỉ</Button></EmptyState>}
      {data.length > 0 && (
        <ul className="border-t">{data.map((address) => <li key={address.id} className="border-b py-5">{editing?.id === address.id ? form : <div className="flex flex-wrap justify-between gap-x-6 gap-y-3"><div className="flex min-w-0 flex-col gap-1"><p className="font-semibold">{address.recipientName}, {address.recipientPhone}</p><p className="text-muted-foreground">{address.detailAddress}, {address.ward}, {address.province}</p>{address.isDefault && <p className="text-sm">Địa chỉ mặc định</p>}</div><div className="flex gap-5"><TextLink disabled={busy} onClick={() => setEditing(address)}>Sửa</TextLink><TextLink disabled={busy} onClick={() => removeAddress(address)}>Xóa</TextLink></div></div>}</li>)}</ul>
      )}
      {editing && !editing.id && form}
      {data.length > 0 && !editing && (data.length < MAX_ADDRESSES ? <Button variant="outline" size="lg" className="self-start" onClick={startAdding}>Thêm địa chỉ</Button> : <p className="text-muted-foreground">Bạn đã lưu đủ {MAX_ADDRESSES} địa chỉ. Xóa bớt một địa chỉ để thêm mới.</p>)}
      {confirmDialog}
    </div>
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
    <div className="flex flex-col gap-6">
      <NativeSelect controlSize="lg" wrapperClassName="sm:w-64" aria-label="Lọc theo trạng thái" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">Mọi trạng thái</option>{Object.entries(ORDER_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}</NativeSelect>
      {error ? <ErrorState title="Không tải được đơn hàng" message={error} onRetry={reload} />
        : !data ? <ListSkeleton label="Đang tải đơn hàng…" />
          : !orders.length ? <EmptyState icon={PackageIcon} title={status ? 'Không có đơn nào ở trạng thái này' : 'Bạn chưa có đơn hàng nào'} description={status ? undefined : 'Đơn hàng sẽ hiện ở đây sau khi bạn đặt.'}>{!status && <Button asChild size="lg"><Link to="/shop">Xem tất cả áo</Link></Button>}</EmptyState>
            : (
              <ul className="border-t" aria-busy={loading}>{orders.map((order) => (
                <li key={order.id} className="border-b">
                  <button type="button" onClick={() => setSelected(order)} className="group grid w-full grid-cols-2 items-center gap-x-6 gap-y-2 py-5 text-left md:grid-cols-[1fr_1fr_auto_6rem]">
                    <span className="flex flex-col"><span className="font-semibold">{order.orderCode}</span><span className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</span></span>
                    <Badge tone={ORDER_STATUS[order.status]?.tone} className="max-md:justify-self-end">{ORDER_STATUS[order.status]?.label || order.status}</Badge>
                    <span className="flex flex-col md:items-end"><Price value={order.totalAmount} className="font-semibold" /><span className="text-sm text-muted-foreground">{order.itemCount} mẫu áo</span></span>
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

export default function AccountPage() {
  const { account, signOut } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const profile = useLoad('profile', async (signal) => (await getCustomerProfile({ signal })).customer);
  const tab = TABS.some((item) => item.value === params.get('tab')) ? params.get('tab') : 'profile';

  async function handleSignOut() {
    try {
      await signOut();
      navigate('/home', { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <main className="store-container pt-10 lg:pt-16">
      <title>Tài khoản | 12SPORT</title>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div className="flex min-w-0 flex-col gap-2"><h1 className="text-3xl wrap-anywhere lg:text-4xl">{profile.data?.fullName || account?.fullName || 'Tài khoản'}</h1><p className="text-muted-foreground">{account?.email}</p></div><TextLink onClick={handleSignOut}>Đăng xuất</TextLink></div>
      <TabBar label="Mục trong tài khoản" items={TABS} value={tab} onChange={(value) => setParams(value === 'profile' ? {} : { tab: value })} className="mb-8" />
      {tab === 'profile' ? <Profile profile={profile} /> : tab === 'addresses' ? <Addresses profile={profile.data} /> : <Orders />}
    </main>
  );
}
