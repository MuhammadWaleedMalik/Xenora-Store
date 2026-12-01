'use client';

import { Gift } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { api, post } from '@/lib/api';
import { money } from '@/lib/catalog';
import type { Rewards } from '@/lib/orders';

export function PhoneVerification({ onVerified }: { onVerified: (balance: Rewards, phone: string) => void }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [demoCode, setDemoCode] = useState('');
  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      if (!sent) {
        const response = await post<{ code?: string }>('/rewards/otp', { phone });
        setSent(true);
        setDemoCode(response.code || '');
      } else {
        await post('/rewards/verify', { phone, code });
        const balance = await api<Rewards>('/rewards');
        onVerified(balance, phone);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Something went wrong. Try again.'); }
    finally { setBusy(false); }
  }
  return <form className="fields verify-box" onSubmit={verify}>
    <label>Mobile number<input required type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" value={phone} readOnly={sent} onChange={(event) => setPhone(event.target.value)} /></label>
    {sent && <label>Verification code<input required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} /></label>}
    {demoCode && <p className="notice">Demo verification code <strong>{demoCode}</strong></p>}
    {error && <p role="alert" className="error-box">{error}</p>}
    <div className="form-actions"><button className="button primary" disabled={busy} type="submit">{busy ? 'Please wait…' : sent ? 'Verify number' : 'Send code'}</button>
    {sent && <button className="button secondary" type="button" disabled={busy} onClick={() => {setSent(false); setCode(''); setDemoCode(''); setError('');}}>Change number</button>}</div>
  </form>;
}

export function RewardsPage() {
  const [balance, setBalance] = useState<Rewards>();
  useEffect(() => { api<Rewards>('/rewards').then(setBalance).catch(() => undefined); }, []);
  return <section className="narrow content-page">
    <p className="eyebrow"><span /> Xenora rewards</p><h1>Your next <em>pair.</em></h1>
    <p>Earn Rs 100 on each qualifying cash-on-delivery order. The credit becomes available after the seven-day exchange window and any open case is resolved.</p>
    {balance ? <div className="panel rewards-panel"><Gift size={25} /><div><span>Available credit</span><strong>{money(balance.available)}</strong></div><div><span>Pending credit</span><strong>{money(balance.pending)}</strong></div></div>
      : <PhoneVerification onVerified={setBalance} />}
    <p>Apply up to Rs 100 to merchandise on a later order.</p><Link className="button secondary" href="/shop">Browse the collection</Link>
  </section>;
}
