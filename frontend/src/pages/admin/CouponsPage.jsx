import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import {
  createAdminCoupon,
  getAdminCoupon,
  listAdminCoupons,
  updateAdminCoupon,
  updateAdminCouponStatus,
} from '../../services/api';
import { VND_INPUT_STEP, formatDate, formatPrice, isValidVndAmount } from '../../utils/format';

const COUPON_STATUS_LABELS = { ACTIVE: 'Đang hoạt động', INACTIVE: 'Đã tắt' };

const COUPON_TYPE_LABELS = { PERCENTAGE: 'Phần trăm', FIXED_AMOUNT: 'Số tiền cố định' };

function couponDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

function newCouponDraft() {
  const start = new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    code: '', description: '', discountType: 'PERCENTAGE', discountValue: '10',
    minOrderAmount: '0', maxDiscountAmount: '', startAt: couponDateInput(start),
    endAt: couponDateInput(end), usageLimit: ''
  };
}

function AdminCouponsWorkspace({ account, onLogout }) {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [discountType, setDiscountType] = useState('');
  const [sort, setSort] = useState('endingSoon');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [result, setResult] = useState({ items: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(newCouponDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState(null);

  const loadCoupons = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminCoupons({ page, limit: 10, keyword: keyword.trim(), status, discountType, sort }, { signal });
      setResult(data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, [page, keyword, status, discountType, sort]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadCoupons(controller.signal), 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadCoupons, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading) return;
    refreshLockRef.current = true;
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }
  function openCreate() {
    setEditingId(null);
    setDraft(newCouponDraft());
    setFormError('');
    setDialogOpen(true);
  }
  async function openEdit(id) {
    setEditLoading(true);
    setFormError('');
    try {
      const data = await getAdminCoupon(id);
      const coupon = data.coupon;
      setEditingId(id);
      setDraft({
        code: coupon.code,
        description: coupon.description || '',
        discountType: coupon.discountType,
        discountValue: String(coupon.discountValue),
        minOrderAmount: String(coupon.minOrderAmount),
        maxDiscountAmount: coupon.maxDiscountAmount == null ? '' : String(coupon.maxDiscountAmount),
        startAt: couponDateInput(coupon.startAt),
        endAt: couponDateInput(coupon.endAt),
        usageLimit: coupon.usageLimit == null ? '' : String(coupon.usageLimit)
      });
      setDialogOpen(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setEditLoading(false);
    }
  }
  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value, ...(field === 'discountType' && value === 'FIXED_AMOUNT' ? { maxDiscountAmount: '' } : {}) }));
  }
  async function submitCoupon(event) {
    event.preventDefault();
    setFormError('');
    const discountValue = Number(draft.discountValue);
    const minOrderAmount = Number(draft.minOrderAmount);
    const maxDiscountAmount = draft.maxDiscountAmount === '' ? null : Number(draft.maxDiscountAmount);
    const usageLimit = draft.usageLimit === '' ? null : Number(draft.usageLimit);
    if (!editingId && !/^[A-Za-z0-9_-]{1,50}$/.test(draft.code.trim())) {
      setFormError('Mã chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới (tối đa 50 ký tự).');
      return;
    }
    if (!Number.isSafeInteger(discountValue) || discountValue <= 0 ||
        (draft.discountType === 'PERCENTAGE' && discountValue > 100) ||
        (draft.discountType === 'FIXED_AMOUNT' && discountValue % VND_INPUT_STEP !== 0)) {
      setFormError('Giá trị giảm không hợp lệ. Phần trăm từ 1 đến 100; số tiền phải là bội số của 1.000 VND.');
      return;
    }
    if (!isValidVndAmount(minOrderAmount) ||
        (maxDiscountAmount !== null && !isValidVndAmount(maxDiscountAmount)) ||
        (usageLimit !== null && (!Number.isSafeInteger(usageLimit) || usageLimit < 1))) {
      setFormError('Vui lòng kiểm tra giá trị đơn tối thiểu, giảm tối đa và giới hạn lượt dùng.');
      return;
    }
    if (maxDiscountAmount !== null && draft.discountType !== 'PERCENTAGE') {
      setFormError('Chỉ áp dụng mức giảm tối đa cho mã giảm theo phần trăm.');
      return;
    }
    const startAt = new Date(draft.startAt);
    const endAt = new Date(draft.endAt);
    if (!draft.startAt || !draft.endAt || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || startAt >= endAt) {
      setFormError('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }
    const body = {
      description: draft.description.trim() || null,
      discountType: draft.discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      usageLimit
    };
    if (!editingId) body.code = draft.code.trim().toUpperCase();
    setSaving(true);
    try {
      if (editingId) await updateAdminCoupon(editingId, body);
      else await createAdminCoupon(body);
      setDialogOpen(false);
      setRefreshKey((value) => value + 1);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function toggleStatus(coupon) {
    const nextStatus = coupon.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusBusyId(coupon.id);
    setError('');
    try {
      await updateAdminCouponStatus(coupon.id, nextStatus);
      setRefreshKey((value) => value + 1);
      if (detail?.id === coupon.id) setDetail({ ...detail, status: nextStatus });
    } catch (e) {
      setError(e.message);
    } finally {
      setStatusBusyId(null);
    }
  }
  async function showDetail(id) {
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await getAdminCoupon(id);
      setDetail(data.coupon);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  }
  const pagination = result.pagination;
  const activeCount = result.items.filter((coupon) => coupon.status === 'ACTIVE').length;
  const formatDiscount = (coupon) => coupon.discountType === 'PERCENTAGE'
    ? (coupon.discountValue + '%')
    : formatPrice(coupon.discountValue);
  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Mã giảm giá</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">PROMOTION / COUPONS</p><h1>Quản lý mã giảm giá</h1><p className="muted">Tạo ưu đãi, theo dõi lượt sử dụng và kiểm soát thời gian hiệu lực.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /><button className="btn btn-primary catalog-create" type="button" onClick={openCreate}>＋ Tạo mã giảm giá</button></div></div>
          <div className="summary-strip coupon-summary">
            <div><span>TỔNG MÃ THEO BỘ LỌC</span><strong>{pagination.totalItems.toLocaleString('vi-VN')}</strong><small>Trang hiện tại có {result.items.length} mã</small></div>
            <div><span>ĐANG HOẠT ĐỘNG</span><strong>{activeCount}</strong><small>Trong danh sách đang hiển thị</small></div>
            <div><span>TRANG HIỆN TẠI</span><strong>{page} <i>/ {Math.max(pagination.totalPages, 1)}</i></strong><small>10 mã mỗi trang</small></div>
          </div>
          <section className="table-panel">
            <div className="toolbar coupon-toolbar">
              <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1); }} placeholder="Tìm theo mã giảm giá…" aria-label="Tìm mã giảm giá" /></div>
              <select className="form-select filter-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Đã tắt</option></select>
              <select className="form-select filter-select" value={discountType} onChange={(e) => { setDiscountType(e.target.value); setPage(1); }} aria-label="Lọc loại giảm"><option value="">Mọi loại giảm</option><option value="PERCENTAGE">Phần trăm</option><option value="FIXED_AMOUNT">Số tiền cố định</option></select>
              <select className="form-select filter-select" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sắp xếp"><option value="endingSoon">Sắp hết hạn</option><option value="newest">Mới tạo</option><option value="oldest">Cũ nhất</option></select>
            </div>
            {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
            <div className="table-responsive"><table className="table product-table align-middle mb-0"><thead><tr><th>Mã / Mô tả</th><th>Mức giảm</th><th>Đơn tối thiểu</th><th>Lượt dùng</th><th>Hiệu lực</th><th>Trạng thái</th><th className="text-end">Thao tác</th></tr></thead><tbody>
              {loading && !result.items.length && <tr><td colSpan="7" className="empty-state">Đang tải mã giảm giá…</td></tr>}
              {!loading && !result.items.length && <tr><td colSpan="7" className="empty-state">Chưa có mã giảm giá phù hợp.</td></tr>}
              {result.items.map((coupon) => <tr key={coupon.id}>
                <td><strong className="code-text">{coupon.code}</strong><small className="coupon-subline">{coupon.description || 'Không có mô tả'}</small></td>
                <td><strong className="coupon-discount">{formatDiscount(coupon)}</strong><small className="coupon-subline">{COUPON_TYPE_LABELS[coupon.discountType]}</small></td>
                <td>{formatPrice(coupon.minOrderAmount)}</td>
                <td><strong>{coupon.usedCount}</strong><small className="coupon-subline">{coupon.usageLimit == null ? 'Không giới hạn' : 'Tối đa ' + coupon.usageLimit}</small></td>
                <td><span>{formatDate(coupon.startAt)}</span><small className="coupon-subline">Đến {formatDate(coupon.endAt)}</small></td>
                <td><span className={'status-pill ' + (coupon.status === 'ACTIVE' ? 'is-active' : 'is-inactive')}>{COUPON_STATUS_LABELS[coupon.status]}</span></td>
                <td><div className="coupon-row-actions"><button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => showDetail(coupon.id)}>Chi tiết</button><button className="btn btn-sm btn-outline-secondary" type="button" disabled={editLoading} onClick={() => openEdit(coupon.id)}>Sửa</button><button className={'btn btn-sm ' + (coupon.status === 'ACTIVE' ? 'btn-outline-danger' : 'btn-outline-success')} type="button" disabled={statusBusyId === coupon.id} onClick={() => toggleStatus(coupon)}>{statusBusyId === coupon.id ? 'Đang lưu…' : coupon.status === 'ACTIVE' ? 'Tắt' : 'Bật'}</button></div></td>
              </tr>)}
            </tbody></table></div>
            <footer className="table-footer"><span>Hiển thị {result.items.length} / {pagination.totalItems} mã giảm giá</span><div className="pagination-controls"><button className="btn btn-sm btn-outline-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Trước</button><span className="page-number">{page}</span><button className="btn btn-sm btn-outline-secondary" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Sau</button></div></footer>
          </section>
        </section>
      </main>
      {dialogOpen && <div className="modal-backdrop-custom" role="presentation" onClick={() => !saving && setDialogOpen(false)}><section className="catalog-dialog coupon-dialog" role="dialog" aria-modal="true" aria-labelledby="coupon-dialog-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">PROMOTION MANAGEMENT</span><h2 id="coupon-dialog-title">{editingId ? 'Chỉnh sửa mã giảm giá' : 'Tạo mã giảm giá mới'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" disabled={saving} onClick={() => setDialogOpen(false)} /></div>
        <form onSubmit={submitCoupon}>
          {!editingId && <><label htmlFor="coupon-code">Mã giảm giá</label><input id="coupon-code" className="form-control" required maxLength="50" value={draft.code} onChange={(e) => updateDraft('code', e.target.value.toUpperCase())} placeholder="VD: 12SPORT10" /></>}
          <label htmlFor="coupon-description">Mô tả</label><textarea id="coupon-description" className="form-control" rows="2" maxLength="2000" value={draft.description} onChange={(e) => updateDraft('description', e.target.value)} placeholder="Điều kiện hoặc nội dung ưu đãi…" />
          <div className="coupon-form-grid">
            <div><label htmlFor="coupon-type">Loại giảm</label><select id="coupon-type" className="form-select" value={draft.discountType} onChange={(e) => updateDraft('discountType', e.target.value)}><option value="PERCENTAGE">Phần trăm (%)</option><option value="FIXED_AMOUNT">Số tiền (VND)</option></select></div>
            <div><label htmlFor="coupon-value">Giá trị giảm</label><input id="coupon-value" className="form-control" type="number" min={draft.discountType === 'PERCENTAGE' ? '1' : String(VND_INPUT_STEP)} max={draft.discountType === 'PERCENTAGE' ? '100' : undefined} step={draft.discountType === 'PERCENTAGE' ? '1' : VND_INPUT_STEP} required value={draft.discountValue} onChange={(e) => updateDraft('discountValue', e.target.value)} /></div>
            <div><label htmlFor="coupon-min">Đơn tối thiểu (VND)</label><input id="coupon-min" className="form-control" type="number" min="0" step={VND_INPUT_STEP} required value={draft.minOrderAmount} onChange={(e) => updateDraft('minOrderAmount', e.target.value)} /></div>
            <div><label htmlFor="coupon-max">Giảm tối đa (VND)</label><input id="coupon-max" className="form-control" type="number" min="0" step={VND_INPUT_STEP} disabled={draft.discountType !== 'PERCENTAGE'} value={draft.discountType === 'PERCENTAGE' ? draft.maxDiscountAmount : ''} onChange={(e) => updateDraft('maxDiscountAmount', e.target.value)} placeholder="Không giới hạn" /></div>
            <div><label htmlFor="coupon-start">Bắt đầu</label><input id="coupon-start" className="form-control" type="datetime-local" required value={draft.startAt} onChange={(e) => updateDraft('startAt', e.target.value)} /></div>
            <div><label htmlFor="coupon-end">Kết thúc</label><input id="coupon-end" className="form-control" type="datetime-local" required value={draft.endAt} onChange={(e) => updateDraft('endAt', e.target.value)} /></div>
            <div><label htmlFor="coupon-limit">Giới hạn lượt dùng</label><input id="coupon-limit" className="form-control" type="number" min="1" step="1" value={draft.usageLimit} onChange={(e) => updateDraft('usageLimit', e.target.value)} placeholder="Để trống = không giới hạn" /></div>
          </div>
          <small className="product-editor-note">Các trường số tiền nhập theo bội số 1.000 VND; mức giảm phần trăm nhập số nguyên.</small>
           {editingId && <p className="coupon-edit-note">Không thể đổi mã giảm giá sau khi tạo. Trạng thái được quản lý riêng tại danh sách.</p>}
          {formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}
          <div className="catalog-dialog-actions"><button className="btn btn-outline-secondary" type="button" disabled={saving} onClick={() => setDialogOpen(false)}>Hủy</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Tạo mã'}</button></div>
        </form>
      </section></div>}
      {(detailLoading || detail) && <div className="modal-backdrop-custom" role="presentation" onClick={() => !detailLoading && setDetail(null)}><section className="catalog-dialog coupon-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="coupon-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-heading"><div><span className="dashboard-overline">COUPON DETAILS</span><h2 id="coupon-detail-title">{detail?.code || 'Đang tải…'}</h2></div><button type="button" className="btn-close" aria-label="Đóng" onClick={() => setDetail(null)} /></div>
        {detailLoading && <div className="dashboard-loading">Đang tải chi tiết mã giảm giá…</div>}
        {detail && <div className="coupon-detail-grid"><section><span>TRẠNG THÁI</span><strong>{COUPON_STATUS_LABELS[detail.status]}</strong></section><section><span>LOẠI / GIÁ TRỊ</span><strong>{formatDiscount(detail)}</strong></section><section><span>ĐÃ SỬ DỤNG</span><strong>{detail.usedCount} / {detail.usageLimit == null ? '∞' : detail.usageLimit}</strong></section><section><span>ĐƠN TỐI THIỂU</span><strong>{formatPrice(detail.minOrderAmount)}</strong></section><section><span>GIẢM TỐI ĐA</span><strong>{detail.maxDiscountAmount == null ? 'Không giới hạn' : formatPrice(detail.maxDiscountAmount)}</strong></section><section><span>THỜI GIAN</span><strong>{formatDate(detail.startAt)} – {formatDate(detail.endAt)}</strong></section><section className="coupon-detail-description"><span>MÔ TẢ</span><strong>{detail.description || 'Không có mô tả'}</strong></section></div>}
      </section></div>}
    </div>
  );
}

export default function CouponsPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminCouponsWorkspace account={account} onLogout={handleLogout} />; }
