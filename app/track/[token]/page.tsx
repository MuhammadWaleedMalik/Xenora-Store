import { Tracking } from '@/components/tracking';
export const metadata = { title: 'Order tracking', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default async function Page({ params }: {params: Promise<{token: string}>}) {
  return <Tracking token={(await params).token} />;
}
