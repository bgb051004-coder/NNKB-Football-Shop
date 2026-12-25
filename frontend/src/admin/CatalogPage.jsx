import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { TabBar } from '@/components/ui/tab-bar';
import { Textarea } from '@/components/ui/textarea';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { createAdminCatalogEntry, listAdminCatalog, updateAdminCatalogEntry, updateAdminCatalogStatus } from '../services/api';
import { RECORD_STATUS } from '../utils/labels';
import AdminPage from './components/AdminPage';
import { DateCell, StatusBadge } from './components/Cells';
import ListTable from './components/ListTable';
import { FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const ENTITIES = [
  { value: 'categories', label: 'Danh mục', unit: 'danh mục' },
  { value: 'teams', label: 'Đội bóng', unit: 'đội bóng' },
  { value: 'seasons', label: 'Mùa giải', unit: 'mùa giải' },
];
const NO_FILTERS = { keyword: '', status: '' };

function EntryDialog({ entity, entry, onClose, onSaved }) {
  const isSeason = entity.value === 'seasons';
  const [draft, setDraft] = useState({ name: entry?.name || '', description: entry?.description || '', startYear: String(entry?.startYear ?? ''), endYear: String(entry?.endYear ?? '') });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const bind = (name) => ({ name, value: draft[name], onChange: (event) => { setDraft((current) => ({ ...current, [name]: event.target.value })); setErrors((current) => ({ ...current, [name]: '' })); } });

  function validate() {
    const next = {};
    if (!draft.name.trim()) next.name = 'Hãy nhập tên.';
    if (isSeason) {
      const start = Number(draft.startYear);
      const end = Number(draft.endYear);
      if (!draft.startYear.trim() || !Number.isInteger(start)) next.startYear = 'Hãy nhập năm bắt đầu.';
      if (!draft.endYear.trim() || !Number.isInteger(end)) next.endYear = 'Hãy nhập năm kết thúc.';
      else if (!next.startYear && start > end) next.endYear = 'Năm kết thúc không được trước năm bắt đầu.';
    }
    return next;
  }
  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) { event.currentTarget.elements[firstInvalid].focus(); return; }
    const body = { name: draft.name.trim(), description: draft.description.trim() || null, ...(isSeason ? { startYear: Number(draft.startYear), endYear: Number(draft.endYear) } : {}) };
    setSaving(true);
    setFormError('');
    try {
      if (entry) await updateAdminCatalogEntry(entity.value, entry.id, body);
      else await createAdminCatalogEntry(entity.value, body);
      onSaved(entry ? `Đã lưu ${body.name}.` : `Đã thêm ${body.name}.`);
    } catch (error) {
      setFormError(error.message);
      setSaving(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent locked={saving} title={(entry ? 'Sửa ' : 'Thêm ') + entity.unit} footer={<><Button variant="outline" disabled={saving} onClick={onClose}>Đóng</Button><Button type="submit" form="catalog-form" disabled={saving}>{saving ? 'Đang lưu…' : entry ? 'Lưu ' + entity.unit : 'Thêm ' + entity.unit}</Button></>}>
        <form id="catalog-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Field label="Tên" error={errors.name}><Input {...bind('name')} maxLength={100} required /></Field>
          {isSeason && <div className="grid grid-cols-2 gap-4"><Field label="Năm bắt đầu" error={errors.startYear}><Input {...bind('startYear')} type="number" inputMode="numeric" step="1" required /></Field><Field label="Năm kết thúc" error={errors.endYear}><Input {...bind('endYear')} type="number" inputMode="numeric" step="1" required /></Field></div>}
          <Field label="Mô tả" optional><Textarea {...bind('description')} maxLength={2000} /></Field>
          {formError && <Alert>{formError}</Alert>}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CatalogList({ entity, onEdit, onAdd, query, list }) {
  const [busyId, setBusyId] = useState('');
  async function toggleStatus(item) {
    const next = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setBusyId(item.id);
    try {
      await updateAdminCatalogStatus(entity.value, item.id, next);
      list.reload();
      toast.success(next === 'ACTIVE' ? `Đã bật ${item.name}.` : `Đã tắt ${item.name}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }
  const columns = [
    { label: 'Tên', cell: (item) => <span className="font-semibold whitespace-nowrap">{item.name}</span> },
    ...(entity.value === 'seasons' ? [{ label: 'Giai đoạn', cell: (item) => <span className="whitespace-nowrap">{item.startYear} đến {item.endYear}</span> }] : []),
    { label: 'Mô tả', cell: (item) => <span className="line-clamp-2 min-w-40">{item.description || '—'}</span> },
    { label: 'Trạng thái', cell: (item) => <StatusBadge map={RECORD_STATUS} value={item.status} /> },
    { label: 'Cập nhật', cell: (item) => <DateCell value={item.updatedAt} /> },
    { label: 'Thao tác', pin: true, cell: (item) => <div className="flex justify-end gap-2"><Button variant="outline" size="sm" aria-label={'Sửa ' + item.name} onClick={() => onEdit(item)}>Sửa</Button><Button variant="outline" size="sm" className="min-w-14" disabled={busyId === item.id} aria-label={(item.status === 'ACTIVE' ? 'Tắt ' : 'Bật ') + item.name} onClick={() => toggleStatus(item)}>{item.status === 'ACTIVE' ? 'Tắt' : 'Bật'}</Button></div> },
  ];
  return <ListTable label={'Danh sách ' + entity.unit} list={list} query={query} columns={columns} unit={entity.unit} emptyTitle={`Chưa có ${entity.unit} nào`} emptyDescription="Cần có dữ liệu này trước khi thêm sản phẩm." emptyAction={<Button onClick={onAdd}>Thêm {entity.unit}</Button>} />;
}

export default function CatalogPage() {
  const [entityValue, setEntityValue] = useState(ENTITIES[0].value);
  const [editing, setEditing] = useState(null);
  const query = useListQuery(NO_FILTERS);
  const entity = ENTITIES.find((item) => item.value === entityValue);
  const params = { page: query.page, limit: query.limit, ...query.filters };
  const loaded = useLoad(JSON.stringify([entityValue, params]), async (signal) => ({ entity: entityValue, ...(await listAdminCatalog(entityValue, params, { signal })) }), { delay: 220 });
  // Vừa đổi mục thì không hiện dữ liệu của mục trước.
  const list = { ...loaded, data: loaded.data?.entity === entityValue ? loaded.data : null };

  return (
    <AdminPage title="Danh mục và đội" actions={<><RefreshButton loading={list.loading} onClick={list.reload} /><Button onClick={() => setEditing({ entry: null })}><PlusIcon aria-hidden="true" />Thêm {entity.unit}</Button></>}>
      <TabBar label="Loại dữ liệu" value={entityValue} onChange={(value) => { setEntityValue(value); query.resetFilters(); }} items={ENTITIES} />
      <Toolbar>
        <SearchBox aria-label={'Tìm ' + entity.unit} placeholder={'Tìm tên ' + entity.unit} value={query.filters.keyword} onChange={(event) => query.setFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc trạng thái" all="Mọi trạng thái" options={Object.entries(RECORD_STATUS).map(([value, status]) => [value, status.label])} value={query.filters.status} onChange={(value) => query.setFilter('status', value)} />
      </Toolbar>
      <CatalogList entity={entity} query={query} list={list} onAdd={() => setEditing({ entry: null })} onEdit={(entry) => setEditing({ entry })} />
      {editing && <EntryDialog entity={entity} entry={editing.entry} onClose={() => setEditing(null)} onSaved={(message) => { setEditing(null); list.reload(); toast.success(message); }} />}
    </AdminPage>
  );
}
