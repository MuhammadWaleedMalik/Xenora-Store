import 'server-only';
import { demoProducts, type Product } from './catalog';

export async function catalog(filters: {page?: number; tag?: string; q?: string} = {}): Promise<{ products: Product[]; demo: boolean; unavailable: boolean; hasNext: boolean }> {
  try {
    const url = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
    const query = new URLSearchParams({ paged:'1', page: String(filters.page ?? 1), limit:'12', tag:filters.tag || '', q:filters.q || '' });
    const result = await fetch(`${url}/v1/products?${query}`, { ...(filters.page ? {cache:"no-store" as const} : {next:{revalidate:30}}), signal: AbortSignal.timeout(1500) });
    if (!result.ok) throw new Error('Catalog unavailable');
    const data: {items:Product[];hasNext:boolean}=await result.json();
    return { products: data.items, hasNext:data.hasNext, demo: process.env.DEMO_DATA === 'true', unavailable: false };
  } catch {
    if (process.env.DEMO_DATA === 'true') return { products: demoProducts, demo: true, unavailable: true, hasNext: false };
    return { products: [], demo: false, unavailable: true, hasNext: false };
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

export type CollectionTag = {id:string;slug:string;name:string};
export async function collectionTags(page=1): Promise<CollectionTag[]> {
  try {
    const origin=process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
    const response=await fetch(`${origin}/v1/tags?page=${page}&limit=24`,{cache:"no-store",signal:AbortSignal.timeout(1500)});
    return response.ok ? await response.json() : [];
  } catch {return [];}
}
