import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import { exportAdminAuditLogs, getAdminAuditLog, listAdminAuditLogs } from '../../services/api';
import { formatDate } from '../../utils/format';

const AUDIT_RESULT_LABELS = { SUCCESS: 'Thành công', FAILURE: 'Thất bại', DENIED: 'Bị từ chối' };

const AUDIT_ENTITY_LABELS = {
  PRODUCT: 'Sản phẩm', ORDER: 'Đơn hàng', ACCOUNT: 'Tài khoản', CUSTOMER: 'Khách hàng',
  INVENTORY: 'Kho hàng', COUPON: 'Mã giảm giá', CATEGORY: 'Danh mục', TEAM: 'Đội bóng',
  SEASON: 'Mùa giải', SYSTEM_CONFIGURATION: 'Cấu hình hệ thống', AUDIT_LOG: 'Nhật ký'
};

function auditActionLabel(action) {
  return String(action || '').replaceAll('_', ' ').toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function AdminAuditLogsWorkspace({ account, onLogout }) {
  const [filters, setFilters] = useState({ keyword: '', action: '', entityType: '', result: '', from: '', to: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [filterError, setFilterError] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [exportError, setExportError] = useState('');

  const loadLogs = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminAuditLogs({ ...appliedFilters, page, limit }, { signal });
      setResult(data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [appliedFilters, page, limit]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadLogs(controller.signal), 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadLogs, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }
  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }
  function applyFilters(event) {
    event.preventDefault();
    setFilterError('');
    if (Boolean(filters.from) !== Boolean(filters.to)) {
      setFilterError('Vui lòng chọn cả ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (filters.from && filters.from > filters.to) {
      setFilterError('Ngày bắt đầu không được sau ngày kết thúc.');
      return;
    }
    setPage(1);
    setAppliedFilters({
      keyword: filters.keyword.trim(),
      action: filters.action.trim(),
      entityType: filters.entityType,
      result: filters.result,
      from: filters.from,
      to: filters.to
    });
    setRefreshKey((value) => value + 1);
  }
  async function openDetail(id) {
    setSelected(null);
    setDetailLoading(true);
    try {
      const data = await getAdminAuditLog(id);
      setSelected(data.auditLog);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  }
  async function exportLogs() {
    setExporting(true);
    setExportError('');
    try {
      const file = await exportAdminAuditLogs(appliedFilters, exportFormat);
      const url = window.URL.createObjectURL(file.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setExportError(e.message);
    } finally {
      setExporting(false);
    }
  }
  const pagination = result.pagination;
  const successCount = result.items.filter((item) => item.result === 'SUCCESS').length;
  const failureCount = result.items.filter((item) => item.result !== 'SUCCESS').length;
  const jsonText = (value) => value == null ? 'Không có dữ liệu' : JSON.stringify(value, null, 2);
  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Nhật ký hoạt động</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">SECURITY / AUDIT TRAIL</p><h1>Nhật ký hoạt động</h1><p className="muted">Theo dõi thao tác quản trị, kết quả xử lý và dữ liệu thay đổi.</p></div><div className="heading-actions audit-heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><div className="audit-export-tools"><span className="audit-export-label">XUẤT DỮ LIỆU</span><select className="form-select audit-export-format" aria-label="Định dạng xuất nhật ký" value={exportFormat} onChange={(event) => setExportFormat(event.target.value)} disabled={exporting}><option value="xlsx">Excel (.xlsx)</option><option value="json">JSON (.json)</option><option value="xml">XML (.xml)</option></select><button className="btn btn-primary catalog-create audit-export-button" type="button" disabled={exporting} onClick={exportLogs}>{exporting ? 'Đang xuất…' : '↓ Xuất file'}</button></div></div></div>
          <div className="summary-strip audit-summary"><div><span>TỔNG BẢN GHI PHÙ HỢP</span><strong>{pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Theo bộ lọc đã áp dụng</small></div><div><span>THÀNH CÔNG TRÊN TRANG</span><strong>{successCount}</strong><small>Trong {result.items.length} bản ghi hiện tại</small></div><div><span>LỖI / TỪ CHỐI TRÊN TRANG</span><strong>{failureCount}</strong><small>Trong {result.items.length} bản ghi hiện tại</small></div></div>
          <section className="table-panel">
            <form className="toolbar audit-toolbar" onSubmit={applyFilters}>
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={filters.keyword} onChange={(e) => updateFilter('keyword', e.target.value)} placeholder="Tìm tên hoặc mã sản phẩm…" aria-label="Tìm nhật ký theo sản phẩm" /></div>
              <input className="form-control audit-action-filter" value={filters.action} onChange={(e) => updateFilter('action', e.target.value)} placeholder="Mã hành động chính xác" aria-label="Lọc theo mã hành động" />
              <select className="form-select filter-select" value={filters.entityType} onChange={(e) => updateFilter('entityType', e.target.value)} aria-label="Lọc loại đối tượng"><option value="">Mọi đối tượng</option>{Object.entries(AUDIT_ENTITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
              <select className="form-select filter-select" value={filters.result} onChange={(e) => updateFilter('result', e.target.value)} aria-label="Lọc kết quả"><option value="">Mọi kết quả</option><option value="SUCCESS">Thành công</option><option value="FAILURE">Thất bại</option><option value="DENIED">Bị từ chối</option></select>
              <label className="audit-date-filter">Từ <input className="form-control" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} /></label>
              <label className="audit-date-filter">Đến <input className="form-control" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} /></label>
              <button className="btn btn-primary audit-apply" type="submit">Áp dụng lọc</button>
              <button className="btn btn-outline-secondary audit-reset" type="button" onClick={() => { const empty = { keyword: '', action: '', entityType: '', result: '', from: '', to: '' }; setFilters(empty); setAppliedFilters({}); setFilterError(''); setPage(1); setRefreshKey((value) => value + 1); }}>Xóa lọc</button>
            </form>
            {filterError && <div className="alert alert-warning m-3" role="alert">{filterError}</div>}
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            {exportError && <div className="alert alert-danger m-3" role="alert">{exportError}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Kết quả</th><th className="text-end">Chi tiết</th></tr></thead><tbody>
              {loading && !result.items.length && <tr><td colSpan="6" className="empty-state">Đang tải nhật ký hoạt động…</td></tr>}
              {!loading && !result.items.length && <tr><td colSpan="6" className="empty-state">Không có bản ghi phù hợp.</td></tr>}
              {result.items.map((item) => <tr key={item.id}>
                <td><strong>{formatDate(item.createdAt)}</strong><small className="audit-subline">{item.id.slice(0, 8)}…</small></td>
                <td><strong className="product-name">{item.actorNameSnapshot || 'Hệ thống'}</strong><small className="audit-subline">{item.actorAccountId ? item.actorAccountId.slice(0, 8) + '…' : 'Không có tài khoản'}</small></td>
                <td><strong className="audit-action-name">{auditActionLabel(item.action)}</strong><small className="audit-subline">{item.action}</small></td>
                <td><strong>{AUDIT_ENTITY_LABELS[item.entityType] || item.entityType}</strong><small className="audit-subline">{item.entityLabelSnapshot || item.entityId || '—'}</small></td>
                <td><span className={'status-pill ' + (item.result === 'SUCCESS' ? 'is-active' : item.result === 'FAILURE' ? 'is-inactive' : 'is-warning')}>{AUDIT_RESULT_LABELS[item.result] || item.result}</span></td>
                <td className="text-end"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => openDetail(item.id)}>Xem</button></td>
              </tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {pagination.totalItems} bản ghi</span><div className="audit-pagination"><select className="form-select" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} aria-label="Số dòng mỗi trang"><option value={10}>10 / trang</option><option value={15}>15 / trang</option></select><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></div></footer>
          </section>
        </section>
      </main>
      {(detailLoading || selected) && <div className="modal-backdrop-custom" role="presentation" onClick={() => !detailLoading && setSelected(null)}><section className="catalog-dialog audit-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">AUDIT EVENT</span><h2 id="audit-detail-title">{selected ? auditActionLabel(selected.action) : 'Đang tải chi tiết…'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={detailLoading} onClick={() => setSelected(null)} /></div>
        {detailLoading && <div className="dashboard-loading">Đang tải nội dung bản ghi…</div>}
        {selected && <div className="audit-detail-content">
          <div className="audit-detail-meta"><section><span>NGƯỜI THỰC HIỆN</span><strong>{selected.actorNameSnapshot || 'Hệ thống'}</strong></section><section><span>THỜI GIAN</span><strong>{formatDate(selected.createdAt)}</strong></section><section><span>ĐỐI TƯỢNG</span><strong>{AUDIT_ENTITY_LABELS[selected.entityType] || selected.entityType} · {selected.entityLabelSnapshot || selected.entityId || '—'}</strong></section><section><span>KẾT QUẢ</span><strong>{AUDIT_RESULT_LABELS[selected.result] || selected.result}</strong></section></div>
          {selected.reason && <div className="audit-reason"><strong>LÝ DO / GHI CHÚ</strong><p>{selected.reason}</p></div>}
          <div className="audit-json-grid"><section><h3>DỮ LIỆU CŨ</h3><pre>{jsonText(selected.oldData)}</pre></section><section><h3>DỮ LIỆU MỚI</h3><pre>{jsonText(selected.newData)}</pre></section><section className="audit-json-meta"><h3>METADATA</h3><pre>{jsonText(selected.metadata)}</pre></section></div>
        </div>}
      </section></div>}
    </div>
  );
}

export default function AuditLogsPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminAuditLogsWorkspace account={account} onLogout={handleLogout} />; }
