import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { normalizeSiteUrl } from '@/lib/utils/buildSeoMetadata';
import { Toaster } from 'sonner';
import QueryProvider from '@/providers/QueryProvider';
import CurrencyProvider from '@/providers/CurrencyProvider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(normalizeSiteUrl()),
  title: {
    template: '%s | Ethiopian Orthodox Heritage',
    default: 'Ethiopian Orthodox Heritage',
  },
  description: 'Ethiopian Orthodox faith, culture, and crafts.',
  openGraph: {
    type: 'website',
    siteName: 'Ethiopian Orthodox Heritage',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Temporary production isolation hook. It only removes client providers for
  // requests carrying this diagnostic header; normal visitors are unchanged.
  if (headers().get('x-root-render-diagnostic') === 'bare') {
    return (
      <html lang="en">
        <body className="bg-cream font-sans text-charcoal">{children}</body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="bg-cream font-sans text-charcoal">
        <QueryProvider>
          <CurrencyProvider>
            <Toaster position="top-right" richColors />
            {children}
          </CurrencyProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
