import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import QueryProvider from '@/providers/QueryProvider';
import CurrencyProvider from '@/providers/CurrencyProvider';
import './globals.css';

export const metadata: Metadata = {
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
