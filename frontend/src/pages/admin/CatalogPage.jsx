import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import {
  createAdminCatalogEntry,
  listAdminCatalog,
  updateAdminCatalogEntry,
  updateAdminCatalogStatus,
} from '../../services/api';
import { formatDate } from '../../utils/format';

function AdminCatalogWorkspace({ account, onLogout }) {
  const [entity, setEntity] = useState('categories');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', startYear: '', endYear: '' });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      listAdminCatalog(entity, { page, limit: 10, keyword, status }, { signal: controller.signal })
        .then(setResult)
        .catch((loadError) => { if (loadError.name !== 'AbortError') setError(loadError.message); })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
            refreshLockRef.current = false;
          }
        });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [entity, page, keyword, status, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function openCreate() {
    setEditing({ id: null });
    setForm({ name: '', description: '', startYear: '', endYear: '' });
    setFormError('');
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description || '',
      startYear: item.startYear === undefined ? '' : String(item.startYear),
      endYear: item.endYear === undefined ? '' : String(item.endYear),
    });
    setFormError('');
  }

  async function saveEntry(event) {
    event.preventDefault();
    if (!form.name.trim()) { setFormError('Vui lòng nhập tên.'); return; }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
    };
    if (isSeason) {
      const startYear = Number(form.startYear);
      const endYear = Number(form.endYear);
      if (!form.startYear.trim() || !form.endYear.trim() || !Number.isInteger(startYear) || !Number.isInteger(endYear)) {
        setFormError('Vui lòng nhập năm bắt đầu và năm kết thúc hợp lệ.');
        return;
      }
      if (startYear > endYear) {
        setFormError('Năm kết thúc phải lớn hơn hoặc bằng năm bắt đầu.');
        return;
      }
      payload.startYear = startYear;
      payload.endYear = endYear;
    }

    setSaving(true);
    setFormError('');
    try {
      if (editing.id) await updateAdminCatalogEntry(entity, editing.id, payload);
      else await createAdminCatalogEntry(entity, payload);
      setEditing(null);
      setRefreshKey((value) => value + 1);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateAdminCatalogStatus(entity, item.id, nextStatus);
      setResult((current) => ({ ...current, items: current.items.map((entry) => entry.id === item.id ? { ...entry, status: nextStatus } : entry) }));
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  const isCategory = entity === 'categories';
  const isTeam = entity === 'teams';
  const isSeason = entity === 'seasons';
  const title = isCategory ? 'Danh mục áo' : isTeam ? 'Đội bóng' : 'Mùa giải';
  const columnCount = isSeason ? 6 : 5;

  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>{title}</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">CATALOG MANAGEMENT</p><h1>{title}</h1><p className="muted">Quản lý dữ liệu nền được sử dụng khi tạo và phân loại sản phẩm.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><button className="btn btn-primary catalog-create" type="button" onClick={openCreate}>＋ Thêm mới</button></div></div>
          <div className="catalog-tabs" role="tablist" aria-label="Loại dữ liệu">
            <button type="button" className={isCategory ? 'active' : ''} aria-selected={isCategory} role="tab" onClick={() => { setEntity('categories'); setPage(1); }}>Danh mục áo</button>
            <button type="button" className={isTeam ? 'active' : ''} aria-selected={isTeam} role="tab" onClick={() => { setEntity('teams'); setPage(1); }}>Đội bóng</button>
            <button type="button" className={isSeason ? 'active' : ''} aria-selected={isSeason} role="tab" onClick={() => { setEntity('seasons'); setPage(1); }}>Mùa giải</button>
          </div>
          <div className="summary-strip catalog-summary"><div><span>TỔNG BẢN GHI</span><strong>{result.pagination.totalItems.toLocaleString('vi-VN')}</strong><small>{title} theo điều kiện hiện tại</small></div><div><span>TRANG HIỆN TẠI</span><strong>{result.pagination.page} <i>/ {Math.max(result.pagination.totalPages, 1)}</i></strong><small>Phân trang dữ liệu</small></div><div><span>ĐANG HIỂN THỊ</span><strong>{result.items.length}</strong><small>Bản ghi trên trang này</small></div></div>
          <section className="table-panel">
            <div className="toolbar catalog-toolbar"><div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder={isCategory ? 'Tìm tên danh mục…' : isTeam ? 'Tìm tên đội bóng…' : 'Tìm tên mùa giải…'} aria-label="Tìm kiếm" /></div><select className="form-select filter-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select></div>
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Tên</th>{isSeason && <th>Giai đoạn</th>}<th>Mô tả</th><th>Trạng thái</th><th>Cập nhật</th><th className="text-end">Thao tác</th></tr></thead><tbody>
              {loading && result.items.length === 0 && <tr><td colSpan={columnCount} className="empty-state">Đang tải dữ liệu…</td></tr>}
              {!loading && result.items.length === 0 && <tr><td colSpan={columnCount} className="empty-state">Chưa có dữ liệu phù hợp.</td></tr>}
              {result.items.map((item) => <tr key={item.id}><td><span className="product-name">{item.name}</span></td>{isSeason && <td><span className="season-year-range">{item.startYear} — {item.endYear}</span></td>}<td className="catalog-description">{item.description || '—'}</td><td><span className={`status-pill ${item.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>{item.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}</span></td><td>{formatDate(item.updatedAt)}</td><td><div className="catalog-row-actions"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openEdit(item)}>Sửa</button><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => toggleStatus(item)}>{item.status === 'ACTIVE' ? 'Ngừng' : 'Kích hoạt'}</button></div></td></tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {result.pagination.totalItems} bản ghi</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" type="button" disabled={page >= result.pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
          </section>
        </section>
      </main>
      {editing && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setEditing(null)}><section className="catalog-dialog" role="dialog" aria-modal="true" aria-labelledby="catalog-dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><h2 id="catalog-dialog-title">{editing.id ? 'Chỉnh sửa' : 'Thêm'} {isCategory ? 'danh mục' : isTeam ? 'đội bóng' : 'mùa giải'}</h2><button type="button" className="btn-close" onClick={() => setEditing(null)} aria-label="Đóng" disabled={saving} /></div><form onSubmit={saveEntry}><label htmlFor="catalog-name">Tên</label><input id="catalog-name" className="form-control" maxLength="100" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} autoFocus required />
        {isSeason && <div className="season-year-fields"><div><label htmlFor="season-start-year">Năm bắt đầu</label><input id="season-start-year" className="form-control" type="number" step="1" value={form.startYear} onChange={(event) => setForm((current) => ({ ...current, startYear: event.target.value }))} required /></div><div><label htmlFor="season-end-year">Năm kết thúc</label><input id="season-end-year" className="form-control" type="number" step="1" value={form.endYear} onChange={(event) => setForm((current) => ({ ...current, endYear: event.target.value }))} required /></div></div>}
        <label htmlFor="catalog-description">Mô tả</label><textarea id="catalog-description" className="form-control" rows="4" maxLength="2000" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />{formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}<div className="catalog-dialog-actions"><button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)} disabled={saving}>Hủy</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button></div></form></section></div>}
    </div>
  );
}

export default function CatalogPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminCatalogWorkspace account={account} onLogout={handleLogout} />; }
