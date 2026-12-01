import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductDetail } from '@/components/product-detail';
import { productBySlug } from '@/lib/catalog-server';

export async function generateMetadata({ params }: {params: Promise<{slug: string}>}) {
  const { slug } = await params;
  const product = await productBySlug(slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default async function ProductPage({ params }: {params: Promise<{slug: string}>}) {
  const { slug } = await params;
  const product = await productBySlug(slug);
  const demo = process.env.DEMO_DATA === 'true';
  if (!product) notFound();

  return (
    <section className="frame product-page">
      <nav aria-label="Breadcrumb" className="crumb"><Link href="/">Home</Link><span>/</span><Link href="/shop">Shop</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
      <ProductDetail key={product.id} product={product} />
      {demo && <p className="sample-note">Demo product · Photography is illustrative.</p>}
    </section>
  );
}
