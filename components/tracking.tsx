'use client';

import { Check, CircleCheck, Clock, Package, Star, Truck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { api, post } from '@/lib/api';
import { displaySize, money } from '@/lib/catalog';
import { friendly, localDate, type CheckoutOrder, type ConfirmationPreview, type TrackedOrder } from '@/lib/orders';

export function TrackLookup() {
  const [saved, setSaved] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  useEffect(() => { setSaved(sessionStorage.getItem('xenora-last-order') || ''); }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = link.trim().match(/(?:^|\/track\/)([A-Za-z0-9_-]{30,100})\/?$/)?.[1];
    if (token) router.push(`/track/${token}`);
    else setError('Enter the secure tracking link from your order message.');
  }
  return <section className="narrow content-page"><p className="eyebrow"><span /> Order tracking</p><h1>Where’s my <em>pair?</em></h1><p>Use the secure tracking link from your order confirmation or delivery message.</p>
    {saved && <Link className="button primary" href={`/track/${encodeURIComponent(saved)}`}>View your latest order</Link>}
    <form className="fields verify-box" onSubmit={submit}><label>Tracking link<input value={link} onChange={(event) => setLink(event.target.value)} required /></label>{error && <p role="alert" className="error-box">{error}</p>}<button className="button secondary" type="submit">Open tracking</button></form>
  </section>;
}

export function Confirm({ token }: { token: string }) {
  const [order, setOrder] = useState<ConfirmationPreview>();
  const [orderLink, setOrderLink] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const path = `/confirm/${encodeURIComponent(token)}`;
  useEffect(() => { api<ConfirmationPreview>(path, { cache: 'no-store' }).then(setOrder).catch((error) => setProblem(error.message)); }, [path]);
  async function confirm() {
    setBusy(true); setProblem('');
    try {
      const next = await post<CheckoutOrder>(path, {});
      setOrder(next);
      if (next.trackingToken) setOrderLink(next.trackingToken);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Could not confirm the order.'); }
    finally { setBusy(false); }
  }
  return <section className="narrow content-page"><p className="eyebrow"><span /> Cash on delivery</p><h1>Confirm your <em>order.</em></h1>
    {problem && <p className="error-box" role="alert">{problem}</p>}
    {!order && !problem && <p role="status">Loading your order…</p>}
    {order && <div className="panel">
      <p>Order <strong>{order.orderNumber}</strong> · {money(order.total)} cash due</p>
      {order.status === 'awaiting_confirmation' ? <><p>Confirm that you’d like us to prepare this order. You’ll pay when it arrives.</p><button className="button primary" type="button" disabled={busy} onClick={confirm}>{busy ? 'Confirming…' : 'Confirm COD order'}</button></> :
        <div className="notice"><CircleCheck size={19} /> {friendly(order.status)}</div>}
      {orderLink && <Link href={`/track/${encodeURIComponent(orderLink)}`} className="button secondary">Track your order</Link>}
    </div>}
  </section>;
}

function FollowUp({ order, token }: { order: TrackedOrder; token: string }) {
  const [sku, setSku] = useState(order.items[0]?.sku ?? '');
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState<{kind: 'error' | 'ok'; text: string}>();
  const [waiting, setWaiting] = useState(false);
  async function send(event: FormEvent<HTMLFormElement>, type: 'review' | 'exchange') {
    event.preventDefault();
    if (waiting) return;
    setWaiting(true);
    setMessage(undefined);
    try {
      if (type === 'review') await post('/reviews', { trackingToken: token, sku, rating, comment });
      else await post(`/track/${encodeURIComponent(token)}`, { action: 'exchange', sku, note, quantity: 1 });
      setMessage({ kind: 'ok', text: type === 'review' ? 'Review submitted for moderation.' : 'Exchange requested. Xenora will contact you about your replacement.' });
    } catch (error) { setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Could not send your request.' }); }
    finally { setWaiting(false); }
  }
  return <div className="tracking-followup">
    <label className="fields">Choose a pair<select value={sku} onChange={(event) => setSku(event.target.value)}>{order.items.map((line) => <option value={line.sku} key={line.sku}>{line.name || line.sku}{line.size ? ` / ${displaySize(line.size)}` : ''}</option>)}</select></label>
    <details className="detail-fit"><summary>Request a size exchange</summary><form className="fields" onSubmit={(event) => send(event, 'exchange')}><label>Which size would you like instead?<textarea required value={note} rows={2} maxLength={500} onChange={(event) => setNote(event.target.value)} /></label><button className="button secondary" disabled={waiting}>Request exchange</button></form></details>
    <details className="detail-fit"><summary>Write a verified review</summary><form className="fields" onSubmit={(event) => send(event, 'review')}><label>Rating<select value={rating} onChange={(event) => setRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map((number) => <option key={number} value={number}>{number} out of 5</option>)}</select></label><label>Review<textarea required value={comment} rows={3} maxLength={1000} onChange={(event) => setComment(event.target.value)} /></label><button className="button secondary" disabled={waiting}><Star size={17} /> Submit review</button></form></details>
    {message && <p role={message.kind === 'error' ? 'alert' : 'status'} className={message.kind === 'error' ? 'error-box' : 'notice'}>{message.text}</p>}
  </div>;
}

export function Tracking({ token }: { token: string }) {
  const [order, setOrder] = useState<TrackedOrder>();
  const [problem, setProblem] = useState('');
  const [confirm, setConfirm] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const next = await api<TrackedOrder>(`/track/${encodeURIComponent(token)}`, { cache: 'no-store', signal: controller.signal });
        setProblem('');
        setOrder(next);
        sessionStorage.setItem('xenora-last-order', token);
        setConfirm(sessionStorage.getItem(`xenora-demo-confirm-${token}`) || '');
      } catch (error) {
        if (!controller.signal.aborted) setProblem(error instanceof Error ? error.message : 'Could not load the order.');
      }
    }
    void load();
    const timer = window.setInterval(load, 25000);
    window.addEventListener('focus', load);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, [token, retry]);

  return <section className="narrow content-page order-page">
    <p className="eyebrow"><span /> Order tracking</p><h1>Your <em>order.</em></h1>
    {problem && <p className="error-box" role="alert">{problem} <button className="thin-link" onClick={() => setRetry((value) => value + 1)}>Retry</button></p>}
    {!order && !problem && <p role="status">Loading your order…</p>}
    {order && <>
      <div className="panel confirmation-card"><div className="confirmation-icon">{order.status === 'awaiting_confirmation' ? <Clock size={27} /> : <Package size={26} />}</div><div><p className="order-number">{order.orderNumber}</p><h2>{friendly(order.status)}</h2><p>{order.status === 'awaiting_confirmation' ? 'Open the confirmation link in your email so we can prepare your pair.' : 'Follow the latest updates below.'}</p>
        {order.status === 'awaiting_confirmation' && order.expiresAt && <p className="muted">Stock held until {localDate(order.expiresAt)}</p>}
        {order.status === 'awaiting_confirmation' && confirm && <Link className="button secondary" href={`/confirm/${encodeURIComponent(confirm)}`}>Open demo confirmation</Link>}</div></div>
      <div className="panel order-summary"><h2>Order summary</h2>
        {order.items.map((line) => <div className="order-item" key={line.sku}><strong>{line.name || line.sku}{line.size ? ` / ${displaySize(line.size)}` : ''}</strong><span>Qty {line.quantity}</span></div>)}
        <div className="order-item total-line"><strong>Cash on delivery</strong><strong>{money(order.total)}</strong></div>
        {order.discount > 0 && <p className="muted">Includes {money(order.discount)} in Xenora credit.</p>}
        {order.tracking && <p className="notice"><Truck size={18} /> Tracking {order.tracking}</p>}
      </div>
      <div className="panel"><h2>Timeline</h2><ol className="timeline">{[...(order.timeline || [])].reverse().map((entry) => <li key={entry.id}><span><Check size={15} /></span><div><strong>{friendly(entry.action)}</strong><small>{localDate(entry.at)}</small></div></li>)}</ol></div>
      {order.returns.length > 0 && <div className="panel"><h2>Returns and exchanges</h2>{order.returns.map((entry) => <div className="order-item" key={entry.id}><strong>{entry.kind === 'exchange' ? 'Size exchange' : 'Returned to shop'}</strong><span>{friendly(entry.status)}</span></div>)}</div>}
      {order.status === 'delivered' && <div className="panel"><h2>After delivery</h2><FollowUp order={order} token={token} /></div>}
    </>}
  </section>;
}
