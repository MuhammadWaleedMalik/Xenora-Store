export type Rewards = { available: number; pending: number };
export type TimelineEntry = { id: string; action: string; at: string; actor?: string; note?: string };
export type OrderLine = { sku: string; name?: string; color?: string; size?: string | number; quantity: number; price?: number; unitPrice?: number };
export type Order = {
  id: string; orderNumber: string; status: string; trackingToken?: string; confirmationToken?: string;
  subtotal: number; shipping: number; discount: number; total: number; expiresAt?: string;
  items: OrderLine[]; tracking?: string; timeline?: TimelineEntry[]; trackingNumber?: string; trackingUrl?: string;
  shipment?: { trackingNumber?: string; trackingUrl?: string; courier?: string };
};

export const friendly = (value: string) => value.replace(/[_.-]+/g, ' ').replace(/^./, (first) => first.toUpperCase());
export const localDate = (value: string) => new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
