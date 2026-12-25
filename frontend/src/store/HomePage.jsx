import { Link, useOutletContext } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { TextLink } from '@/components/ui/text-link';
import { useLoad } from '../hooks/use-load';
import { listPublicProducts } from '../services/api';
import { ProductGrid, ProductGridSkeleton } from './components/ProductGrid';
import { BALL_ON_GRASS, PLAYER, STADIUM } from './photos';

function SectionHeading({ title, children }) {
  return <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"><h2 className="text-3xl">{title}</h2>{children}</div>;
}

function NewArrivals() {
  const { data, error, loading, reload } = useLoad('new', (signal) => listPublicProducts({ page: 1, limit: 4, sortBy: 'createdAt', sortOrder: 'desc' }, { signal }));
  const products = data?.items || [];
  if (!loading && !error && !products.length) return null;
  return (
    <section className="store-container pt-16 lg:pt-24">
      <SectionHeading title="Mới về"><TextLink to="/shop">Xem tất cả áo</TextLink></SectionHeading>
      {error ? <Alert onRetry={reload}>Không tải được áo mới về. {error}</Alert> : products.length ? <ProductGrid products={products} /> : <ProductGridSkeleton count={4} />}
    </section>
  );
}

function TeamIndex({ teams }) {
  if (!teams.length) return null;
  return (
    <section className="store-container grid gap-8 pt-16 lg:grid-cols-12 lg:gap-12 lg:pt-24">
      <img {...STADIUM} sizes="(min-width: 1024px) 40vw, 100vw" alt="Khán đài kín người trong một sân bóng lớn" loading="lazy" className="aspect-4/3 w-full bg-muted object-cover lg:col-span-5 lg:aspect-4/5" />
      <div className="lg:col-span-7">
        <h2 className="mb-6 text-3xl">Chọn theo đội</h2>
        <ul className="border-t">
          {teams.slice(0, 8).map((team) => <li key={team.id} className="border-b"><Link to={'/shop?teamId=' + team.id} className="block py-4 text-2xl transition-colors hover:text-muted-foreground">{team.name}</Link></li>)}
        </ul>
      </div>
    </section>
  );
}

/** Khung ngắm quanh chiếc áo trong ảnh: minh họa cho việc tìm bằng ảnh. */
function Viewfinder() {
  const corner = 'absolute size-7 border-white';
  return (
    <div aria-hidden="true" className="absolute inset-x-[24%] top-[30%] bottom-[22%]">
      <span className={corner + ' top-0 left-0 border-t-3 border-l-3'} /><span className={corner + ' top-0 right-0 border-t-3 border-r-3'} />
      <span className={corner + ' bottom-0 left-0 border-b-3 border-l-3'} /><span className={corner + ' right-0 bottom-0 border-r-3 border-b-3'} />
    </div>
  );
}

function ImageSearchPromo() {
  return (
    <section className="mt-16 bg-muted lg:mt-24">
      <div className="store-container grid items-center gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="flex flex-col items-start gap-6 lg:col-span-6">
          <h2 className="text-3xl lg:text-4xl">Thấy áo đẹp mà không biết tên?</h2>
          <p className="max-w-[45ch] text-lg text-muted-foreground">Chụp chiếc áo hoặc tải ảnh có sẵn. Cửa hàng sẽ tìm những mẫu trông giống nhất.</p>
          <Button asChild size="lg"><Link to="/shop?image=open">Tìm bằng ảnh</Link></Button>
        </div>
        <div className="relative lg:col-span-5 lg:col-start-8"><img {...PLAYER} sizes="(min-width: 1024px) 40vw, 100vw" alt="Cầu thủ mặc áo đấu đang ăn mừng" loading="lazy" className="aspect-square w-full bg-accent object-cover" /><Viewfinder /></div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { catalog } = useOutletContext();
  return (
    <main>
      <title>12SPORT, áo bóng đá</title>
      <section>
        <div className="store-container grid gap-8 pt-10 pb-10 lg:grid-cols-12 lg:gap-12 lg:pt-16 lg:pb-14">
          <h1 className="text-4xl lg:col-span-8 lg:text-5xl">Cầu thủ thứ 12 mặc gì hôm nay?</h1>
          <div className="flex flex-col items-start gap-6 lg:col-span-4 lg:self-end">
            <p className="max-w-[40ch] text-lg text-muted-foreground">Áo sân nhà, sân khách và áo tập, xếp theo đội bạn cổ vũ. Nhận hàng rồi mới trả tiền.</p>
            <Button asChild size="lg"><Link to="/shop">Xem áo đấu</Link></Button>
          </div>
        </div>
        <img {...BALL_ON_GRASS} sizes="100vw" alt="Cầu thủ chuẩn bị sút quả bóng trên mặt cỏ" fetchPriority="high" className="aspect-4/5 w-full bg-muted object-cover object-[72%_center] sm:aspect-video lg:aspect-21/9" />
      </section>
      <NewArrivals />
      <TeamIndex teams={catalog.teams} />
      <ImageSearchPromo />
    </main>
  );
}
