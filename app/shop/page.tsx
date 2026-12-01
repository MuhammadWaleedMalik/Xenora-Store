import Link from 'next/link';
import { ProductGrid } from '@/components/product-grid';
import { catalog, collectionTags } from '@/lib/catalog-server';

export const metadata = { title: 'Shop women’s footwear' };

export default async function ShopPage({ searchParams }: {searchParams: Promise<{ q?: string; tag?: string; search?: string; page?: string; tagPage?:string }>}) {
  const filters = await searchParams;
  const q = typeof filters.q === 'string' ? filters.q.slice(0,180) : '';
  const tag = typeof filters.tag === 'string' ? filters.tag.slice(0,70) : '';
  const page = Math.max(1, Math.min(100000, Math.trunc(Number(filters.page) || 1)));
  const tagPage = Math.max(1, Math.min(100000, Math.trunc(Number(filters.tagPage) || 1)));
  const [{ products, demo, unavailable, hasNext }, tags] = await Promise.all([catalog({page,tag,q}),collectionTags(tagPage)]);
  const link=(changes:Record<string,string|number>)=>'/shop?'+new URLSearchParams(
    Object.entries({page,tag,q,tagPage,...changes}).map(([key,value])=>[key,String(value)])
  );
  return <section className="frame collection shop-page">
    <div className="section-heading"><div><p className="eyebrow"><span /> Xenora footwear</p><h1>Shop the <em>collection.</em></h1></div></div>
    <div className="collection-controls">
      <nav className="filter-group" aria-label="Collections">
        <Link className={tag ? 'filter' : 'filter active'} href={link({page:1,tag:''})}>All footwear</Link>
        {tags.map((item)=><Link key={item.id} className={tag===item.slug ? 'filter active' : 'filter'} href={link({page:1,tag:item.slug})}>{item.name}</Link>)}
        {tagPage>1 && <Link className="filter" href={link({tagPage:tagPage-1})}>Earlier collections</Link>}
        {tags.length===24 && <Link className="filter" href={link({tagPage:tagPage+1})}>More collections</Link>}
      </nav>
      <form className="filter-group" action="/shop">
        <input type="hidden" name="tag" value={tag} />
        <label className="search-box"><input name="q" type="search" aria-label="Search footwear" placeholder="Search footwear" defaultValue={q} autoFocus={filters.search==='1'} /></label>
        <button className="filter" type="submit">Search</button>
      </form>
    </div>
    <ProductGrid products={products} unavailable={unavailable} />
    <nav aria-label="Product pages" className="filter-group" style={{marginTop:24}}>
      {page>1 && <Link href={link({page:page-1})} className="filter">Previous</Link>}
      <span className="filter">Page {page}</span>
      {hasNext && <Link href={link({page:page+1})} className="filter">Next</Link>}
    </nav>
    {demo && <p className="sample-note">Product photography is illustrative.</p>}
  </section>;
}
