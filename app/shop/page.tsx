import { ProductGrid } from '@/components/product-grid';
import { catalog } from '@/lib/catalog-server';

export const metadata = { title: 'Shop footwear' };

export default async function ShopPage({ searchParams }: {searchParams: Promise<{ q?: string; category?: string; search?: string }>}) {
  const [{ products, demo, unavailable }, filters] = await Promise.all([catalog(), searchParams]);
  return (
    <section className="frame collection shop-page">
      <div className="section-heading"><div><p className="eyebrow"><span /> Xenora footwear</p><h1>Shop the <em>collection.</em></h1></div></div>
      <ProductGrid products={products} initialQuery={filters.q} initialCategory={filters.category} focusSearch={filters.search === '1'} unavailable={unavailable} />
      {demo && <p className="sample-note">Demo collection · Product photography is illustrative.</p>}
    </section>
  );
}
