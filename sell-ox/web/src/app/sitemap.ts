import type { MetadataRoute } from 'next';
import { z } from 'zod';
import { ssrHeaders } from '../lib/ssrHeaders';
import { isSeoIndexingEnabled, seoApiBaseUrl } from '../lib/seoIndexing';
import { buildCanonicalListingUrl, SELLOX_CANONICAL_ORIGIN } from '../lib/seoMetadata';

export const dynamic = 'force-dynamic';

const MAX_SEARCH_PAGES = 100;
const STATIC_PATHS = [
  '/',
  '/explore',
  '/developers',
  '/legal/privacy',
  '/legal/terms',
  '/legal/prohibited-items',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isSeoIndexingEnabled()) {
    return [];
  }
  const pages = STATIC_PATHS.map((path) => ({ url: `${SELLOX_CANONICAL_ORIGIN}${path}` }));
  try {
    return [...pages, ...(await cachedLivePages())];
  } catch (err) {
    console.error('sitemap: live pages unavailable', err);
    return pages;
  }
}

// The API rate-limits anonymous search, so crawlers must not trigger a walk each time.
const CACHE_MS = 60 * 60 * 1000;
let cached: { readonly at: number; readonly pages: MetadataRoute.Sitemap } | undefined;

async function cachedLivePages(): Promise<MetadataRoute.Sitemap> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.pages;
  try {
    cached = { at: Date.now(), pages: await liveListingAndSellerPages() };
  } catch (err) {
    if (!cached) throw err;
  }
  return cached.pages;
}

const searchPageSchema = z.object({
  data: z.array(z.object({ id: z.string(), seller: z.object({ id: z.string() }) })),
  meta: z.object({ nextCursor: z.string().nullish() }),
});

/** Walks the search cursor. Reads the live API only; offline fixtures must never be listed. */
async function liveListingAndSellerPages(): Promise<MetadataRoute.Sitemap> {
  const listings = new Set<string>();
  const sellers = new Set<string>();
  let cursor: string | null | undefined;
  for (let page = 0; page < MAX_SEARCH_PAGES; page += 1) {
    const url = new URL('/v1/search', seoApiBaseUrl());
    url.searchParams.set('mode', 'all');
    url.searchParams.set('sort', 'newest');
    url.searchParams.set('limit', '50');
    if (cursor) url.searchParams.set('cursor', cursor);
    const response = await fetch(url, { cache: 'no-store', headers: ssrHeaders() });
    if (!response.ok) throw new Error(`search returned HTTP ${response.status}`);
    const body = searchPageSchema.parse(await response.json());
    for (const item of body.data) {
      listings.add(buildCanonicalListingUrl(item.id));
      sellers.add(`${SELLOX_CANONICAL_ORIGIN}/seller/${encodeURIComponent(item.seller.id)}`);
    }
    cursor = body.meta.nextCursor;
    if (!cursor) break;
  }
  return [...listings, ...sellers].map((url) => ({ url }));
}
