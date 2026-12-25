import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function Logo({ to = '/home', suffix, className }) {
  return (
    <Link to={to} aria-label={`12SPORT${suffix ? ' ' + suffix : ''}, về trang chính`} className={cn('inline-flex shrink-0 items-baseline gap-2 text-xl font-semibold tracking-tight', className)}>
      <span><span className="text-muted-foreground">12</span>SPORT</span>{suffix && <span className="text-sm font-normal tracking-normal text-muted-foreground">{suffix}</span>}
    </Link>
  );
}
