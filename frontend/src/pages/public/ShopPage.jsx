import { useEffect, useRef, useState } from 'react';
import { PackageSearchIcon } from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import ProductCard from '../../components/ProductCard';
import { PRODUCT_GRID_CLASS, ProductGridSkeleton } from '../../components/Skeletons';
import {
  listPublicCatalog,
  listPublicProducts,
  searchPublicProductsByImage,
} from '../../services/api';
import { SHIRT_TYPE_LABELS } from '../../utils/format';

const PRODUCT_PAGE_SIZE = 12;
const DEFAULT_FILTERS = { keyword: '', categoryId: '', teamId: '', seasonId: '', shirtType: '', sortBy: 'createdAt', sortOrder: 'desc' };

/** Ô tìm kiếm và menu danh mục trên header mở /shop?keyword=… hoặc ?categoryId=…; mỗi lần mở là một bộ lọc mới. */
export default function ShopPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const keyword = params.get('keyword') || '';
  const categoryId = params.get('categoryId') || '';
  return <ShopContent key={location.key} initialFilters={{ ...DEFAULT_FILTERS, keyword, categoryId }} resultsFirst={Boolean(keyword || categoryId)} />;
}

/** resultsFirst: khách vừa tìm hoặc chọn danh mục, nên đưa kết quả lên đầu trang thay vì banner. */
function ShopContent({ initialFilters, resultsFirst }) {
  const [catalog, setCatalog] = useState({ categories: [], teams: [], seasons: [] });
  const [filters, setFilters] = useState(initialFilters);
  const [appliedKeyword, setAppliedKeyword] = useState(initialFilters.keyword.trim());
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ totalItems: 0, totalPages: 0 });
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  // Kết quả gắn với đúng yêu cầu đã gửi: đổi bộ lọc là đang tải, thử lại là xóa lỗi cũ.
  const requestKey = JSON.stringify([page, appliedKeyword, filters.categoryId, filters.teamId, filters.seasonId, filters.shirtType, filters.sortBy, filters.sortOrder, refreshKey]);
  const [settled, setSettled] = useState({ key: '', error: '' });
  const loading = settled.key !== requestKey;
  const error = loading ? '' : settled.error;
  const visualInputRef = useRef(null);
  const [visualFile, setVisualFile] = useState(null);
  const [visualPreview, setVisualPreview] = useState('');
  const [visualResults, setVisualResults] = useState(null);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualError, setVisualError] = useState('');
  useEffect(() => () => {
    if (visualPreview) URL.revokeObjectURL(visualPreview);
  }, [visualPreview]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listPublicCatalog('categories', { signal: controller.signal }),
      listPublicCatalog('teams', { signal: controller.signal }),
      listPublicCatalog('seasons', { signal: controller.signal }),
    ]).then(([categories, teams, seasons]) => {
      setCatalog({ categories: categories.categories || [], teams: teams.teams || [], seasons: seasons.seasons || [] });
      setCatalogError('');
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setCatalogError(requestError.message);
    }).finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedKeyword(filters.keyword.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [filters.keyword]);
  useEffect(() => {
    const controller = new AbortController();
    listPublicProducts({
      page, limit: PRODUCT_PAGE_SIZE, keyword: appliedKeyword,
      categoryId: filters.categoryId, teamId: filters.teamId, seasonId: filters.seasonId,
      shirtType: filters.shirtType, sortBy: filters.sortBy, sortOrder: filters.sortOrder,
    }, { signal: controller.signal }).then((result) => {
      setProducts(result.items || []);
      setPagination(result.pagination || { totalItems: 0, totalPages: 0 });
      setSettled({ key: requestKey, error: '' });
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setSettled({ key: requestKey, error: requestError.message || 'Vui lòng thử lại.' });
    });
    return () => controller.abort();
  }, [page, appliedKeyword, filters.categoryId, filters.teamId, filters.seasonId, filters.shirtType, filters.sortBy, filters.sortOrder, requestKey]);
  function handleVisualFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setVisualError('Vui lòng chọn ảnh JPG, JPEG hoặc PNG.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setVisualError('Ảnh vượt quá dung lượng tối đa 10 MB.');
      return;
    }
    setVisualFile(file);
    setVisualPreview(URL.createObjectURL(file));
    setVisualError('');
  }
  async function handleVisualSearch(event) {
    event.preventDefault();
    if (!visualFile || visualLoading) return;
    setVisualLoading(true);
    setVisualError('');
    setVisualResults(null);
    try {
      const result = await searchPublicProductsByImage(visualFile);
      setVisualResults(Array.isArray(result.products) ? result.products : []);
    } catch (requestError) {
      setVisualError(requestError.message || 'Không thể tìm kiếm bằng hình ảnh. Vui lòng thử lại.');
    } finally {
      setVisualLoading(false);
    }
  }
  function clearVisualImage() {
    setVisualFile(null);
    setVisualPreview('');
    setVisualResults(null);
    setVisualError('');
    if (visualInputRef.current) visualInputRef.current.value = '';
  }
  function updateFilter(key, value) { setFilters((current) => ({ ...current, [key]: value })); setPage(1); }
  function resetFilters() { setFilters(DEFAULT_FILTERS); setPage(1); }
  const visualSearch = <section className="visual-search-wrap" aria-labelledby="visual-search-title">
      <div className="visual-search-panel">
        <div className="visual-search-copy"><span className="section-kicker">AI POWERED / CLIP VISUAL MATCH</span><h2 id="visual-search-title">TÌM ÁO BÓNG ĐÁ<br/><em>BẰNG HÌNH ẢNH.</em></h2><p>Tải lên ảnh chiếc áo bạn thích để tìm những sản phẩm có hình ảnh tương đồng trong bộ sưu tập 12SPORT.</p><small>JPG / PNG · TỐI ĐA 10 MB · KHÔNG CẦN ĐĂNG NHẬP</small></div>
        <form className="visual-search-form" onSubmit={handleVisualSearch}>
          <input ref={visualInputRef} className="visual-search-input" type="file" accept="image/jpeg,image/png" capture="environment" onChange={handleVisualFileChange} aria-label="Chọn ảnh để tìm kiếm" />
          {visualPreview ? <div className="visual-search-preview"><img src={visualPreview} alt="Ảnh xem trước để tìm kiếm" /><div><strong>{visualFile?.name}</strong><span>{(visualFile.size / (1024 * 1024)).toFixed(2)} MB</span><button type="button" onClick={clearVisualImage}>XÓA ẢNH</button></div></div> : <button className="visual-search-upload" type="button" onClick={() => visualInputRef.current?.click()}><span className="visual-search-upload-icon">＋</span><strong>CHỌN ẢNH / CHỤP ẢNH</strong><small>Nhấn để tải ảnh từ thiết bị hoặc mở camera trên thiết bị hỗ trợ.</small></button>}
          {visualError && <p className="visual-search-error" role="alert">{visualError}</p>}
          <button className="visual-search-submit" type="submit" disabled={!visualFile || visualLoading}>{visualLoading ? 'ĐANG PHÂN TÍCH HÌNH ẢNH…' : 'TÌM SẢN PHẨM TƯƠNG ĐỒNG ↗'}</button>
        </form>
      </div>
      {visualLoading && <div className="pt-8"><p className="mb-4 text-sm text-muted-foreground">AI đang so ảnh của bạn với sản phẩm 12SPORT, tối đa 30 giây.</p><ProductGridSkeleton count={4} /></div>}
      {visualResults !== null && <section className="visual-search-results" aria-live="polite"><div className="shop-heading"><div><span className="section-kicker">VISUAL MATCH RESULTS</span><h2>KẾT QUẢ TÌM KIẾM BẰNG ẢNH</h2></div><span className="shop-result-count">{visualResults.length} SẢN PHẨM</span></div>{visualResults.length ? <div className={PRODUCT_GRID_CLASS}>{visualResults.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <EmptyState icon={PackageSearchIcon} title="Chưa tìm thấy sản phẩm phù hợp" description="Thử một ảnh khác có chiếc áo rõ nét hơn hoặc thay đổi góc chụp."><Button type="button" onClick={() => visualInputRef.current?.click()}>Chọn ảnh khác</Button></EmptyState>}</section>}
    </section>;

  return <main className="storefront shop-page">
    {!resultsFirst && <section className="shop-intro"><div><span className="section-kicker">12SPORT STORE / THE COLLECTION</span><h1>FIND YOUR<br/><em>COLORS.</em></h1><p>Khám phá những chiếc áo mang màu sắc và tinh thần của đội bóng bạn yêu.</p></div><div className="shop-intro-index"><strong>01</strong><span>OFFICIAL<br/>STORE EXPERIENCE</span></div></section>}
    {!resultsFirst && visualSearch}
    <section className="shop-main">
      <div className="shop-heading"><div><span className="section-kicker">THE LINEUP</span><h2>TẤT CẢ SẢN PHẨM</h2></div><span className="shop-result-count">{loading ? 'ĐANG TẢI…' : `${pagination.totalItems.toLocaleString('vi-VN')} SẢN PHẨM`}</span></div>
      {catalogError && <ErrorState inline message={'Không tải được bộ lọc. ' + catalogError} onRetry={() => window.location.reload()} retryLabel="Tải lại" className="mb-6" />}
      <div className="shop-layout">
        <aside className="shop-filters" aria-label="Bộ lọc sản phẩm">
          <div className="shop-filter-heading"><strong>BỘ LỌC</strong><button type="button" onClick={resetFilters}>XÓA LỌC ↗</button></div>
          <label className="shop-search-label" htmlFor="shop-keyword">TÌM KIẾM</label>
          <input id="shop-keyword" className="shop-filter-input" type="search" placeholder="Tên áo hoặc mã sản phẩm…" value={filters.keyword} onChange={(event) => updateFilter('keyword', event.target.value)} />
          <label className="shop-search-label" htmlFor="shop-category">DANH MỤC</label>
          <select id="shop-category" className="shop-filter-input" value={filters.categoryId} onChange={(event) => updateFilter('categoryId', event.target.value)}><option value="">Tất cả danh mục</option>{catalog.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-team">ĐỘI BÓNG</label>
          <select id="shop-team" className="shop-filter-input" value={filters.teamId} onChange={(event) => updateFilter('teamId', event.target.value)}><option value="">Tất cả đội bóng</option>{catalog.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-season">MÙA GIẢI</label>
          <select id="shop-season" className="shop-filter-input" value={filters.seasonId} onChange={(event) => updateFilter('seasonId', event.target.value)}><option value="">Tất cả mùa giải</option>{catalog.seasons.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <label className="shop-search-label" htmlFor="shop-shirt-type">LOẠI ÁO</label>
          <select id="shop-shirt-type" className="shop-filter-input" value={filters.shirtType} onChange={(event) => updateFilter('shirtType', event.target.value)}><option value="">Tất cả loại áo</option>{Object.entries(SHIRT_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <div className="shop-filter-note">BỘ LỌC ĐƯỢC ĐỒNG BỘ TRỰC TIẾP VỚI DANH MỤC SẢN PHẨM.</div>
        </aside>
        <div className="shop-results">
          <div className="shop-sortbar"><span>{catalogLoading ? 'Đang đồng bộ bộ lọc…' : 'SẢN PHẨM ĐƯỢC CẬP NHẬT TỪ 12SPORT'}</span><select aria-label="Sắp xếp sản phẩm" value={filters.sortBy + ':' + filters.sortOrder} onChange={(event) => { const [sortBy, sortOrder] = event.target.value.split(':'); setFilters((current) => ({ ...current, sortBy, sortOrder })); setPage(1); }}><option value="createdAt:desc">Mới nhất</option><option value="price:asc">Giá: thấp đến cao</option><option value="price:desc">Giá: cao đến thấp</option><option value="name:asc">Tên: A đến Z</option></select></div>
          {error && <ErrorState title="Không tải được sản phẩm" message={error} onRetry={() => setRefreshKey((current) => current + 1)} />}
          {loading && products.length === 0 && <ProductGridSkeleton count={8} />}
          {!error && !loading && products.length === 0 && <EmptyState icon={PackageSearchIcon} title="Chưa tìm thấy sản phẩm" description="Thử đổi từ khóa hoặc bộ lọc."><Button type="button" onClick={resetFilters}>Xóa bộ lọc</Button></EmptyState>}
          {!error && products.length > 0 && <div className={cn(PRODUCT_GRID_CLASS, loading && 'opacity-50 transition-opacity')} aria-busy={loading}>{products.map((product, index) => <ProductCard key={product.id} product={product} eager={index < 4} />)}</div>}
          {!error && pagination.totalPages > 1 && <div className="shop-pagination"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>← TRƯỚC</button><span>TRANG {page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => current + 1)}>TIẾP THEO →</button></div>}
        </div>
      </div>
    </section>
    {resultsFirst && visualSearch}
  </main>;
}
