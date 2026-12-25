import { Tooltip } from '@/components/ui/tooltip';
import { formatCompactNumber } from '../../utils/format';

const TICKS = 4;

/** Mốc trên cùng của trục: số tròn nhỏ nhất đủ chứa giá trị lớn nhất. */
function axisMax(value) {
  const step = value / TICKS;
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const rounded = [1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= step);
  return rounded * magnitude * TICKS;
}

/**
 * Biểu đồ cột một chuỗi số liệu. bars: { key, label, value, detail }[].
 * detail hiện khi rê chuột hoặc dùng phím Tab; nơi gọi phải có thêm bảng số liệu.
 */
export default function BarChart({ label, bars }) {
  const max = axisMax(Math.max(...bars.map((bar) => bar.value)));
  const ticks = Array.from({ length: TICKS + 1 }, (_, index) => max / TICKS * (TICKS - index));
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[auto_1fr] gap-x-3 pt-2 text-xs text-muted-foreground tabular-nums">
      <div aria-hidden="true" className="flex h-56 flex-col justify-between text-right">{ticks.map((tick) => <span key={tick} className="h-0 leading-0">{formatCompactNumber(tick)}</span>)}</div>
      <div className="relative h-56">
        <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">{ticks.map((tick) => <span key={tick} className="h-px bg-border" />)}</div>
        <ul className="absolute inset-0 flex">
          {bars.map((bar) => (
            <li key={bar.key} className="h-full min-w-0 flex-1">
              <Tooltip label={bar.detail}><div role="img" tabIndex={0} aria-label={bar.detail} className="group flex h-full items-end justify-center focus-visible:-outline-offset-2"><span className="block w-6 max-w-3/5 rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-75" style={{ height: bar.value > 0 ? `max(2px, ${bar.value / max * 100}%)` : 0 }} /></div></Tooltip>
            </li>
          ))}
        </ul>
      </div>
      <span />
      <ul aria-hidden="true" className="flex pt-2">{bars.map((bar) => <li key={bar.key} className="min-w-0 flex-1 text-center">{bar.label}</li>)}</ul>
    </div>
  );
}
