'use client';

import { Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { categories, inStock, money, picture, type Product } from '@/lib/catalog';
import { useStock } from './live-stock';

export function ProductGrid({ products, home = false, initialQuery = '', initialCategory = 'All', focusSearch = false, unavailable = false }:
  { products: Product[]; home?: boolean; initialQuery?: string; initialCategory?: string; focusSearch?: boolean; unavailable?: boolean }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const field = useRef<HTMLInputElement>(null);
  const stock = useStock(products.flatMap((entry) => entry.variants.map((variant) => variant.sku)));
  const options = [...new Set([...categories, ...products.map((product) => product.category).filter(Boolean)])];
  useEffect(() => { if (focusSearch) field.current?.focus(); }, [focusSearch]);
  const matching = products.filter((product) => (category === 'All' || product.category === category) &&
    (!query || `${product.name} ${product.category} ${product.description} ${product.variants.map((variant) => variant.color).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())) &&
    product.variants.some((variant) => stock.result[variant.sku] === undefined ? inStock(variant) : stock.result[variant.sku] > 0));

  function filter(nextQuery: string, nextCategory: string) {
    setQuery(nextQuery);
    setCategory(nextCategory);
    if (home) return;
    const url = new URL(window.location.href);
    if (nextQuery) url.searchParams.set('q', nextQuery); else url.searchParams.delete('q');
    if (nextCategory === 'All') url.searchParams.delete('category'); else url.searchParams.set('category', nextCategory);
    window.history.replaceState(null, '', url);
  }
  return <>
    {home && <div className="collection-controls">
      <div className="filter-group" aria-label="Filter footwear">{['All', ...options].map((entry) => <button type="button" key={entry} className={category === entry ? 'filter active' : 'filter'} aria-pressed={category === entry} onClick={() => filter(query, entry)}>{entry}</button>)}</div>
      {!home && <label className="search-box"><Search size={19} /><input ref={field} type="search" value={query} aria-label="Search footwear" placeholder="Search the collection" onChange={(event) => filter(event.target.value, category)} /></label>}
    </div>}
    {matching.length ? <div className="product-grid">{matching.map((product) => <Link key={product.id} className="product-card" href={`/shop/${product.slug}`}>
      <div className="card-image"><Image src={picture(product)} alt={product.name} fill sizes="(max-width: 540px) 47vw, (max-width: 1150px) 31vw, 365px" loading="lazy" fetchPriority="low" unoptimized /><span className="card-category">{product.category}</span></div>
      <div className="card-information"><div><h3>{product.name}</h3><p>{[...new Set(product.variants.map((variant) => variant.color))].join(' / ')}</p></div><strong>{money(Math.min(...product.variants.map((variant) => variant.price)))}</strong></div>
    </Link>)}</div> : <div className="empty-state">{unavailable ? 'The collection is temporarily unavailable.' : 'No available styles match those filters.'}{home && (query || category !== 'All') && <button className="button secondary" onClick={() => filter('', 'All')}>Clear filters</button>}</div>}
  </>;
}
