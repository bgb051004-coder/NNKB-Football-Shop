import { useState } from 'react';
import { CameraIcon, ChevronDownIcon, LayoutGridIcon, PackageSearchIcon, Rows3Icon } from 'lucide-react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pager } from '@/components/ui/pager';
import LocalImage from '../components/LocalImage';
import { useLoad } from '../hooks/use-load';
import { listPublicProducts } from '../services/api';
import { SHIRT_TYPE_LABELS } from '../utils/format';
import FilterSheet from './components/FilterSheet';
import ImageSearchDialog from './components/ImageSearchDialog';
import { ProductGrid, ProductGridSkeleton } from './components/ProductGrid';
import { ProductList, ProductListSkeleton } from './components/ProductList';

const PAGE_SIZE = 12;
const DEFAULT_SORT = 'createdAt:desc';
const SORTS = [[DEFAULT_SORT, 'Mới nhất'], ['price:asc', 'Giá thấp đến cao'], ['price:desc', 'Giá cao đến thấp'], ['name:asc', 'Tên A đến Z']];
const SHIRT_TYPES = Object.entries(SHIRT_TYPE_LABELS).map(([id, name]) => ({ id, name }));

function filterFields(catalog) {
  return [
    { key: 'categoryId', label: 'Danh mục', options: catalog.categories },
    { key: 'teamId', label: 'Đội bóng', options: catalog.teams },
    { key: 'seasonId', label: 'Mùa giải', options: catalog.seasons },
    { key: 'shirtType', label: 'Loại áo', options: SHIRT_TYPES },
  ];
}

const VIEW_KEY = '12sport.shop.view';
function readView() {
  try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
}

/** Giá trên thanh địa chỉ: bỏ giá trị lạ, đổi chỗ nếu bị ngược. */
function readPrice(params) {
  const read = (key) => /^\d{1,9}$/.test(params.get(key) || '') ? params.get(key) : '';
  const [min, max] = [read('minPrice'), read('maxPrice')];
  return min && max && Number(min) > Number(max) ? { min: max, max: min } : { min, max };
}

function ViewToggle({ view, onChange }) {
  const button = (value, label, Icon) => <Button variant="ghost" size="icon" aria-label={label} aria-pressed={view === value} className="text-input hover:bg-transparent hover:text-foreground aria-pressed:text-foreground" onClick={() => onChange(value)}><Icon className="size-6" strokeWidth={1.25} aria-hidden="true" /></Button>;
  return <div role="group" aria-label="Cách hiển thị" className="flex">{button('grid', 'Dạng lưới', LayoutGridIcon)}{button('list', 'Dạng danh sách', Rows3Icon)}</div>;
}

/** Sắp xếp: chỉ có chữ và mũi tên, mũi tên lật lên khi menu mở. */
function SortMenu({ value, onChange }) {
  const current = SORTS.find(([key]) => key === value)[1];
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild><Button variant="ghost" className="group px-0 font-normal hover:bg-transparent aria-expanded:bg-transparent" aria-label={'Sắp xếp: ' + current}>{current}<ChevronDownIcon className="transition-transform duration-200 group-aria-expanded:rotate-180" aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{SORTS.map(([key, label]) => <DropdownMenuCheckboxItem key={key} checked={key === value} onSelect={() => onChange(key)}>{label}</DropdownMenuCheckboxItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Bộ lọc nằm trên thanh địa chỉ, nên gửi link hay bấm quay lại đều giữ đúng kết quả. */
export default function ShopPage() {
  const { catalog, catalogError, reloadCatalog } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [imageResult, setImageResult] = useState(null);
  const [view, setView] = useState(readView);

  const fields = filterFields(catalog);
  const values = Object.fromEntries(fields.map(({ key }) => [key, params.get(key) || '']));
  const keyword = (params.get('keyword') || '').trim();
  const sort = SORTS.some(([value]) => value === params.get('sort')) ? params.get('sort') : DEFAULT_SORT;
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const imageMode = params.get('image');
  const price = readPrice(params);
  const activeCount = [...Object.values(values), price.min || price.max].filter(Boolean).length;

  const [sortBy, sortOrder] = sort.split(':');
  const query = { page, limit: PAGE_SIZE, keyword, ...values, minPrice: price.min, maxPrice: price.max, sortBy, sortOrder };
  const { data, error, loading, reload } = useLoad(JSON.stringify(query), (signal) => listPublicProducts(query, { signal }));
  const products = data?.items || [];
  const pagination = data?.pagination || { totalItems: 0, totalPages: 0 };

  function update(changes, options) {
    const next = new URLSearchParams(params);
    if (!('page' in changes)) next.delete('page');
    next.delete('image');
    Object.entries(changes).forEach(([key, value]) => { if (value) next.set(key, String(value)); else next.delete(key); });
    setParams(next, options);
  }
  const clearFilters = () => setParams({});
  function changeView(next) {
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* Trình duyệt chặn lưu trữ: chỉ mất phần ghi nhớ. */ }
  }

  const showImageResult = imageResult && (imageMode === 'open' || imageMode === 'results');
  const picked = fields.filter(({ key }) => values[key]).map(({ key, options }) => options.find((item) => item.id === values[key])?.name).filter(Boolean);
  const title = showImageResult ? 'Áo giống ảnh của bạn' : keyword ? `Kết quả cho “${keyword}”` : picked.length === 1 ? picked[0] : 'Tất cả áo';
  const count = showImageResult ? imageResult.products.length : pagination.totalItems;
  const isList = view === 'list';

  return (
    <main data-surface="muted" className="-mb-24 min-h-[70dvh] bg-muted pb-24">
      <div className="store-container pt-4 lg:pt-6">
      <title>{title + ' | 12SPORT'}</title>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4">
          {showImageResult && <LocalImage file={imageResult.file} alt="Ảnh bạn dùng để tìm" className="size-10 bg-background object-cover" />}
          <h1 className="text-lg wrap-anywhere">{title}</h1>
          <Button variant="ghost" className="px-2 font-normal hover:bg-transparent" onClick={() => update({ image: 'open', page })}><CameraIcon aria-hidden="true" />{showImageResult ? 'Dùng ảnh khác' : 'Tìm bằng ảnh'}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 max-sm:w-full max-sm:justify-between">
          <p role="status">{!showImageResult && loading ? 'Đang tải…' : `${count.toLocaleString('vi-VN')} áo`}</p>
          <ViewToggle view={view} onChange={changeView} />
          {!showImageResult && <>
            <FilterSheet fields={fields} values={values} price={price} count={pagination.totalItems} activeCount={activeCount} catalogError={catalogError} onRetryCatalog={reloadCatalog} onChange={update} onClear={clearFilters} />
            <SortMenu value={sort} onChange={(value) => update({ sort: value === DEFAULT_SORT ? '' : value })} />
          </>}
        </div>
      </div>

      {showImageResult
        ? (imageResult.products.length ? (isList ? <ProductList products={imageResult.products} /> : <ProductGrid products={imageResult.products} />) : <EmptyState icon={PackageSearchIcon} title="Chưa có áo nào giống ảnh này" description="Thử ảnh chụp thẳng, rõ chiếc áo và ít vật khác xung quanh." />)
        : error ? <ErrorState title="Không tải được sản phẩm" message={error} onRetry={reload} />
          : loading && !products.length ? (isList ? <ProductListSkeleton /> : <ProductGridSkeleton />)
            : products.length ? (isList ? <ProductList products={products} busy={loading} /> : <ProductGrid products={products} busy={loading} eagerCount={4} />)
              : <EmptyState icon={PackageSearchIcon} title="Không có áo nào khớp" description="Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc."><Button size="lg" onClick={clearFilters}>Xem tất cả áo</Button></EmptyState>}
      {!showImageResult && !error && pagination.totalPages > 1 && <Pager className="mt-16 border-t pt-6" page={page} totalPages={pagination.totalPages} disabled={loading} onPage={(next) => update({ page: next > 1 ? next : '' })} summary={`${products.length} trên ${pagination.totalItems.toLocaleString('vi-VN')} áo`} />}

      <ImageSearchDialog key={imageMode === 'open' ? 'open' : 'closed'} open={imageMode === 'open'} onClose={() => update({ page, image: imageResult ? 'results' : '' }, { replace: true })} onResult={(result) => { setImageResult(result); update({ image: 'results' }, { replace: true }); }} />
      </div>
    </main>
  );
}
