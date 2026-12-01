import 'server-only';
import { demoProducts, type Product } from './catalog';

export async function catalog(): Promise<{ products: Product[]; demo: boolean; unavailable: boolean }> {
  try {
    const url = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
    const result = await fetch(`${url}/v1/products`, { next: { revalidate: 30 }, signal: AbortSignal.timeout(1500) });
    if (!result.ok) throw new Error('Catalog unavailable');
    return { products: await result.json(), demo: process.env.DEMO_DATA === 'true', unavailable: false };
  } catch {
    if (process.env.DEMO_DATA === 'true') return { products: demoProducts, demo: true, unavailable: true };
    return { products: [], demo: false, unavailable: true };
  }
}

export async function productBySlug(slug: string): Promise<Product | undefined> {
  try {
    const url = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
    const result = await fetch(`${url}/v1/products/${encodeURIComponent(slug)}`, { next: { revalidate: 15 }, signal: AbortSignal.timeout(1500) });
    if (result.status === 404) return undefined;
    if (!result.ok) throw new Error('Product unavailable');
    return await result.json();
  } catch {
    return process.env.DEMO_DATA === 'true' ? demoProducts.find((product) => product.slug === slug) : undefined;
  }
}
