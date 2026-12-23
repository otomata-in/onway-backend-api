import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ssrHeaders } from '../../../lib/ssrHeaders';
import { seoApiBaseUrl } from '../../../lib/seoIndexing';
import { SELLOX_CANONICAL_ORIGIN } from '../../../lib/seoMetadata';

export async function generateMetadata({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const path = `/seller/${encodeURIComponent(id)}`;
  let name: string | undefined;
  let place: string | undefined;
  try {
    const response = await fetch(
      `${seoApiBaseUrl()}/v1/users/${encodeURIComponent(id)}`,
      { cache: 'no-store', headers: ssrHeaders() },
    );
    if (response.ok) {
      const { data } = (await response.json()) as {
        data?: { displayName?: string; district?: string | null };
      };
      name = data?.displayName;
      place = data?.district ?? undefined;
    }
  } catch {
    // The page itself reports load errors.
  }
  if (!name) {
    return { title: 'Seller profile | Sell-Ox', robots: { index: false } };
  }
  const title = `${name}${place ? `, ${place}` : ''} — seller on Sell-Ox`;
  const description = `Listings and reviews for ${name}${place ? ` in ${place}` : ''} on Sell-Ox.`;
  return {
    title,
    description,
    alternates: { canonical: `${SELLOX_CANONICAL_ORIGIN}${path}` },
    openGraph: { title, description, url: `${SELLOX_CANONICAL_ORIGIN}${path}`, siteName: 'Sell-Ox' },
  };
}

export default function SellerLayout({ children }: { readonly children: ReactNode }) {
  return children;
}
