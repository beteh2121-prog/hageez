import { headers } from 'next/headers';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { getAllSettings, getPublishedPages } from '@/lib/supabase/settings';
import { getExtraSections } from '@/lib/supabase/catalog';

export const revalidate = 300; // re-fetch settings every 5 minutes

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  // These temporary header-selected modes isolate the shared storefront shell.
  // They do not expose data and leave all normal requests on the standard layout.
  const diagnostic = headers().get('x-storefront-render-diagnostic');
  if (diagnostic === 'bare') return <>{children}</>;

  const [settings, extraPages, extraSections] = await Promise.all([
    getAllSettings(),
    getPublishedPages(),
    getExtraSections(),
  ]);

  if (diagnostic === 'data') return <main>{children}</main>;

  if (diagnostic === 'navbar') {
    return (
      <>
        <Navbar siteSettings={settings.site} extraPages={extraPages} extraSections={extraSections} />
        <main className="flex min-h-screen flex-col pt-16">{children}</main>
      </>
    );
  }

  if (diagnostic === 'footer') {
    return (
      <>
        <main className="flex min-h-screen flex-col pt-16">{children}</main>
        <Footer
          siteSettings={settings.site}
          footerSettings={settings.footer}
          extraPages={extraPages}
          extraSections={extraSections}
        />
      </>
    );
  }

  return (
    <>
      <Navbar siteSettings={settings.site} extraPages={extraPages} extraSections={extraSections} />
      <main className="flex min-h-screen flex-col pt-16">{children}</main>
      <Footer
        siteSettings={settings.site}
        footerSettings={settings.footer}
        extraPages={extraPages}
        extraSections={extraSections}
      />
    </>
  );
}
