import type { MetadataRoute } from 'next';
import { isSeoIndexingEnabled } from '../lib/seoIndexing';
import { SELLOX_CANONICAL_ORIGIN } from '../lib/seoMetadata';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  if (!isSeoIndexingEnabled()) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/me', '/inbox', '/deals', '/login', '/sell$', '/account'],
    },
    sitemap: `${SELLOX_CANONICAL_ORIGIN}/sitemap.xml`,
  };
}
