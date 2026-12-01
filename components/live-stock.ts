'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { components } from '@/api/schema';

export function useStock(skus: string[]) {
  const key = [...new Set(skus)].sort().join(',');
  const [snapshot, setSnapshot] = useState<{ key: string; result: Record<string, number>; status: 'live' | 'offline' }>();
  useEffect(() => {
    if (!key) return;
    const stop = new AbortController();
    let active = false;
    let queued = false;
    async function update() {
      if (active) { queued = true; return; }
      if (stop.signal.aborted) return;
      active = true;
      try {
        const requested = key.split(',');
        const batches = Array.from({ length: Math.ceil(requested.length / 100) }, (_, index) => requested.slice(index * 100, (index + 1) * 100));
        const entries = (await Promise.all(batches.map((batch) => api<components['schemas']['Availability'][]>(`/availability?skus=${encodeURIComponent(batch.join(','))}`, { cache: 'no-store', signal: stop.signal })))).flat();
        if (!stop.signal.aborted) setSnapshot({ key, status: 'live', result: Object.fromEntries(entries.map((line) => [line.sku, Number(line.available)])) });
      } catch {
        if (!stop.signal.aborted) setSnapshot((last) => ({ key, status: 'offline', result: last?.key === key ? last.result : {} }));
      } finally {
        active = false;
        if (queued) { queued = false; void update(); }
      }
    }
    void update();
    const stream = new EventSource('/api/stock/stream');
    stream.onmessage = update;
    stream.onopen = update;
    stream.addEventListener('stock', update);
    stream.addEventListener('stock.changed', update);
    const poll = window.setInterval(update, 20000);
    window.addEventListener('focus', update);
    window.addEventListener('online', update);
    return () => {
      stop.abort();
      stream.close();
      window.clearInterval(poll);
      window.removeEventListener('focus', update);
      window.removeEventListener('online', update);
    };
  }, [key]);
  return snapshot?.key === key ? snapshot : { status: 'checking' as const, result: {} as Record<string, number> };
}
