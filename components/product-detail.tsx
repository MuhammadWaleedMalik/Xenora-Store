'use client';

import { Gift, Play, RotateCcw, Star, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { displaySize, money, picture, type Product } from '@/lib/catalog';
import { useStock } from './live-stock';
import { useBag } from './store-shell';

type Review = { id: string; rating: number; comment: string; customerName?: string };

function videoInfo(input?: string | null) {
  if (!input) return null;
  try {
    const url = new URL(input, 'https://xenora.invalid');
    if (url.hostname === 'youtu.be' || ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      const id = url.hostname === 'youtu.be' ? url.pathname.split('/')[1] : url.searchParams.get('v') || url.pathname.split('/').at(-1);
      return id && /^[\w-]{11}$/.test(id) ? { embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` } : null;
    }
    if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
      const id = url.pathname.split('/').at(-1);
      return id && /^\d+$/.test(id) ? { embed: `https://player.vimeo.com/video/${id}?autoplay=1` } : null;
    }
    if (url.protocol !== 'https:' || (!input.startsWith('https://') && !/^\/(?!\/)/.test(input))) return null;
    return { source: input };
  } catch { return null; }
}

export function ProductDetail({ product }: { product: Product }) {
  const [selected, setSelected] = useState('');
  const [color, setColor] = useState(product.variants[0]?.color ?? '');
  const [active, setActive] = useState(0);
  const [play, setPlay] = useState(false);
  const [reviewPage,setReviewPage]=useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const stock = useStock(product.variants.map((variant) => variant.sku));
  const { addItem } = useBag();
  const variant = product.variants.find((variant) => variant.sku === selected);
  const media = product.images.length ? product.images : [picture(product)];
  const video = videoInfo(product.videoUrl);
  const price = variant?.price ?? (product.variants.length ? Math.min(...product.variants.map((entry) => entry.price)) : null);
  const colors = [...new Set(product.variants.map((entry) => entry.color))];
  const available = (sku: string) => stock.status === 'live' && stock.result[sku] > 0;

  useEffect(() => {
    const request=new AbortController();
    api<Review[]>(`/reviews?productId=${encodeURIComponent(product.id)}&page=${reviewPage}&limit=9`,{signal:request.signal}).then(setReviews).catch(() => undefined);
    return ()=>request.abort();
  }, [product.id,reviewPage]);

  return <>
    <div className="product-detail">
      <div className="product-gallery">
        <div className="detail-image">
          {play && video ? video.embed ? <iframe title={`${product.name} video`} src={video.embed} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /> : <video controls autoPlay playsInline preload="metadata" poster={media[0]} src={video.source} /> :
            <Image key={active} src={media[active]} alt={`${product.name}, view ${active + 1}`} fill sizes="(max-width: 760px) 95vw, 52vw" unoptimized loading={active === 0 ? "eager" : "lazy"} />}
        </div>
        {(media.length > 1 || video) && <div className="gallery-thumbs" aria-label="Product media">
          {media.map((src, index) => <button key={`${src}-${index}`} aria-label={`View photo ${index + 1}`} aria-pressed={!play && active === index} onClick={() => { setPlay(false); setActive(index); }}><Image src={src} alt="" fill sizes="76px" unoptimized /></button>)}
          {video && <button aria-label="Play product video" aria-pressed={play} onClick={() => setPlay(true)}><Play size={22} /></button>}
        </div>}
      </div>
      <div className="detail-content">
        <p className="eyebrow"><span /> {product.category}</p><h1>{product.name}</h1>
        {price !== null && <p className="detail-price">{money(price)}</p>}
        <p className="detail-description">{product.description}</p>
        {colors.length > 0 && <div className="size-heading"><strong>Color</strong><span>{color}</span></div>}
        {colors.length > 1 && <div className="size-group" aria-label="Select color">{colors.map((entry) => <button type="button" className="size-button" aria-pressed={entry === color} key={entry} onClick={() => {setColor(entry); setSelected('');}}>{entry}</button>)}</div>}
        <div className="size-heading"><strong>Select size</strong><Link href="/fit-guide">Size guide</Link></div>
        <div className="size-group" aria-label="Select size">{product.variants.filter((entry) => entry.color === color).map((entry) => <button aria-pressed={selected === entry.sku} key={entry.sku} type="button" className="size-button" disabled={!available(entry.sku)} onClick={() => setSelected(entry.sku)}>{displaySize(entry.size)}</button>)}</div>
        <p className="stock-status" aria-live="polite">{stock.status === 'checking' ? 'Checking sizes…' : stock.status === 'offline' ? 'Stock could not be checked. Reconnect to continue.' : !product.variants.some((entry) => available(entry.sku)) ? 'This style is sold out.' : variant && !available(variant.sku) ? 'That size just sold out.' : ''}</p>
        <button className="button primary wide add-button" type="button" disabled={!variant || !available(variant.sku)} onClick={() => {
          if (!variant || !available(variant.sku)) return;
          addItem({ sku: variant.sku, name: product.name, slug: product.slug, color: variant.color, size: String(variant.size), price: variant.price, img: picture(product), quantity: 1 });
        }}>Add to bag</button>
        <div className="detail-benefits"><span><Truck size={18} /> Cash on delivery</span><span><RotateCcw size={17} /> 7-day size exchange</span><span><Gift size={18} /> Earn Rs 100 on qualifying orders</span></div>
        {product.fitGuide && <details open className="detail-fit"><summary>Fit notes</summary><p>{product.fitGuide}</p></details>}
      </div>
    </div>
    <div className="reviews-block">
      <h2>Customer reviews</h2>
      {reviews.length ? <div className="review-grid">{reviews.map((review) => <article className="review-card" key={review.id}>
        <div className="stars" aria-label={`${review.rating} out of 5 stars`}>{Array.from({length: 5}, (_, at) => <Star key={at} size={17} fill={at < review.rating ? 'currentColor' : 'none'} />)}</div><p>{review.comment}</p><small>{review.customerName || 'Verified purchaser'}</small>
      </article>)}</div> : <p>No reviews on this page.</p>}
      <nav className="filter-group" aria-label="Review pages"><button className="filter" disabled={reviewPage===1} onClick={()=>setReviewPage(reviewPage-1)}>Previous</button><button className="filter" disabled={reviews.length<9} onClick={()=>setReviewPage(reviewPage+1)}>Next</button></nav>
    </div>
  </>;
}
