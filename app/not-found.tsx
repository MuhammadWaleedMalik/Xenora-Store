import Link from 'next/link';

export default function NotFound() {
  return <section className="narrow content-page"><p className="eyebrow"><span /> Xenora</p><h1>Page unavailable</h1><p>Find your next pair in the collection.</p><Link href="/shop" className="button primary">Shop the collection</Link></section>;
}
