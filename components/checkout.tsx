'use client';

import { Gift, ShoppingBag, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, post } from '@/lib/api';
import { displaySize, money, type Product } from '@/lib/catalog';
import type { CheckoutOrder, Rewards, Shipping } from '@/lib/orders';
import { useStock } from './live-stock';
import { AccountForm, type Customer } from './rewards';
import { useBag, type BagItem } from './store-shell';

function BagEmpty() {
  return <div className="panel empty-bag"><ShoppingBag size={36} strokeWidth={1.2} /><h2>Your bag is empty</h2><Link href="/shop" className="button primary">Shop the collection</Link></div>;
}

function Lines({ items, edit }: { items: BagItem[]; edit?: (sku: string, quantity: number) => void }) {
  return <div className="bag-lines">{items.map((item) => <div className="bag-line" key={item.sku}>
    <Link className="bag-image" href={`/shop/${item.slug}`}><Image src={item.img} fill alt={item.name} unoptimized sizes="80px" /></Link>
    <div><Link className="bag-name" href={`/shop/${item.slug}`}>{item.name}</Link><small>{item.color} / {displaySize(item.size)}</small>
      {edit ? <label className="bag-quantity">Qty <select aria-label={`${item.name} quantity`} value={item.quantity} onChange={(event) => edit(item.sku, Number(event.target.value))}>{Array.from({length: 20}, (_, index) => <option key={index}>{index + 1}</option>)}</select><button type="button" onClick={() => edit(item.sku, 0)}>Remove</button></label> : <small>Qty {item.quantity}</small>}
    </div><strong>{money(item.price * item.quantity)}</strong>
  </div>)}</div>;
}

export function CartPage() {
  const { ready, items, setQuantity } = useBag();
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return <section className="frame flow-page"><h1>Shopping <em>bag.</em></h1>
    {!ready ? <p role="status">Loading your bag…</p> : items.length ? <div className="flow-columns"><section className="panel"><Lines items={items} edit={setQuantity} /></section><aside className="panel totals"><h2>Summary</h2><dl><div><dt>Subtotal</dt><dd>{money(total)}</dd></div></dl><p>Delivery and credits are calculated at checkout.</p><Link className="button primary wide" href="/checkout">Go to checkout</Link></aside></div> : <BagEmpty />}
  </section>;
}

export function Checkout() {
  const { ready, items, clear, updatePrices } = useBag();
  const stock = useStock(items.map((item) => item.sku));
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [account,setAccount] = useState<Customer>();
  const [balance, setBalance] = useState<Rewards>();
  const [verify, setVerify] = useState(false);
  const [useCredit, setUseCredit] = useState(false);
  const [shippingQuote, setShippingQuote] = useState<{city: string; charge: number}>();
  const [quoteError, setQuoteError] = useState('');
  const [quoteRetry, setQuoteRetry] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checkingPrices, setCheckingPrices] = useState(false);
  const request = useRef<{ key: string; id: string }>(undefined);
  const sending = useRef(false);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = shippingQuote?.city === city ? shippingQuote.charge : undefined;
  const discount = useCredit && balance ? Math.max(0, Math.min(balance.available, 100, subtotal, subtotal + (shipping ?? 0) - 1)) : 0;
  const unavailable = stock.status === 'live' ? items.filter((item) => (stock.result[item.sku] || 0) < item.quantity) : [];
  function applyAccount(customer: Customer) {
    setAccount(customer);setEmail(customer.email);setName((current) => current || customer.name);setVerify(false);
    api<Rewards>('/rewards').then(setBalance).catch(() => undefined);
  }
  useEffect(() => { api<Customer>('/account').then(applyAccount).catch(() => undefined); }, []);
  useEffect(() => {
    if (!city.trim()) return;
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setQuoteError('');
      api<Shipping>(`/shipping?city=${encodeURIComponent(city.trim())}`, { signal: controller.signal }).then(({ shipping }) => setShippingQuote({ city, charge: shipping })).catch((reason) => {
        if (!controller.signal.aborted) setQuoteError(reason instanceof Error ? reason.message : 'Could not calculate delivery.');
      });
    }, 180);
    return () => { controller.abort(); window.clearTimeout(delay); };
  }, [city, quoteRetry]);

  async function refreshPrices() {
    setCheckingPrices(true);
    try {
      const products = await Promise.all([...new Set(items.map((line) => line.slug))].map((slug) => api<Product>(`/products/${encodeURIComponent(slug)}`, { cache: 'no-store' })));
      const prices = Object.fromEntries(products.flatMap((product) => product.variants.map((variant) => [variant.sku, variant.price])));
      if (items.some((item) => prices[item.sku] === undefined)) setError('A product is no longer listed. Update your bag to continue.');
      else {
        updatePrices(prices);
        setQuoteRetry((value) => value + 1);
        setError('Prices refreshed. Review your total before placing the order.');
      }
    } catch {
      setError('Could not refresh the bag. Check your connection and try again.');
    } finally { setCheckingPrices(false); }
  }

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || shipping === undefined || unavailable.length || !items.length) return;
    setError('');
    sending.current = true;
    setBusy(true);
    const body = { items: items.map(({sku, quantity, price}) => ({sku, quantity, price})), customer: { name, phone, city: city.trim(), address, ...(email ? { email } : {}) }, useCredit };
    let stored: { key: string; id: string } | undefined;
    try { stored = JSON.parse(sessionStorage.getItem('xenora-checkout') || 'null') || undefined; } catch {}
    try {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(body)));
      const key = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
      if (request.current?.key !== key) request.current = stored?.key === key ? stored : { key, id: crypto.randomUUID() };
      const item = request.current;
      sessionStorage.setItem('xenora-checkout', JSON.stringify(item));
      const order = await post<CheckoutOrder>('/checkout', { ...body, requestId: item.id, expectedTotal: subtotal + shipping - discount });
      if (!order.trackingToken) throw new Error('Could not open tracking. Try again to recover this order.');
      sessionStorage.removeItem('xenora-checkout');
      sessionStorage.setItem('xenora-last-order', order.trackingToken);
      if (order.confirmationToken) sessionStorage.setItem(`xenora-demo-confirm-${order.trackingToken}`, order.confirmationToken);
      clear();
      router.replace(`/track/${encodeURIComponent(order.trackingToken)}`);
    } catch (reason) {
      sending.current = false;
      setBusy(false);
      setError(reason instanceof Error ? reason.message : 'Could not place this order. Please try again.');
    }
  }

  if (!ready) return <section className="frame flow-page"><h1>Checkout</h1><p role="status">Loading your bag…</p></section>;
  return <section className="frame flow-page"><nav className="crumb" aria-label="Breadcrumb"><Link href="/cart">Shopping bag</Link><span>/</span><span aria-current="page">Checkout</span></nav><h1>Checkout</h1>
    {items.length ? <div className="flow-columns"><div className="panel">
      <h2>Delivery details</h2>
      <form id="checkout-form" className="fields" onSubmit={checkout}>
        <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} autoComplete="name" /></label>
        <label>Mobile number<input value={phone} onChange={(event) => setPhone(event.target.value)} required type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" /></label>
        <label>City<input value={city} onChange={(event) => setCity(event.target.value)} required maxLength={80} autoComplete="address-level2" /></label>
        <label>Delivery address<textarea value={address} onChange={(event) => setAddress(event.target.value)} required rows={3} maxLength={500} autoComplete="street-address" /></label>
        <label>Email for order updates<input required readOnly={!!account} value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" /></label>
      </form>
      <div className="payment-option"><Truck size={24} /><div><strong>Cash on delivery</strong><p>Pay the final amount when your pair arrives.</p></div></div>
      <div className="checkout-rewards"><Gift size={21} /><div>
        <strong>Xenora purchase credit</strong>
        {!account && <p>Sign in before placing your order to earn credit and keep it in your order history.</p>}
        {balance ? <label className="checkbox"><input type="checkbox" checked={useCredit} disabled={balance.available <= 0} onChange={(event) => setUseCredit(event.target.checked)} /> Apply up to Rs 100 ({money(balance.available)} available)</label> :
          <button type="button" className="thin-link" onClick={() => setVerify((value) => !value)}>{verify ? 'Close verification' : 'Sign in or create an account to use credit'}</button>}
      </div></div>
      {verify && !balance && <AccountForm onSignedIn={applyAccount} />}
    </div><aside className="panel totals"><h2>Order summary</h2><Lines items={items} /><dl>
      <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div><div><dt>Delivery</dt><dd>{shipping === undefined ? city.trim() ? 'Calculating…' : 'Enter your city' : money(shipping)}</dd></div>
      {discount > 0 && <div><dt>Credit discount</dt><dd>−{money(discount)}</dd></div>}
      <div className="total-line"><dt>Cash due</dt><dd>{shipping === undefined ? '—' : money(subtotal + shipping - discount)}</dd></div>
      </dl>
      {quoteError && <div className="error-box" role="alert">{quoteError} <button className="thin-link" type="button" onClick={() => setQuoteRetry((value) => value + 1)}>Retry delivery quote</button></div>}
      {unavailable.length > 0 && <p className="error-box" role="alert">Unavailable quantity for {unavailable.map((line) => `${line.name}, ${displaySize(line.size)}`).join('; ')}. <Link href="/cart">Update your bag</Link>.</p>}
      {error && <div className="error-box" role="alert">{error} <button type="button" className="thin-link" disabled={checkingPrices || busy} onClick={refreshPrices}>{checkingPrices ? 'Refreshing…' : 'Refresh bag prices'}</button></div>}
      <button type="submit" form="checkout-form" className="button primary wide" disabled={busy || shipping === undefined || Boolean(unavailable.length)}>{busy ? 'Placing your order…' : 'Place COD order'}</button>
      <p className="checkout-note">Request an eligible size exchange within seven days of delivery. <Link href="/fit-guide">Size exchange details</Link></p>
    </aside></div> : <BagEmpty />}
  </section>;
}
