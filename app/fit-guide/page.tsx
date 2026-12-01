import Link from 'next/link';
import { fitSizes } from '@/lib/catalog';

export const metadata = { title: 'Fit guide' };

export default function FitGuide() {
  return <section className="narrow content-page">
    <p className="eyebrow"><span /> Fit guide</p><h1>Find the right <em>fit.</em></h1>
    <p>Stand with your heel against a wall. Measure to your longest toe, then repeat for your other foot. Use the longer measurement as a starting point and check the fit notes on your chosen shoe.</p>
    <table className="fit-table"><thead><tr><th>EU size</th><th>Approximate foot length</th></tr></thead><tbody>{fitSizes.map(({ size, cm }) => <tr key={size}><td>{size}</td><td>{cm} cm</td></tr>)}</tbody></table>
    <p>Request a size exchange within seven days of delivery for eligible unworn pairs. Start from your order tracking page.</p>
    <Link className="button primary" href="/shop">Shop footwear</Link>
  </section>;
}
