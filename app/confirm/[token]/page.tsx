import { Confirm } from '@/components/tracking';
export const metadata = { title: 'Confirm your order', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default async function Page({ params }: {params: Promise<{token: string}>}) {
  return <Confirm token={(await params).token} />;
}
