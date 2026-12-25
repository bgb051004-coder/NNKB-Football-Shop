import { Price } from '@/components/ui/price';

/** Khung tiền ở giỏ hàng và thanh toán. lines: [nhãn, giá trị][]; số thì hiện dạng tiền. */
export default function OrderSummary({ title, lines, total, totalLabel, children }) {
  return (
    <aside aria-label={title} className="flex flex-col gap-6 self-start bg-muted p-6 lg:sticky lg:top-24">
      <h2 className="text-xl">{title}</h2>
      <dl className="flex flex-col gap-3">
        {lines.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-muted-foreground">{label}</dt><dd className="text-right">{typeof value === 'number' ? <Price value={value} /> : value}</dd></div>)}
        <div className="flex items-baseline justify-between gap-4 border-t border-input pt-4 font-semibold"><dt>{totalLabel}</dt><dd className="text-xl">{total === null ? '—' : <Price value={total} />}</dd></div>
      </dl>
      {children}
    </aside>
  );
}
