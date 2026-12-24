import { useState } from 'react';
import { CameraIcon, SearchIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

/** Tìm kiếm mở từ mép trên: ô chữ lớn, gợi ý đội bóng và lối vào tìm bằng ảnh. */
export default function SearchSheet({ teams }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);

  function handleSubmit(event) {
    event.preventDefault();
    const keyword = new FormData(event.currentTarget).get('keyword').trim();
    if (!keyword) return;
    close();
    navigate('/shop?keyword=' + encodeURIComponent(keyword));
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" className="h-11 px-3 max-lg:size-11 max-lg:px-0"><SearchIcon className="size-5 lg:size-4" aria-hidden="true" /><span className="max-lg:sr-only">Tìm kiếm</span></Button></SheetTrigger>
      <SheetContent side="top" title="Tìm áo" hideTitle>
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 pb-10 lg:pt-6 lg:pb-16">
          <form role="search" onSubmit={handleSubmit} className="flex items-end gap-4 border-b-2 border-foreground">
            <div className="flex min-w-0 flex-1 flex-col">
              <label htmlFor="site-search" className="text-sm text-muted-foreground">Tên áo, đội bóng hoặc mã sản phẩm</label>
              <input id="site-search" name="keyword" type="search" enterKeyHint="search" maxLength={100} autoComplete="off" className="h-16 w-full min-w-0 bg-transparent text-2xl font-semibold outline-none lg:text-3xl" />
            </div>
            <Button type="submit" size="lg" className="mb-2 max-sm:size-12 max-sm:px-0"><SearchIcon className="size-5 sm:hidden" aria-hidden="true" /><span className="max-sm:sr-only">Tìm</span></Button>
          </form>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            {teams.length > 0 && (
              <nav aria-label="Tìm nhanh theo đội" className="flex flex-wrap gap-x-6 gap-y-3">
                {teams.slice(0, 6).map((team) => <Link key={team.id} to={'/shop?teamId=' + team.id} onClick={close} className="underline decoration-input underline-offset-4 hover:decoration-current">{team.name}</Link>)}
              </nav>
            )}
            <Link to="/shop?image=open" onClick={close} className="inline-flex shrink-0 items-center gap-2 font-semibold underline-offset-4 hover:underline"><CameraIcon className="size-4" aria-hidden="true" />Tìm bằng ảnh</Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
