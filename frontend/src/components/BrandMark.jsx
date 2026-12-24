import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function BrandMark({ to = '/home', suffix, className }) {
  return <Link to={to} aria-label={`12SPORT${suffix ? ' ' + suffix : ''}, về trang chính`} className={cn('inline-flex shrink-0 items-baseline gap-2 text-xl font-extrabold tracking-tight text-foreground no-underline', className)}><span><span className="text-brand">12</span>SPORT</span>{suffix && <span className="text-xs font-medium tracking-normal text-muted-foreground">{suffix}</span>}</Link>;
}
