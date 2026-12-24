import { useState } from 'react';
import { CameraIcon, PackageSearchIcon, SlidersHorizontalIcon } from 'lucide-react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Field } from '@/components/ui/field';
import { NativeSelect } from '@/components/ui/native-select';
import { Pager } from '@/components/ui/pager';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { TextLink } from '@/components/ui/text-link';
import { useLoad } from '../hooks/use-load';
import { listPublicProducts } from '../services/api';
import { SHIRT_TYPE_LABELS } from '../utils/format';
import ImageSearchDialog from './components/ImageSearchDialog';
import { ProductGrid, ProductGridSkeleton } from './components/ProductGrid';

const PAGE_SIZE = 12;
const DEFAULT_SORT = 'createdAt:desc';
const SORTS = [[DEFAULT_SORT, 'Mới nhất'], ['price:asc', 'Giá thấp đến cao'], ['price:desc', 'Giá cao đến thấp'], ['name:asc', 'Tên A đến Z']];
const SHIRT_TYPES = Object.entries(SHIRT_TYPE_LABELS).map(([id, name]) => ({ id, name }));

function filterFields(catalog) {
  return [
    { key: 'categoryId', label: 'Danh mục', all: 'Mọi danh mục', options: catalog.categories },
    { key: 'teamId', label: 'Đội bóng', all: 'Mọi đội bóng', options: catalog.teams },
    { key: 'seasonId', label: 'Mùa giải', all: 'Mọi mùa giải', options: catalog.seasons },
    { key: 'shirtType', label: 'Loại áo', all: 'Mọi loại áo', options: SHIRT_TYPES },
  ];
}

function FilterSelect({ field, value, onChange, ...props }) {
  return <NativeSelect controlSize="lg" value={value} onChange={(event) => onChange(field.key, event.target.value)} {...props}><option value="">{field.all}</option>{field.options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect>;
}

/** Bộ lọc nằm trên thanh địa chỉ, nên gửi link hay bấm quay lại đều giữ đúng kết quả. */
export default function ShopPage() {
  const { catalog, catalogError, reloadCatalog } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [imageResult, setImageResult] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fields = filterFields(catalog);
  const values = Object.fromEntries(fields.map(({ key }) => [key, params.get(key) || '']));
  const keyword = (params.get('keyword') || '').trim();
  const sort = SORTS.some(([value]) => value === params.get('sort')) ? params.get('sort') : DEFAULT_SORT;
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const imageMode = params.get('image');
  const activeCount = Object.values(values).filter(Boolean).length;

  const [sortBy, sortOrder] = sort.split(':');
  const query = { page, limit: PAGE_SIZE, keyword, ...values, sortBy, sortOrder };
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
  const updateFilter = (key, value) => update({ [key]: value });
  const clearFilters = () => setParams({});

  const showImageResult = imageResult && (imageMode === 'open' || imageMode === 'results');
  const picked = fields.filter(({ key }) => values[key]).map(({ key, options }) => options.find((item) => item.id === values[key])?.name).filter(Boolean);
  const title = showImageResult ? 'Áo giống ảnh của bạn' : keyword ? `Kết quả cho “${keyword}”` : picked.length === 1 ? picked[0] : 'Tất cả áo';
  const count = showImageResult ? imageResult.products.length : pagination.totalItems;
  const sortSelect = <NativeSelect controlSize="lg" aria-label="Sắp xếp" value={sort} onChange={(event) => update({ sort: event.target.value === DEFAULT_SORT ? '' : event.target.value })}>{SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect>;

  return (
    <main className="store-container pt-10 lg:pt-16">
      <title>{title + ' | 12SPORT'}</title>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex items-center gap-5">
          {showImageResult && <img src={imageResult.preview} alt="Ảnh bạn dùng để tìm" className="size-20 bg-muted object-cover" />}
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl wrap-anywhere lg:text-4xl">{title}</h1>
            <p role="status" className="text-muted-foreground">{!showImageResult && loading ? 'Đang tải…' : `${count.toLocaleString('vi-VN')} áo`}{(showImageResult || keyword || activeCount > 0) && <TextLink className="ml-4 text-foreground" onClick={clearFilters}>Xem tất cả áo</TextLink>}</p>
          </div>
        </div>
        <Button variant="outline" size="lg" onClick={() => update({ image: 'open', page })}><CameraIcon aria-hidden="true" />{showImageResult ? 'Dùng ảnh khác' : 'Tìm bằng ảnh'}</Button>
      </div>

      {!showImageResult && <>
        {catalogError && <Alert className="mb-6" onRetry={reloadCatalog}>Không tải được bộ lọc. {catalogError}</Alert>}
        <div role="group" aria-label="Bộ lọc" className="mb-10 hidden grid-cols-5 gap-3 lg:grid">
          {fields.map((field) => <FilterSelect key={field.key} field={field} value={values[field.key]} onChange={updateFilter} aria-label={field.label} />)}
          {sortSelect}
        </div>
        <div className="mb-8 grid grid-cols-2 gap-3 lg:hidden">
          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger asChild><Button variant="outline" size="lg" className="px-4"><SlidersHorizontalIcon aria-hidden="true" />Bộ lọc{activeCount > 0 && ` (${activeCount})`}</Button></SheetTrigger>
            <SheetContent title="Bộ lọc" footer={<><Button variant="outline" size="lg" className="flex-1" disabled={!activeCount} onClick={clearFilters}>Bỏ lọc</Button><Button size="lg" className="flex-1" onClick={() => setFiltersOpen(false)}>Xem {pagination.totalItems.toLocaleString('vi-VN')} áo</Button></>}>
              <div className="flex flex-col gap-6">{fields.map((field) => <Field key={field.key} label={field.label}><FilterSelect field={field} value={values[field.key]} onChange={updateFilter} /></Field>)}</div>
            </SheetContent>
          </Sheet>
          {sortSelect}
        </div>
      </>}

      {showImageResult
        ? (imageResult.products.length ? <ProductGrid products={imageResult.products} /> : <EmptyState icon={PackageSearchIcon} title="Chưa có áo nào giống ảnh này" description="Thử ảnh chụp thẳng, rõ chiếc áo và ít vật khác xung quanh." />)
        : error ? <ErrorState title="Không tải được sản phẩm" message={error} onRetry={reload} />
          : loading && !products.length ? <ProductGridSkeleton />
            : products.length ? <ProductGrid products={products} busy={loading} eagerCount={4} />
              : <EmptyState icon={PackageSearchIcon} title="Không có áo nào khớp" description="Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc."><Button size="lg" onClick={clearFilters}>Xem tất cả áo</Button></EmptyState>}
      {!showImageResult && !error && pagination.totalPages > 1 && <Pager className="mt-16 border-t pt-6" page={page} totalPages={pagination.totalPages} disabled={loading} onPage={(next) => update({ page: next > 1 ? next : '' })} summary={`${products.length} trên ${pagination.totalItems.toLocaleString('vi-VN')} áo`} />}

      <ImageSearchDialog key={imageMode === 'open' ? 'open' : 'closed'} open={imageMode === 'open'} onClose={() => update({ page, image: imageResult ? 'results' : '' }, { replace: true })} onResult={(result) => { setImageResult(result); update({ image: 'results' }, { replace: true }); }} />
    </main>
  );
}
