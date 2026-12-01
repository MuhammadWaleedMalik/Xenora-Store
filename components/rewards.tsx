'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { api, post } from '@/lib/api';
import { money } from '@/lib/catalog';
import { friendly, localDate, type CheckoutOrder } from '@/lib/orders';

export type Customer = { id: string; email: string; name: string };
export type CreditHistory = { available: number; pending: number; entries: Array<{ id: string; kind: string; amount: number; at: string; note?: string }> };

export function AccountForm({ onSignedIn }: { onSignedIn: (customer: Customer) => void }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      onSignedIn(await post<Customer>(register ? '/account/register' : '/account/login', fields));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The request failed. Try again.');
    } finally { setBusy(false); }
  }
  return <form className="fields verify-box" onSubmit={submit}>
    {register && <label>Full name<input name="name" required autoComplete="name" minLength={2} maxLength={100} /></label>}
    <label>Email address<input name="email" type="email" required autoComplete="email" maxLength={180} /></label>
    <label>Password<input name="password" type="password" required autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 10 : 1} maxLength={160} /></label>
    {error && <p role="alert" className="error-box">{error}</p>}
    <div className="form-actions">
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      <button className="button secondary" type="button" disabled={busy} onClick={() => {setRegister(!register);setError('');}}>{register ? 'I already have an account' : 'Create an account'}</button>
    </div>
  </form>;
}

function PageButtons({ page, hasNext, change }: { page: number; hasNext: boolean; change: (page: number) => void }) {
  return <div className="form-actions"><button className="button secondary" onClick={() => change(page - 1)} disabled={page <= 1}>Previous</button> <button className="button secondary" onClick={() => change(page + 1)} disabled={!hasNext}>Next</button></div>;
}

export function RewardsPage() {
  const [customer, setCustomer] = useState<Customer>();
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState<CreditHistory>();
  const [orders, setOrders] = useState<CheckoutOrder[]>([]);
  const [orderPage, setOrderPage] = useState(1);
  const [creditPage, setCreditPage] = useState(1);
  const [problem, setProblem] = useState('');
  useEffect(() => { api<Customer>('/account').then(setCustomer).catch(() => undefined).finally(() => setLoaded(true)); }, []);
  useEffect(() => {
    if (!customer) return;
    const request = new AbortController();
    const options = { signal: request.signal };
    Promise.all([
      api<CreditHistory>(`/rewards?page=${creditPage}&limit=8`, options),
      api<CheckoutOrder[]>(`/account/orders?page=${orderPage}&limit=8`, options),
    ]).then(([credits, purchases]) => { setHistory(credits); setOrders(purchases); setProblem(''); })
      .catch((reason) => { if (!request.signal.aborted) setProblem(reason.message); });
    return () => request.abort();
  }, [customer, orderPage, creditPage]);
  async function signOut() {
    try {
      await post('/account/logout', {});
      setCustomer(undefined);setHistory(undefined);setOrders([]);setCreditPage(1);setOrderPage(1);setProblem('');
    } catch (reason) { setProblem(reason instanceof Error ? reason.message : 'Could not sign out.'); }
  }
  return <section className="narrow content-page">
    <p className="eyebrow"><span /> Xenora account</p><h1>Orders and <em>credits.</em></h1>
    {problem && <p className="error-box" role="alert">{problem}</p>}
    {!loaded ? <p role="status">Loading your account…</p> : !customer ? <>
      <p>Sign in or create an account to keep your orders together and earn credit on eligible purchases.</p>
      <AccountForm onSignedIn={setCustomer} />
    </> : <>
      <p>{customer.name} · {customer.email}</p>
      <button className="button secondary" onClick={signOut}>Sign out</button>
      {history && <div className="panel rewards-panel"><div><span>Available credit</span><strong>{money(history.available)}</strong></div><div><span>Pending credit</span><strong>{money(history.pending)}</strong></div></div>}
      <div className="panel"><h2>Order history</h2>{orders.length ? orders.map((order) =>
        <div className="order-item" key={order.id}><Link href={`/track/${order.trackingToken}`}>{order.orderNumber}</Link><span>{friendly(order.status)} · {money(order.total)}</span></div>) : <p>No orders on this page.</p>}
        <PageButtons page={orderPage} hasNext={orders.length===8} change={setOrderPage} /></div>
      {history && <div className="panel"><h2>Credit history</h2>{history.entries.length ? history.entries.map((entry) =>
        <div className="order-item" key={entry.id}><div><strong>{friendly(entry.kind)}</strong><br /><small>{entry.note || localDate(entry.at)}</small></div><span>{money(entry.amount)}</span></div>) : <p>No credit activity on this page.</p>}
        <PageButtons page={creditPage} hasNext={history.entries.length===8} change={setCreditPage} /></div>}
    </>}
  </section>;
}
