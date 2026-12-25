import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DefinitionList } from '@/components/ui/definition-list';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Price } from '@/components/ui/price';
import { PanelSkeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLoad } from '../../hooks/use-load';
import { getAdminProduct, resolveApiAssetUrl } from '../../services/api';
import { SHIRT_TYPE_LABELS, formatDate } from '../../utils/format';
import { PRODUCT_STATUS } from '../../utils/labels';
import { sortVariants } from '../../utils/sort-variants';

function Detail({ product, variants, images }) {
  const status = PRODUCT_STATUS[product.status] || { label: product.status };
  const sorted = [...images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const totalStock = variants.reduce((total, variant) => total + variant.stockQuantity, 0);
  return (
    <div className="flex flex-col gap-6">
      {sorted.length > 0
        ? <ul className="flex gap-2 overflow-x-auto">{sorted.map((image) => <li key={image.id} className="shrink-0"><img src={resolveApiAssetUrl(image.imageUrl)} alt={(image.isPrimary ? 'Ảnh chính của ' : 'Ảnh của ') + product.name} className="h-40 w-32 bg-muted object-cover" /></li>)}</ul>
        : <p className="bg-muted p-4 text-sm text-muted-foreground">Sản phẩm chưa có ảnh.</p>}
      <DefinitionList columns={2} items={[
        ['Mã sản phẩm', product.productCode],
        ['Trạng thái', <Badge key="status" tone={status.tone}>{status.label}</Badge>],
        ['Danh mục', product.category?.name],
        ['Đội bóng', product.team?.name],
        ['Mùa giải', product.season?.name],
        ['Loại áo', SHIRT_TYPE_LABELS[product.shirtType] || product.shirtType],
        ['Giá bán', <Price key="price" value={product.price} />],
        ['Tổng tồn kho', `${totalStock.toLocaleString('vi-VN')} ${product.unit}`],
        ['Ngày tạo', formatDate(product.createdAt)],
        ['Cập nhật lần cuối', formatDate(product.updatedAt)],
      ]} />
      <section><h3 className="mb-2 text-base">Mô tả</h3><p className="max-w-[65ch] text-sm whitespace-pre-line">{product.description || 'Chưa có mô tả.'}</p></section>
      <section><h3 className="mb-2 text-base">Tồn kho theo cỡ</h3>
        <Table label="Tồn kho theo cỡ"><TableHeader><TableRow><TableHead>Cỡ</TableHead><TableHead numeric>Tồn kho</TableHead><TableHead>Trạng thái</TableHead></TableRow></TableHeader><TableBody>{sortVariants(variants).map((variant) => <TableRow key={variant.id}><TableCell className="font-semibold">{variant.size}</TableCell><TableCell numeric>{variant.stockQuantity.toLocaleString('vi-VN')}</TableCell><TableCell><Badge tone={PRODUCT_STATUS[variant.status]?.tone}>{PRODUCT_STATUS[variant.status]?.label}</Badge></TableCell></TableRow>)}</TableBody></Table>
      </section>
    </div>
  );
}

export default function ProductDetail({ productId, onClose, onEdit }) {
  const { data, error, reload } = useLoad(productId, () => getAdminProduct(productId));
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent size="lg" title={data?.product.name || 'Chi tiết sản phẩm'} footer={<><Button variant="outline" onClick={onClose}>Đóng</Button><Button disabled={!data} onClick={onEdit}>Sửa sản phẩm</Button></>}>
        {error ? <ErrorState title="Không tải được sản phẩm" message={error} onRetry={reload} /> : data ? <Detail product={data.product} variants={data.variants || []} images={data.images || []} /> : <PanelSkeleton label="Đang tải sản phẩm…" />}
      </DialogContent>
    </Dialog>
  );
}
