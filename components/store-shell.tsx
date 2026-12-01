'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Instagram, Menu, Minus, Plus, Search, ShoppingBag, Truck, UserRound, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ApiError, api, post } from '@/lib/api';
import { displaySize, money } from '@/lib/catalog';

export type BagItem = { sku: string; slug: string; name: string; color: string; size: string; price: number; img: string; quantity: number };
const BAG_KEY = 'xenora-bag-v1';
const CART_KEY = 'xenora-cart-id-v1';
const BagContext = createContext<{
  items: BagItem[];
  ready: boolean;
  addItem: (item: BagItem) => void;
  setQuantity: (sku: string, quantity: number) => void;
  clear: () => void;
  updatePrices: (prices: Record<string, number>) => void;
} | null>(null);

export function useBag() {
  const bag = useContext(BagContext);
  if (!bag) throw new Error('Missing bag provider');
  return bag;
}

function readBag(): BagItem[] {
  try { return JSON.parse(localStorage.getItem(BAG_KEY) || '[]'); } catch { return []; }
}

function BagContents({ items, setQuantity, close }: { items: BagItem[]; setQuantity: (sku: string, quantity: number) => void; close: () => void }) {
  if (!items.length) return <div className="empty-bag"><ShoppingBag size={38} strokeWidth={1.2} /><h3>Your bag is empty</h3><p>Find a pair to make yours.</p><Link href="/shop" className="button primary" onClick={close}>Shop the collection</Link></div>;
  return <>
    <div className="bag-lines">
      {items.map((item) => <div className="bag-line" key={item.sku}>
        <Link href={`/shop/${item.slug}`} className="bag-image" onClick={close}><Image src={item.img} alt={item.name} fill sizes="80px" unoptimized /></Link>
        <div><Link className="bag-name" href={`/shop/${item.slug}`} onClick={close}>{item.name}</Link><small>{item.color} / {displaySize(item.size)}</small>
          <div className="stepper"><button type="button" onClick={() => setQuantity(item.sku, item.quantity - 1)} aria-label={`Decrease ${item.name} quantity`}><Minus size={14} /></button><span>{item.quantity}</span><button type="button" onClick={() => setQuantity(item.sku, item.quantity + 1)} aria-label={`Increase ${item.name} quantity`}><Plus size={14} /></button></div>
        </div><strong>{money(item.price * item.quantity)}</strong>
      </div>)}
    </div>
    <div className="drawer-total"><div><span>Subtotal</span><strong>{money(items.reduce((sum, line) => sum + line.price * line.quantity, 0))}</strong></div><p>Delivery and credits are calculated at checkout.</p><Link className="button primary wide" href="/checkout" onClick={close}>Go to checkout</Link><Link className="button secondary wide" href="/cart" onClick={close}>View bag</Link></div>
  </>;
}

export function StoreShell({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const sync = useRef(Promise.resolve());
  const count = items.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    setItems(readBag());
    setReady(true);
    const update = (event: StorageEvent) => { if (event.key === BAG_KEY) setItems(readBag()); };
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const payload = JSON.stringify(items);
    if (localStorage.getItem(BAG_KEY) === payload) return;
    localStorage.setItem(BAG_KEY, payload);
    const lines = items.map(({ sku, quantity }) => ({ sku, quantity }));
    sync.current = sync.current.then(async () => {
      const id = localStorage.getItem(CART_KEY);
      if (id) {
        try {
          await api(`/cart/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ items: lines }) });
          return;
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 404) return;
          localStorage.removeItem(CART_KEY);
        }
      }
      if (!lines.length) return;
      const cart = await post<{id: string}>('/cart', { items: lines });
      if (cart.id) localStorage.setItem(CART_KEY, cart.id);
    }).catch(() => undefined);
  }, [items, ready]);

  useEffect(() => {
    const dialog = drawer.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  function setQuantity(sku: string, quantity: number) {
    setItems((current) => quantity <= 0 ? current.filter((item) => item.sku !== sku) :
      current.map((item) => item.sku === sku ? { ...item, quantity: Math.min(quantity, 20) } : item));
  }
  function addItem(item: BagItem) {
    setItems((current) => current.some((line) => line.sku === item.sku) ?
      current.map((line) => line.sku === item.sku ? { ...item, quantity: Math.min(line.quantity + item.quantity, 20) } : line) :
      [...current, item]);
    setOpen(true);
  }

  return <BagContext.Provider value={{ items, ready, addItem, setQuantity, clear: () => setItems([]), updatePrices: (prices) => setItems((current) => current.map((item) => prices[item.sku] === undefined ? item : { ...item, price: prices[item.sku] })) }}>
    <div className="announcement"><Truck size={15} strokeWidth={1.8} /> Cash on delivery across Pakistan</div>
    <header className="site-header">
      <div className="frame header-inner">
        <button type="button" className="icon-button menu-toggle" aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={23} /> : <Menu size={23} />}</button>
        <Link href="/" className="wordmark" aria-label="Xenora home" onClick={() => setMenu(false)}>xenora<span>.</span></Link>
        <nav aria-label="Main navigation" className={menu ? 'site-nav is-open' : 'site-nav'}>
          <Link href="/shop" onClick={() => setMenu(false)}>Shop</Link>
          <Link href="/fit-guide" onClick={() => setMenu(false)}>Fit guide</Link>
          <Link href="/track" onClick={() => setMenu(false)}>Track order</Link>
          <Link className="mobile-rewards" href="/account" onClick={() => setMenu(false)}>My account</Link>
        </nav>
        <div className="header-actions">
          <Link href="/shop?search=1" prefetch={false} className="icon-button" aria-label="Search footwear"><Search size={22} /></Link>
          <Link href="/account" className="icon-button rewards-link" aria-label="My account"><UserRound size={22} /></Link>
          <button type="button" className="icon-button cart-icon" aria-label={count ? `Open bag, ${count} items` : 'Open bag'} onClick={() => setOpen(true)}><ShoppingBag size={21} />{count > 0 && <span>{count}</span>}</button>
        </div>
      </div>
    </header>
    <main id="main">{children}</main>
    <footer className="site-footer"><div className="frame footer-inner">
      <div><Link href="/" className="wordmark" aria-label="Xenora home">xenora<span>.</span></Link><p>Women’s footwear for everyday movement.</p></div>
      <nav aria-label="Footer"><Link href="/shop">Shop</Link><Link href="/fit-guide">Fit guide</Link><Link href="/track">Track order</Link><Link href="/account">My account</Link></nav>
      <span className="footer-label"><Instagram size={16} aria-hidden="true" /> Xenora</span>
    </div></footer>
    <dialog ref={drawer} className="bag-drawer" aria-label="Shopping bag" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div className="drawer-inner">
        <div className="drawer-header"><h2>Shopping bag <small>({count})</small></h2><button className="icon-button" type="button" aria-label="Close bag" onClick={() => setOpen(false)}><X size={24} /></button></div>
        <BagContents items={items} setQuantity={setQuantity} close={() => setOpen(false)} />
      </div>
    </dialog>
  </BagContext.Provider>;
}
