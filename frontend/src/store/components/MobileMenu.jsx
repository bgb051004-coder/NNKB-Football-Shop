import { useState } from 'react';
import { MenuIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

export default function MobileMenu({ catalog }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const group = (title, param, items) => items.length > 0 && (
    <div className="flex flex-col">
      <h2 className="py-2 text-sm text-muted-foreground">{title}</h2>
      {items.map((item) => <Link key={item.id} to={`/shop?${param}=${item.id}`} onClick={close} className="flex min-h-11 items-center border-t py-2">{item.name}</Link>)}
    </div>
  );
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className="-ml-3 lg:hidden" aria-label="Mở menu"><MenuIcon className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" title="Menu">
        <nav aria-label="Menu di động" className="flex flex-col gap-8">
          <div className="flex flex-col text-xl font-semibold">
            <Link to="/home" onClick={close} className="flex min-h-12 items-center">Trang chủ</Link>
            <Link to="/shop" onClick={close} className="flex min-h-12 items-center">Tất cả áo</Link>
          </div>
          {group('Danh mục', 'categoryId', catalog.categories)}
          {group('Đội bóng', 'teamId', catalog.teams)}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
