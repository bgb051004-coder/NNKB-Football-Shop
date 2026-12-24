import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminRefreshButton from '../../components/admin/AdminRefreshButton';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useAuth } from '../../context/auth-context';
import { clearAdminShippingFee, getAdminSettings, updateAdminSettings } from '../../services/api';
import { VND_INPUT_STEP, formatPrice, isValidVndAmount } from '../../utils/format';

function AdminSettingsWorkspace({ account, onLogout }) {
  const [settings, setSettings] = useState({ shippingFee: null, lowStockThreshold: 5 });
  const [draft, setDraft] = useState({ shippingFee: '', lowStockThreshold: '5' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLockRef = useRef(false);
  const [clearingShipping, setClearingShipping] = useState(false);

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminSettings({ signal });
      if (signal?.aborted) return;
      setSettings(data.settings);
      setDraft({
        shippingFee: data.settings.shippingFee == null ? '' : String(data.settings.shippingFee),
        lowStockThreshold: String(data.settings.lowStockThreshold)
      });
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        refreshLockRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadSettings(controller.signal), 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadSettings, refreshKey]);

  function handleRefresh() {
    if (refreshLockRef.current || loading || saving) return;
    refreshLockRef.current = true;
    setLoading(true);
    setMessage('');
    setRefreshKey((value) => value + 1);
  }
  async function clearShippingFee() {
    if (settings.shippingFee == null || clearingShipping || saving || loading) return;
    if (!window.confirm('Xóa cấu hình phí vận chuyển mặc định? Đơn hàng đã tạo sẽ giữ nguyên phí vận chuyển snapshot.')) return;
    setClearingShipping(true); setError(''); setMessage('');
    try { const result = await clearAdminShippingFee(); setSettings(result.settings); setDraft((current) => ({ ...current, shippingFee: '' })); setMessage(result.changed ? 'Đã xóa cấu hình phí vận chuyển. Đơn hàng đã tạo không bị thay đổi.' : 'Phí vận chuyển hiện chưa được cấu hình.'); }
    catch (e) { setError(e.message); } finally { setClearingShipping(false); }
  }
  async function saveSettings(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    const body = {};
    if (draft.shippingFee !== '') {
      const shippingFee = Number(draft.shippingFee);
      if (!isValidVndAmount(shippingFee)) {
        setError('Phí vận chuyển phải là bội số của 1.000 VND.');
        return;
      }
      body.shippingFee = shippingFee;
    }
    const lowStockThreshold = Number(draft.lowStockThreshold);
    if (draft.lowStockThreshold === '' || !Number.isSafeInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 2147483647) {
      setError('Ngưỡng tồn kho phải là số nguyên từ 0 đến 2.147.483.647.');
      return;
    }
    body.lowStockThreshold = lowStockThreshold;
    setSaving(true);
    try {
      const result = await updateAdminSettings(body);
      setSettings(result.settings);
      setDraft({
        shippingFee: result.settings.shippingFee == null ? '' : String(result.settings.shippingFee),
        lowStockThreshold: String(result.settings.lowStockThreshold)
      });
      setMessage(result.changed ? 'Đã lưu cấu hình. Thay đổi đã được ghi vào nhật ký hoạt động.' : 'Cấu hình không thay đổi; hệ thống giữ nguyên giá trị hiện tại.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-shell theme-control">
      <AdminSidebar account={account} />
      <main className="workspace">
        <header className="topbar"><div className="admin-breadcrumb"><span className="breadcrumb-muted">12SPORT CONTROL</span><span className="breadcrumb-separator">/</span><strong>Cài đặt</strong></div><div className="topbar-actions"><span className="admin-tag">ADMIN</span><button className="btn btn-sm btn-outline-secondary" type="button" onClick={onLogout}>Đăng xuất</button></div></header>
        <section className="page-content">
          <div className="page-heading"><div><p className="eyebrow">SYSTEM / BUSINESS RULES</p><h1>Cài đặt hệ thống</h1><p className="muted">Điều chỉnh các thông số vận hành được áp dụng cho đơn hàng mới và cảnh báo kho.</p></div><div className="heading-actions"><AdminRefreshButton loading={loading} onRefresh={handleRefresh} /></div></div>
          <div className="summary-strip settings-summary">
            <div><span>PHÍ VẬN CHUYỂN HIỆN TẠI</span><strong>{settings.shippingFee == null ? 'Chưa cấu hình' : formatPrice(settings.shippingFee)}</strong><small>Áp dụng cho đơn hàng tạo mới</small></div>
            <div><span>NGƯỠNG CẢNH BÁO TỒN KHO</span><strong>{Number(settings.lowStockThreshold).toLocaleString('vi-VN')}</strong><small>Đơn vị: sản phẩm / biến thể</small></div>
            <div><span>TRẠNG THÁI</span><strong>{loading ? 'Đang tải…' : 'Đã đồng bộ'}</strong><small>Cấu hình lấy trực tiếp từ Backend</small></div>
          </div>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {message && <div className="alert alert-success settings-success" role="status">{message}</div>}
          <form className="settings-panel" onSubmit={saveSettings}>
            <div className="settings-panel-heading"><div><span className="dashboard-overline">CHECKOUT</span><h2>Vận chuyển</h2><p>Phí này được chụp vào đơn hàng tại thời điểm tạo đơn. Đơn hàng đã tồn tại không bị thay đổi.</p></div><span className="settings-index">01</span></div>
            <div className="settings-field">
              <label htmlFor="admin-shipping-fee">Phí vận chuyển mặc định (VND)</label>
              <div className="settings-input-wrap"><input id="admin-shipping-fee" className="form-control" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step={VND_INPUT_STEP} value={draft.shippingFee} onChange={(e) => setDraft((current) => ({ ...current, shippingFee: e.target.value }))} placeholder="Chưa cấu hình" disabled={loading || saving} /><span>VND</span></div>
              <small>Chỉ nhập bội số của 1.000 VND. Dùng thao tác bên dưới để xóa cấu hình phí đã lưu.</small><div className="mt-2"><button className="btn btn-sm btn-outline-danger" type="button" onClick={clearShippingFee} disabled={settings.shippingFee == null || loading || saving || clearingShipping}>{clearingShipping ? 'Đang xóa…' : 'Xóa cấu hình phí vận chuyển'}</button></div>
            </div>
            <div className="settings-divider" />
            <div className="settings-panel-heading"><div><span className="dashboard-overline">INVENTORY</span><h2>Cảnh báo tồn kho</h2><p>Ngưỡng dùng để xác định biến thể sắp hết hàng trong khu vực quản trị.</p></div><span className="settings-index">02</span></div>
            <div className="settings-field">
              <label htmlFor="admin-low-stock">Ngưỡng tồn kho thấp</label>
              <div className="settings-input-wrap"><input id="admin-low-stock" className="form-control" type="number" min="0" max="2147483647" step="1" required value={draft.lowStockThreshold} onChange={(e) => setDraft((current) => ({ ...current, lowStockThreshold: e.target.value }))} disabled={loading || saving} /><span>đơn vị</span></div>
              <small>Giá trị 0 tắt cảnh báo theo ngưỡng; giới hạn tối đa 2.147.483.647.</small>
            </div>
            <div className="settings-actions"><span>Thay đổi thành công sẽ được ghi vào Audit Log.</span><button className="btn btn-primary" type="submit" disabled={loading || saving || clearingShipping}>{saving ? 'Đang lưu…' : 'Lưu cấu hình'}</button></div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default function SettingsPage() { const { account, signOut } = useAuth(); const navigate = useNavigate(); async function handleLogout() { await signOut(); navigate('/admin/login', { replace: true }); } return <AdminSettingsWorkspace account={account} onLogout={handleLogout} />; }
