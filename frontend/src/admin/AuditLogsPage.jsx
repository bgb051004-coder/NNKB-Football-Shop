import { useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { ErrorState } from '@/components/ui/error-state';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { useListQuery } from '../hooks/use-list-query';
import { useLoad } from '../hooks/use-load';
import { exportAdminAuditLogs, getAdminAuditLog, listAdminAuditLogs } from '../services/api';
import { formatDate } from '../utils/format';
import { AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_RESULT } from '../utils/labels';
import { saveFile } from '../utils/save-file';
import AdminPage from './components/AdminPage';
import { DateCell, StatusBadge, TwoLines } from './components/Cells';
import ExportMenu from './components/ExportMenu';
import ListTable from './components/ListTable';
import { DateRange, FilterSelect, RefreshButton, SearchBox, Toolbar } from './components/Toolbar';

const NO_FILTERS = { keyword: '', action: '', entityType: '', result: '', from: '', to: '' };
const ACTION_OPTIONS = Object.entries(AUDIT_ACTIONS).sort((a, b) => a[1].localeCompare(b[1], 'vi'));

const actionLabel = (action) => AUDIT_ACTIONS[action] || action;
const entityLabel = (item) => `${AUDIT_ENTITIES[item.entityType] || item.entityType}${item.entityLabelSnapshot || item.entityId ? ': ' + (item.entityLabelSnapshot || item.entityId) : ''}`;

function JsonBlock({ title, value }) {
  if (value == null) return null;
  return <section className="min-w-0"><h3 className="mb-2 text-base">{title}</h3><pre tabIndex={0} className="max-h-80 overflow-auto border bg-muted p-3 font-mono text-xs">{JSON.stringify(value, null, 2)}</pre></section>;
}

function LogSheet({ summary, onClose }) {
  const { data, error, reload } = useLoad(summary.id, () => getAdminAuditLog(summary.id));
  const log = data?.auditLog;
  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent title={actionLabel(summary.action)} description={formatDate(summary.createdAt)}>
        {error ? <ErrorState title="Không tải được bản ghi" message={error} onRetry={reload} /> : !log ? <PanelSkeleton label="Đang tải bản ghi…" /> : (
          <div className="flex flex-col gap-6">
            <DefinitionList items={[
              ['Kết quả', <StatusBadge key="result" map={AUDIT_RESULT} value={log.result} />],
              ['Người làm', log.actorNameSnapshot || 'Hệ thống'],
              ['Đối tượng', entityLabel(log)],
              ['Mã hành động', log.action],
              ...(log.reason ? [['Lý do', log.reason]] : []),
            ]} />
            <JsonBlock title="Trước khi đổi" value={log.oldData} />
            <JsonBlock title="Sau khi đổi" value={log.newData} />
            <JsonBlock title="Thông tin thêm" value={log.metadata} />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default function AuditLogsPage() {
  const query = useListQuery(NO_FILTERS);
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const { filters, setFilter } = query;
  // Backend chỉ nhận khoảng thời gian khi có đủ hai đầu.
  const oneDateOnly = Boolean(filters.from) !== Boolean(filters.to);
  const params = { ...filters, keyword: filters.keyword.trim(), ...(oneDateOnly ? { from: '', to: '' } : {}) };
  const pageParams = { ...params, page: query.page, limit: query.limit };
  const list = useLoad(JSON.stringify(pageParams), (signal) => listAdminAuditLogs(pageParams, { signal }), { delay: 220 });

  async function exportLogs(format) {
    setExporting(true);
    setExportError('');
    try {
      const file = await exportAdminAuditLogs(params, format);
      saveFile(file.blob, file.filename);
      toast.success(`Đã xuất ${file.filename}.`);
    } catch (error) {
      setExportError(error.message);
    } finally {
      setExporting(false);
    }
  }
  const columns = [
    { label: 'Hành động', cell: (item) => <TwoLines main={actionLabel(item.action)} sub={entityLabel(item)} /> },
    { label: 'Thời gian', cell: (item) => <DateCell value={item.createdAt} /> },
    { label: 'Người làm', cell: (item) => <span className="whitespace-nowrap">{item.actorNameSnapshot || 'Hệ thống'}</span> },
    { label: 'Kết quả', cell: (item) => <StatusBadge map={AUDIT_RESULT} value={item.result} /> },
    { label: 'Thao tác', pin: true, cell: (item) => <Button variant="outline" size="sm" aria-label={`Xem ${actionLabel(item.action)}, ${formatDate(item.createdAt)}`} onClick={() => setSelected(item)}>Xem</Button> },
  ];
  return (
    <AdminPage title="Nhật ký" actions={<><RefreshButton loading={list.loading} onClick={list.reload} /><ExportMenu busy={exporting} onExport={exportLogs} /></>}>
      <Toolbar>
        <SearchBox aria-label="Tìm nhật ký theo sản phẩm" placeholder="Tìm tên hoặc mã sản phẩm" value={filters.keyword} onChange={(event) => setFilter('keyword', event.target.value)} />
        <FilterSelect label="Lọc hành động" all="Mọi hành động" options={ACTION_OPTIONS} value={filters.action} onChange={(value) => setFilter('action', value)} className="sm:w-56" />
        <FilterSelect label="Lọc đối tượng" all="Mọi đối tượng" options={Object.entries(AUDIT_ENTITIES)} value={filters.entityType} onChange={(value) => setFilter('entityType', value)} />
        <FilterSelect label="Lọc kết quả" all="Mọi kết quả" options={Object.entries(AUDIT_RESULT).map(([value, result]) => [value, result.label])} value={filters.result} onChange={(value) => setFilter('result', value)} />
        <DateRange from={filters.from} to={filters.to} onChange={setFilter} />
      </Toolbar>
      {oneDateOnly && <p role="status" className="text-muted-foreground">Chọn cả ngày bắt đầu và ngày kết thúc để lọc theo thời gian.</p>}
      {exportError && <Alert>{exportError}</Alert>}
      <ListTable label="Nhật ký hoạt động" list={list} query={query} columns={columns} unit="bản ghi" pageSizes={[10, 15]} emptyTitle="Chưa có hoạt động nào" emptyDescription="Thao tác của quản trị viên sẽ được ghi lại ở đây." />
      {selected && <LogSheet key={selected.id} summary={selected} onClose={() => setSelected(null)} />}
    </AdminPage>
  );
}
