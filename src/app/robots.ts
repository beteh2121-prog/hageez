import type { MetadataRoute } from 'next';
import { normalizeSiteUrl } from '@/lib/utils/buildSeoMetadata';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = normalizeSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/cart', '/login', '/signup'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
