import {
  AVAILABLE_WEB_LOCALES,
  DEFAULT_WEB_LOCALE,
  PRIMARY_WEB_LOCALES,
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
  getRegionalLabel,
  getRegionalLocaleCatalog,
  isAvailableWebLocale,
  isSupportedWebLocale,
  normalizeAvailableWebLocale,
  normalizeWebLocale,
  type AvailableWebLocale,
  type PrimaryWebLocale,
  type RegionalLocaleCatalog,
  type RegionalUiLabelKey,
  type SupportedWebLocale,
  type WebLocaleMetadata,
} from '@sellox/config/i18n';
import type { ModeKey, PublicListingDto } from '@sellox/contracts';
import type { Metadata } from 'next';
import { assertZeroPiiPublicListing } from './webApiClient';

export {
  AVAILABLE_WEB_LOCALES,
  DEFAULT_WEB_LOCALE,
  PRIMARY_WEB_LOCALES,
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
  getRegionalLabel,
  getRegionalLocaleCatalog,
  isAvailableWebLocale,
  isSupportedWebLocale,
  normalizeAvailableWebLocale,
  normalizeWebLocale,
  type AvailableWebLocale,
  type PrimaryWebLocale,
  type RegionalLocaleCatalog,
  type RegionalUiLabelKey,
  type SupportedWebLocale,
  type WebLocaleMetadata,
};

export const SELLOX_CANONICAL_ORIGIN = 'https://onwaymarket.in' as const;
export const SELLOX_APP_SCHEME = 'sellox' as const;

/**
 * Generates the canonical HTTPS universal deep-link URL (`https://onwaymarket.in/listing/:id`)
 * matching Sell-Ox Android App Links and iOS Universal Links (`00 §3`, `DEC-001 REC-04`).
 */
export function buildCanonicalListingUrl(
  idOrListing: string | Pick<PublicListingDto, 'id'>,
): string {
  const rawId =
    typeof idOrListing === 'string' ? idOrListing.trim() : idOrListing.id.trim();
  if (!rawId) {
    throw new Error('Listing id cannot be empty when building canonical URL');
  }
  return `${SELLOX_CANONICAL_ORIGIN}/listing/${encodeURIComponent(rawId)}`;
}

/**
 * Generates the native custom-scheme fallback URI (`sellox://listing/:id`) paired
 * with the primary `https://onwaymarket.in/listing/:id` universal link CTA.
 */
export function buildNativeAppDeepLink(
  idOrListing: string | Pick<PublicListingDto, 'id'>,
): string {
  const rawId =
    typeof idOrListing === 'string' ? idOrListing.trim() : idOrListing.id.trim();
  if (!rawId) {
    throw new Error('Listing id cannot be empty when building app deep link');
  }
  return `${SELLOX_APP_SCHEME}://listing/${encodeURIComponent(rawId)}`;
}

export interface LocaleSwitcherOption {
  readonly code: SupportedWebLocale;
  readonly bcp47: string;
  readonly englishName: string;
  readonly nativeName: string;
  readonly script: WebLocaleMetadata['script'];
  readonly dir: WebLocaleMetadata['dir'];
  readonly reviewed: boolean;
  readonly available: boolean;
  readonly active: boolean;
  readonly href: string;
  readonly ariaLabel: string;
}

export interface LocaleSwitcherModel {
  readonly activeLocale: SupportedWebLocale;
  readonly activeMetadata: WebLocaleMetadata;
  readonly catalog: RegionalLocaleCatalog;
  readonly options: readonly LocaleSwitcherOption[];
}

/**
 * Builds the 23-language Indian locale switcher view-model
 * backed by `@sellox/config` `getRegionalLocaleCatalog`.
 */
export function buildLocaleSwitcherModel(params: {
  readonly locale?: string | null;
  readonly pathname?: string;
  readonly query?: Readonly<Record<string, string | undefined>>;
} = {}): LocaleSwitcherModel {
  const activeLocale = normalizeAvailableWebLocale(params.locale);
  const activeMetadata = WEB_LOCALE_METADATA[activeLocale];
  const catalog = getRegionalLocaleCatalog(activeLocale);
  const pathname = params.pathname ?? '/';

  const options: LocaleSwitcherOption[] = SUPPORTED_WEB_LOCALES.map((code) => {
    const meta = WEB_LOCALE_METADATA[code];
    const available = isAvailableWebLocale(code);
    const search = new URLSearchParams();
    if (params.query) {
      for (const [k, v] of Object.entries(params.query)) {
        if (v !== undefined && v !== '' && k !== 'lang') {
          search.set(k, v);
        }
      }
    }
    search.set('lang', code);
    const qs = search.toString();

    return {
      code,
      bcp47: meta.bcp47,
      englishName: meta.englishName,
      nativeName: meta.nativeName,
      script: meta.script,
      dir: meta.dir,
      reviewed: meta.reviewed,
      available,
      active: code === activeLocale,
      href: qs ? `${pathname}?${qs}` : pathname,
      ariaLabel: `${meta.englishName} (${meta.nativeName})${!available ? ' Coming soon' : meta.reviewed ? '' : ' Beta'}`,
    };
  });

  return {
    activeLocale,
    activeMetadata,
    catalog,
    options,
  };
}

export function getLocalizedModeLabel(
  modeKey: ModeKey,
  locale?: SupportedWebLocale | string | null,
): string {
  const labelKey = `mode.${modeKey}` as RegionalUiLabelKey;
  return getRegionalLabel(labelKey, locale);
}

export interface SchemaOrgOfferJsonLd {
  readonly '@type': 'Offer';
  readonly url: string;
  readonly priceCurrency: 'INR';
  readonly price: number;
  readonly availability:
    | 'https://schema.org/InStock'
    | 'https://schema.org/SoldOut'
    | 'https://schema.org/LimitedAvailability';
  readonly itemCondition?: string;
  readonly areaServed: {
    readonly '@type': 'Place';
    readonly name: string;
    readonly address: {
      readonly '@type': 'PostalAddress';
      readonly addressLocality: string;
      readonly addressRegion: string;
      readonly addressCountry: 'IN';
    };
  };
  readonly seller: {
    readonly '@type': 'Organization' | 'Person';
    readonly name: string;
  };
}

export interface SchemaOrgProductJsonLd {
  readonly '@context': 'https://schema.org';
  readonly '@type': 'Product';
  readonly '@id': string;
  readonly name: string;
  readonly description: string;
  readonly sku: string;
  readonly productID: string;
  readonly url: string;
  readonly category: string;
  readonly inLanguage: string;
  readonly image?: readonly string[];
  readonly itemCondition?: string;
  readonly additionalProperty?: readonly {
    readonly '@type': 'PropertyValue';
    readonly name: string;
    readonly value: string;
  }[];
  readonly offers: SchemaOrgOfferJsonLd;
}

function mapConditionToSchemaOrg(
  condition: PublicListingDto['condition'],
): string | undefined {
  switch (condition) {
    case 'NEW':
      return 'https://schema.org/NewCondition';
    case 'LIKE_NEW':
    case 'GOOD':
    case 'FAIR':
      return 'https://schema.org/UsedCondition';
    case 'FOR_PARTS':
      return 'https://schema.org/DamagedCondition';
    default:
      return undefined;
  }
}

function mapStatusToSchemaOrgAvailability(
  status: PublicListingDto['status'],
): SchemaOrgOfferJsonLd['availability'] {
  if (status === 'ACTIVE') {
    return 'https://schema.org/InStock';
  }
  if (status === 'RESERVED') {
    return 'https://schema.org/LimitedAvailability';
  }
  return 'https://schema.org/SoldOut';
}

/**
 * Generates Schema.org `Product` & `Offer` JSON-LD structured data for a public
 * listing (`https://onwaymarket.in/listing/:id`).
 *
 * PRIVACY GUARANTEE:
 * - Validates input via `assertZeroPiiPublicListing` so leaked seller phone/email
 *   or private coordinates fail immediately.
 * - `areaServed` projects ONLY neighbourhood/district/state strings — NEVER raw
 *   lat/lng coordinates or seller contact PII.
 */
export function generateListingJsonLd(
  rawListing: PublicListingDto,
  locale?: SupportedWebLocale | string | null,
): SchemaOrgProductJsonLd {
  const listing = assertZeroPiiPublicListing(rawListing);
  const resolvedLocale = normalizeWebLocale(locale);
  const localeMeta = WEB_LOCALE_METADATA[resolvedLocale];
  const canonicalUrl = buildCanonicalListingUrl(listing.id);
  const itemCondition = mapConditionToSchemaOrg(listing.condition);

  const images: string[] = [];
  if (listing.media && listing.media.length > 0) {
    for (const m of listing.media) {
      const imgUrl =
        m.variants.full1440 ?? m.variants.card720 ?? m.variants.thumb320;
      if (imgUrl) {
        images.push(imgUrl);
      }
    }
  } else if (listing.thumbnail) {
    const thumbUrl =
      listing.thumbnail.variants.full1440 ??
      listing.thumbnail.variants.card720 ??
      listing.thumbnail.variants.thumb320;
    if (thumbUrl) {
      images.push(thumbUrl);
    }
  }

  const additionalProps: {
    readonly '@type': 'PropertyValue';
    readonly name: string;
    readonly value: string;
  }[] = listing.cardSpecs.map((spec) => ({
    '@type': 'PropertyValue',
    name: spec.label,
    value: spec.valueText,
  }));

  if (listing.isInspected) {
    additionalProps.push({
      '@type': 'PropertyValue',
      name: 'InspectionStatus',
      value: getRegionalLabel('chrome.inspectedBadge', resolvedLocale),
    });
  }

  const descriptionText =
    listing.description?.trim() ||
    `${listing.title} in ${listing.localityName}, ${listing.district}, ${listing.state}.`;

  const offer: SchemaOrgOfferJsonLd = {
    '@type': 'Offer',
    url: canonicalUrl,
    priceCurrency: 'INR',
    price: listing.price.amountInr,
    availability: mapStatusToSchemaOrgAvailability(listing.status),
    ...(itemCondition ? { itemCondition } : {}),
    areaServed: {
      '@type': 'Place',
      name: `${listing.localityName}, ${listing.district}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: `${listing.localityName}, ${listing.district}`,
        addressRegion: listing.state,
        addressCountry: 'IN',
      },
    },
    seller: {
      '@type': listing.seller.isProSeller ? 'Organization' : 'Person',
      name: listing.seller.displayName,
    },
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: listing.title,
    description: descriptionText,
    sku: listing.publicCode,
    productID: listing.id,
    url: canonicalUrl,
    category: getLocalizedModeLabel(listing.modeKey, resolvedLocale),
    inLanguage: localeMeta.bcp47,
    ...(images.length > 0 ? { image: images } : {}),
    ...(itemCondition ? { itemCondition } : {}),
    ...(additionalProps.length > 0
      ? { additionalProperty: additionalProps }
      : {}),
    offers: offer,
  };
}

/**
 * Safely serializes JSON-LD escaping `<` to `\u003c` to prevent `</script>` XSS.
 */
export function serializeJsonLdForScript(jsonLd: SchemaOrgProductJsonLd): string {
  return JSON.stringify(jsonLd).replace(/</g, '\\u003c');
}

function buildHreflangAlternates(pathname: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const code of AVAILABLE_WEB_LOCALES) {
    const meta = WEB_LOCALE_METADATA[code];
    languages[meta.bcp47] = `${SELLOX_CANONICAL_ORIGIN}${pathname}?lang=${code}`;
  }
  languages['x-default'] = `${SELLOX_CANONICAL_ORIGIN}${pathname}`;
  return languages;
}

export function buildMarketplaceHomeMetadata(
  locale?: SupportedWebLocale | string | null,
): Metadata {
  const resolvedLocale = normalizeWebLocale(locale);
  const localeMeta = WEB_LOCALE_METADATA[resolvedLocale];
  const catalog = getRegionalLocaleCatalog(resolvedLocale);
  const title = `Sell-Ox — ${catalog['nav.explore']} · India's AI & Map Marketplace`;
  const description = `${catalog['chrome.searchPlaceholder']} ${catalog['safety.approximateLocationNotice']}`;

  return {
    title,
    description,
    metadataBase: new URL(SELLOX_CANONICAL_ORIGIN),
    alternates: {
      canonical: `${SELLOX_CANONICAL_ORIGIN}/`,
      languages: buildHreflangAlternates('/'),
    },
    openGraph: {
      title,
      description,
      url: `${SELLOX_CANONICAL_ORIGIN}/`,
      siteName: 'Sell-Ox',
      locale: localeMeta.bcp47.replace('-', '_'),
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export function buildListingPageMetadata(
  rawListing: PublicListingDto,
  locale?: SupportedWebLocale | string | null,
): Metadata {
  const listing = assertZeroPiiPublicListing(rawListing);
  const resolvedLocale = normalizeWebLocale(locale);
  const localeMeta = WEB_LOCALE_METADATA[resolvedLocale];
  const canonicalUrl = buildCanonicalListingUrl(listing.id);
  const pathname = `/listing/${encodeURIComponent(listing.id)}`;

  const title = `${listing.title} (${listing.price.formatted}) — ${listing.localityName}, ${listing.district} | Sell-Ox`;
  const description =
    listing.description?.slice(0, 155) ||
    `${listing.title} · ${listing.price.formatted} in ${listing.localityName}, ${listing.district}, ${listing.state}.`;
  const ogImage =
    listing.thumbnail?.variants.card720 ??
    listing.thumbnail?.variants.full1440 ??
    undefined;

  return {
    title,
    description,
    metadataBase: new URL(SELLOX_CANONICAL_ORIGIN),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflangAlternates(pathname),
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Sell-Ox',
      locale: localeMeta.bcp47.replace('-', '_'),
      type: 'website',
      ...(ogImage ? { images: [{ url: ogImage, alt: listing.title }] } : {}),
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

