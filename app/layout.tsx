import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';
import { StoreShell } from '@/components/store-shell';

export const metadata: Metadata = {
  title: { default: 'Xenora — Find your footing', template: '%s | Xenora' },
  description: 'Considered women’s footwear for everyday movement. Find your fit and order cash on delivery across Pakistan.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-PK">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <StoreShell>{children}</StoreShell>
      </body>
    </html>
  );
}
