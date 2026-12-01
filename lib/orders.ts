import type { components } from '@/api/schema';

type Schemas = components['schemas'];

export type CheckoutOrder = Schemas['CheckoutOrder'];
export type ConfirmationPreview = Schemas['ConfirmationPreview'];
export type TrackedOrder = Schemas['TrackedOrder'];
export type Rewards = Schemas['Rewards'];
export type Shipping = Schemas['Shipping'];

export const friendly = (value: string) => value.replace(/[_.-]+/g, ' ').replace(/^./, (first) => first.toUpperCase());
export const localDate = (value: string) => new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
