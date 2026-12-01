import { Gift, RotateCcw, ShoppingBag, Truck } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { ProductGrid } from '@/components/product-grid';
import { catalog } from '@/lib/catalog-server';

async function FeaturedCollection() {
  const { products, demo, unavailable } = await catalog();
  return <>
    <ProductGrid products={products} home unavailable={unavailable} />
    {demo && <p className="sample-note">Demo collection · Product photography is illustrative.</p>}
  </>;
}

export default function Home() {
  const demo = process.env.DEMO_DATA === 'true';
  return (
    <>
      <section className="hero frame" aria-labelledby="home-title">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Women’s footwear</p>
          <h1 id="home-title">Find your<br /><em>footing.</em></h1>
          <p className="hero-description">Modern footwear for the days you take the long way home.</p>
          <Link href="/shop" className="button primary">Shop the collection</Link>
          <div className="hero-note"><span /> Designed for everyday movement</div>
        </div>
        <div className="hero-photo">
          <link rel="preload" as="image" href="/images/hero-mobile.webp" media="(max-width: 760px)" />
          <link rel="preload" as="image" href="/images/hero.webp" media="(min-width: 761px)" />
          <picture>
            <source media="(max-width: 760px)" srcSet="/images/hero-mobile.webp" />
            <img src="/images/hero.webp" alt="Woman wearing cream sneakers on sunlit limestone steps" width="1280" height="853" fetchPriority="high" />
          </picture>
          <Link href={demo ? "/shop/stride-01" : "/shop"} className="hero-product">
            <span><strong>{demo ? "Stride 01" : "Xenora footwear"}</strong><small>{demo ? "Stone / Everyday" : "Shop the collection"}</small></span>
            <span className="round-link"><ShoppingBag size={16} aria-hidden="true" /></span>
          </Link>
        </div>
      </section>

      <section className="benefits frame" aria-label="Shopping with Xenora">
        <div><span className="benefit-icon"><Truck size={23} /></span><span><strong>Cash on delivery</strong><small>Pay when your pair arrives</small></span></div>
        <div><span className="benefit-icon"><RotateCcw size={22} /></span><span><strong>7-day size exchange</strong><small>Find the right fit at home</small></span></div>
        <div><span className="benefit-icon"><Gift size={23} /></span><span><strong>Earn Rs 100</strong><small>On every qualifying order</small></span></div>
      </section>

      <section className="collection frame" id="collection" aria-labelledby="collection-title">
        <div className="section-heading">
          <div><p className="eyebrow"><span /> The collection</p><h2 id="collection-title">Made to <em>move.</em></h2></div>
          <Link href="/shop" className="text-link">View all footwear</Link>
        </div>
        <Suspense fallback={<div className="product-grid"><div className="card-image skeleton" /><div className="card-image skeleton" /><div className="card-image skeleton" /></div>}><FeaturedCollection /></Suspense>
      </section>
    </>
  );
}
