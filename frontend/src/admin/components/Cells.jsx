import { Badge } from '@/components/ui/badge';
import { formatDate } from '../../utils/format';

/** Ô có dòng chính và một dòng phụ nhỏ hơn bên dưới. */
export function TwoLines({ main, sub }) {
  return <span className="flex min-w-28 flex-col sm:min-w-36 gap-0.5"><span className="font-semibold">{main}</span><span className="line-clamp-2 text-muted-foreground">{sub}</span></span>;
}

export function DateCell({ value }) {
  return <time dateTime={value || undefined} className="whitespace-nowrap">{formatDate(value)}</time>;
}

/** map: bảng nhãn trạng thái trong utils/labels.js. */
export function StatusBadge({ map, value }) {
  return <Badge tone={map[value]?.tone}>{map[value]?.label || value}</Badge>;
}
