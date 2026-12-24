import type {
  ModeKey,
  ModeSummaryDto,
  PublicListingDto,
  SortOrder,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanguageSelectDropdown } from '../components/LanguageSelectDropdown';
import { MODE_THEMES } from '../lib/consumerApi';
import {
  buildLocaleSwitcherModel,
  buildMarketplaceHomeMetadata,
  getLocalizedModeLabel,
  normalizeWebLocale,
  PRIMARY_WEB_LOCALES,
  type SupportedWebLocale,
  SELLOX_CANONICAL_ORIGIN,
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
} from '../lib/seoMetadata';
import {
  FALLBACK_PUBLIC_LISTINGS,
  FALLBACK_PUBLIC_MODES,
  MULTI_CITY_HUBS,
  createWebApiClient,
  resolveCityHub,
  resolveModeKey,
  type WebCityKey,
} from '../lib/webApiClient';

export type DiscoveryViewMode = 'grid' | 'map';

export const DISCOVERY_SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly label: string;
}[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest First' },
  { value: 'nearest', label: 'Nearest to Hub' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
];

export interface MarketplaceHomeViewProps {
  readonly locale?: SupportedWebLocale;
  readonly activeMode?: ModeKey;
  readonly activeCity?: WebCityKey | 'all';
  readonly viewMode?: DiscoveryViewMode;
  readonly searchQuery?: string;
  readonly sort?: SortOrder;
  readonly minPriceInr?: number;
  readonly maxPriceInr?: number;
  readonly listings?: readonly PublicListingDto[];
  readonly modes?: readonly ModeSummaryDto[];
  readonly dataSource?: 'live_api' | 'ssr_fallback';
}

function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function buildDiscoveryHref(params: {
  readonly lang: SupportedWebLocale;
  readonly mode: ModeKey;
  readonly city: WebCityKey | 'all';
  readonly view: DiscoveryViewMode;
  readonly q?: string;
  readonly sort?: SortOrder;
  readonly minPriceInr?: number;
  readonly maxPriceInr?: number;
}): string {
  const sp = new URLSearchParams();
  if (params.lang !== 'en') {
    sp.set('lang', params.lang);
  }
  if (params.mode !== 'all') {
    sp.set('mode', params.mode);
  }
  if (params.city !== 'all') {
    sp.set('city', params.city);
  }
  if (params.view !== 'grid') {
    sp.set('view', params.view);
  }
  if (params.q && params.q.trim().length > 0) {
    sp.set('q', params.q.trim());
  }
  if (params.sort && params.sort !== 'newest') {
    sp.set('sort', params.sort);
  }
  if (params.minPriceInr !== undefined && params.minPriceInr > 0) {
    sp.set('minPrice', String(params.minPriceInr));
  }
  if (params.maxPriceInr !== undefined && params.maxPriceInr > 0) {
    sp.set('maxPrice', String(params.maxPriceInr));
  }
  const qs = sp.toString();
  return qs ? `/?${qs}` : '/';
}

function buildExploreMapHref(params: {
  readonly mode: ModeKey;
  readonly city: WebCityKey | 'all';
  readonly q?: string;
  readonly sort?: SortOrder;
  readonly minPriceInr?: number;
  readonly maxPriceInr?: number;
}): string {
  const sp = new URLSearchParams();
  if (params.mode !== 'all') {
    sp.set('mode', params.mode);
  }
  if (params.city !== 'all') {
    sp.set('city', params.city);
  }
  if (params.q && params.q.trim().length > 0) {
    sp.set('q', params.q.trim());
  }
  if (params.sort && params.sort !== 'newest') {
    sp.set('sort', params.sort);
  }
  if (params.minPriceInr !== undefined && params.minPriceInr > 0) {
    sp.set('minPrice', String(params.minPriceInr));
  }
  if (params.maxPriceInr !== undefined && params.maxPriceInr > 0) {
    sp.set('maxPrice', String(params.maxPriceInr));
  }
  const qs = sp.toString();
  return qs ? `/explore?${qs}` : '/explore';
}

function formatVerdictBadge(verdict: PublicListingDto['fairPriceVerdict']): {
  readonly label: string;
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
} {
  switch (verdict) {
    case 'GOOD':
      return {
        label: 'Great Price',
        bg: '#ECFDF5',
        fg: '#065F46',
        border: '#6EE7B7',
      };
    case 'FAIR':
      return {
        label: 'Fair Market Price',
        bg: '#EFF6FF',
        fg: '#1E40AF',
        border: '#93C5FD',
      };
    case 'HIGH':
      return {
        label: 'Above Median',
        bg: '#FFFBEB',
        fg: '#92400E',
        border: '#FCD34D',
      };
    default:
      return {
        label: 'Community Listing',
        bg: '#F1F5F9',
        fg: '#334155',
        border: '#CBD5E1',
      };
  }
}

export function MarketplaceHomeView({
  locale = 'en',
  activeMode = 'all',
  activeCity = 'all',
  viewMode = 'grid',
  searchQuery = '',
  sort = 'newest',
  minPriceInr,
  maxPriceInr,
  listings = FALLBACK_PUBLIC_LISTINGS,
  modes = FALLBACK_PUBLIC_MODES,
  dataSource = 'ssr_fallback',
}: MarketplaceHomeViewProps) {
  const activeModeTheme = MODE_THEMES[activeMode] ?? MODE_THEMES.all;
  const switcher = buildLocaleSwitcherModel({
    locale,
    pathname: '/',
    query: {
      ...(activeMode !== 'all' ? { mode: activeMode } : {}),
      ...(activeCity !== 'all' ? { city: activeCity } : {}),
      ...(viewMode !== 'grid' ? { view: viewMode } : {}),
      ...(searchQuery ? { q: searchQuery } : {}),
      ...(sort !== 'newest' ? { sort } : {}),
      ...(minPriceInr !== undefined ? { minPrice: String(minPriceInr) } : {}),
      ...(maxPriceInr !== undefined ? { maxPrice: String(maxPriceInr) } : {}),
    },
  });
  const { catalog } = switcher;
  const primaryLocaleSet: ReadonlySet<string> = new Set(PRIMARY_WEB_LOCALES);
  const primaryOptions = PRIMARY_WEB_LOCALES.map((code) =>
    switcher.options.find((opt) => opt.code === code),
  ).filter((opt): opt is NonNullable<typeof opt> => opt !== undefined);
  const activeHub = activeCity !== 'all' ? resolveCityHub(activeCity) : null;
  const exploreHref = buildExploreMapHref({
    mode: activeMode,
    city: activeCity,
    q: searchQuery,
    sort,
    minPriceInr,
    maxPriceInr,
  });

  return (
    <div
      lang={switcher.activeMetadata.bcp47}
      dir={switcher.activeMetadata.dir}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      {/* Hero + 5 Primary Quick Chips + 23-Language Selector */}
      <section
        aria-labelledby="marketplace-hero-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <h1
              id="marketplace-hero-heading"
              style={{
                margin: 0,
                fontSize: '26px',
                fontWeight: 800,
                color: '#0F172A',
                letterSpacing: '-0.02em',
              }}
            >
              {catalog['nav.explore']} · Sell-Ox
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '15px',
                color: '#334155',
                maxWidth: '680px',
              }}
            >
              {catalog['safety.approximateLocationNotice']}
            </p>
          </div>

          <nav
            aria-label={`Regional Language Switcher (${catalog['chrome.languageLabel']})`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '8px',
            }}
          >
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              {primaryOptions.map((opt) => (
                <li key={opt.code}>
                  <Link
                    href={opt.href}
                    aria-label={opt.ariaLabel}
                    aria-current={opt.active ? 'true' : undefined}
                    lang={opt.bcp47}
                    style={{
                      display: 'inline-block',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '13px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      backgroundColor: opt.active ? '#1E3A8A' : '#F1F5F9',
                      color: opt.active ? '#FFFFFF' : '#0F172A',
                      border: `1px solid ${opt.active ? '#1E3A8A' : '#CBD5E1'}`,
                    }}
                  >
                    {opt.nativeName}
                    {!opt.reviewed ? ' (Beta)' : ''}
                  </Link>
                </li>
              ))}
            </ul>
            <LanguageSelectDropdown
              activeLocale={switcher.activeLocale}
              options={switcher.options}
              label={`All 23 Indian languages (${catalog['chrome.languageLabel']})`}
            />
            {!primaryLocaleSet.has(switcher.activeLocale) ? (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#475569',
                }}
              >
                {switcher.activeMetadata.nativeName} ({switcher.activeMetadata.englishName})
                {!switcher.activeMetadata.reviewed ? ' · Beta' : ''}
              </span>
            ) : null}
          </nav>
        </div>

        {/* Search & Map/Grid Toggle Row */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <form
            action="/"
            method="get"
            role="search"
            aria-label="Search Marketplace Listings"
            style={{
              display: 'flex',
              flex: '1 1 360px',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            {locale !== 'en' ? (
              <input type="hidden" name="lang" value={locale} />
            ) : null}
            {activeMode !== 'all' ? (
              <input type="hidden" name="mode" value={activeMode} />
            ) : null}
            {activeCity !== 'all' ? (
              <input type="hidden" name="city" value={activeCity} />
            ) : null}
            {viewMode !== 'grid' ? (
              <input type="hidden" name="view" value={viewMode} />
            ) : null}
            <label
              htmlFor="marketplace-q"
              style={{
                position: 'absolute',
                width: '1px',
                height: '1px',
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
              }}
            >
              {catalog['chrome.searchPlaceholder']}
            </label>
            <input
              id="marketplace-q"
              name="q"
              type="search"
              defaultValue={searchQuery}
              placeholder={catalog['chrome.searchPlaceholder']}
              style={{
                flex: '1 1 220px',
                minWidth: '200px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #94A3B8',
                fontSize: '14px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            />
            <input
              name="minPrice"
              type="number"
              min={0}
              step={100}
              defaultValue={minPriceInr ?? ''}
              placeholder="Min ₹"
              aria-label="Minimum Price in INR"
              style={{
                width: '104px',
                padding: '10px 10px',
                borderRadius: '10px',
                border: '1px solid #94A3B8',
                fontSize: '13px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            />
            <input
              name="maxPrice"
              type="number"
              min={0}
              step={100}
              defaultValue={maxPriceInr ?? ''}
              placeholder="Max ₹"
              aria-label="Maximum Price in INR"
              style={{
                width: '104px',
                padding: '10px 10px',
                borderRadius: '10px',
                border: '1px solid #94A3B8',
                fontSize: '13px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            />
            <select
              name="sort"
              defaultValue={sort}
              aria-label="Sort Listings"
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid #94A3B8',
                fontSize: '13px',
                fontWeight: 600,
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            >
              {DISCOVERY_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeModeTheme.accent,
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {catalog['nav.browse']}
            </button>
          </form>

          <nav aria-label="Discovery View Toggle">
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link
                href={buildDiscoveryHref({
                  lang: locale,
                  mode: activeMode,
                  city: activeCity,
                  view: 'grid',
                  q: searchQuery,
                  sort,
                  minPriceInr,
                  maxPriceInr,
                })}
                aria-current={viewMode === 'grid' ? 'page' : undefined}
                style={{
                  padding: '9px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  backgroundColor: viewMode === 'grid' ? '#0F172A' : '#F1F5F9',
                  color: viewMode === 'grid' ? '#FFFFFF' : '#0F172A',
                  border: '1px solid #CBD5E1',
                }}
              >
                Grid View
              </Link>
              <Link
                href={buildDiscoveryHref({
                  lang: locale,
                  mode: activeMode,
                  city: activeCity,
                  view: 'map',
                  q: searchQuery,
                  sort,
                  minPriceInr,
                  maxPriceInr,
                })}
                aria-current={viewMode === 'map' ? 'page' : undefined}
                style={{
                  padding: '9px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  backgroundColor: viewMode === 'map' ? '#0F172A' : '#F1F5F9',
                  color: viewMode === 'map' ? '#FFFFFF' : '#0F172A',
                  border: '1px solid #CBD5E1',
                }}
              >
                Map Preview
              </Link>
              <Link
                href={exploreHref}
                style={{
                  padding: '9px 15px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 800,
                  textDecoration: 'none',
                  backgroundColor: '#047857',
                  color: '#FFFFFF',
                  border: '1px solid #047857',
                }}
              >
                Interactive Slippy Map →
              </Link>
            </div>
          </nav>
        </div>
      </section>

      {/* Multi-City Kerala & South India Locality Selector */}
      <nav
        aria-label="Kerala and South India Locality Selector"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '14px',
          padding: '16px 20px',
        }}
      >
        <div
          style={{
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: '#475569',
            marginBottom: '10px',
          }}
        >
          {catalog['chrome.nearMe']} · Kerala &amp; South India Cities
        </div>
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <li>
            <Link
              href={buildDiscoveryHref({
                lang: locale,
                mode: activeMode,
                city: 'all',
                view: viewMode,
                q: searchQuery,
              })}
              aria-current={activeCity === 'all' ? 'page' : undefined}
              style={{
                display: 'inline-block',
                padding: '7px 13px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
                backgroundColor: activeCity === 'all' ? '#065F46' : '#F8FAFC',
                color: activeCity === 'all' ? '#FFFFFF' : '#0F172A',
                border: `1px solid ${activeCity === 'all' ? '#065F46' : '#CBD5E1'}`,
              }}
            >
              All 6 Hubs
            </Link>
          </li>
          {MULTI_CITY_HUBS.map((hub) => {
            const isSelected = activeCity === hub.key;
            return (
              <li key={hub.key}>
                <Link
                  href={buildDiscoveryHref({
                    lang: locale,
                    mode: activeMode,
                    city: hub.key,
                    view: viewMode,
                    q: searchQuery,
                  })}
                  aria-current={isSelected ? 'page' : undefined}
                  style={{
                    display: 'inline-block',
                    padding: '7px 13px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    backgroundColor: isSelected ? '#065F46' : '#F8FAFC',
                    color: isSelected ? '#FFFFFF' : '#0F172A',
                    border: `1px solid ${isSelected ? '#065F46' : '#CBD5E1'}`,
                  }}
                >
                  {hub.label} ({hub.state})
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 11-Mode Top Switcher Bar */}
      <nav
        aria-label="Marketplace 11-Mode Switcher"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '14px',
          padding: '16px 20px',
        }}
      >
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          {modes.map((m) => {
            const selected = activeMode === m.key;
            const localizedName = getLocalizedModeLabel(m.key, locale);
            const mTheme = MODE_THEMES[m.key] ?? MODE_THEMES.all;
            return (
              <li key={m.key}>
                <Link
                  href={buildDiscoveryHref({
                    lang: locale,
                    mode: m.key,
                    city: activeCity,
                    view: viewMode,
                    q: searchQuery,
                    sort,
                    minPriceInr,
                    maxPriceInr,
                  })}
                  aria-current={selected ? 'page' : undefined}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 13px',
                    borderRadius: '999px',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    backgroundColor: selected ? mTheme.accent : mTheme.softBg,
                    color: selected ? '#FFFFFF' : mTheme.accent,
                    border: `1px solid ${selected ? mTheme.accent : mTheme.border}`,
                  }}
                >
                  <span>{localizedName}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      opacity: 0.9,
                      fontWeight: 600,
                    }}
                  >
                    {m.defaultRadiusKm}km
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Map Preview Panel (expanded in view=map, compact summary in view=grid) */}
      <section
        aria-labelledby="neighbourhood-map-preview-heading"
        style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: viewMode === 'map' ? '24px' : '16px 20px',
          border: '1px solid #1E293B',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h2
              id="neighbourhood-map-preview-heading"
              style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}
            >
              Hyperlocal Fuzzed-Pin Map Preview ·{' '}
              {activeHub
                ? `${activeHub.locality.name}, ${activeHub.district}`
                : 'Kerala & South India Corridor'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#CBD5E1' }}>
              Every pin uses a deterministic 250–600m privacy annulus around the
              neighbourhood center — exact house locations are never transmitted.
            </p>
          </div>
          <span
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: '#065F46',
              color: '#ECFDF5',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            {listings.length} Active Neighbourhood Pins
          </span>
        </div>

        {viewMode === 'map' ? (
          <div
            style={{
              marginTop: '18px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '12px',
            }}
          >
            {listings.map((item) => (
              <div
                key={`map-pin-${item.id}`}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #334155',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    color: '#93C5FD',
                    fontWeight: 700,
                  }}
                >
                  ~{item.approxRadiusMeters ?? 400}m Privacy Circle ·{' '}
                  {item.localityName}
                </div>
                <div
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    marginTop: '4px',
                  }}
                >
                  {item.categoryKey === 'real_estate.land' && item.price.pricePerUnit
                    ? `${item.price.pricePerUnit.formatted} (Total: ${item.price.formatted})`
                    : item.price.shortFormatted}{' '}
                  — {item.title}
                </div>
                <div
                  style={{
                    marginTop: '8px',
                    fontSize: '12px',
                    color: '#CBD5E1',
                  }}
                >
                  {item.district}, {item.state} ·{' '}
                  <Link
                    href={`/listing/${encodeURIComponent(item.id)}${locale !== 'en' ? `?lang=${locale}` : ''}`}
                    style={{ color: '#93C5FD', fontWeight: 700 }}
                  >
                    Inspect Listing
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Listing Cards Grid */}
      <section aria-labelledby="active-listings-heading">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <h2
            id="active-listings-heading"
            style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}
          >
            {getLocalizedModeLabel(activeMode, locale)} ({listings.length})
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                backgroundColor: dataSource === 'live_api' ? '#ECFDF5' : '#F1F5F9',
                color: dataSource === 'live_api' ? '#065F46' : '#475569',
                border: `1px solid ${dataSource === 'live_api' ? '#6EE7B7' : '#CBD5E1'}`,
              }}
            >
              {dataSource === 'live_api' ? '● Live /v1 Feed' : '○ Listings unavailable'}
            </span>
            <Link
              href={exploreHref}
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: '#1E3A8A',
                textDecoration: 'underline',
              }}
            >
              Explore with AI NL Search &amp; Heatmap →
            </Link>
          </div>
        </div>

        {listings.length === 0 ? (
          <div
            style={{
              padding: '32px',
              borderRadius: '14px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: 0, fontSize: '15px', color: '#334155' }}>
              {dataSource === 'live_api'
                ? 'No active listings matched this filter combination.'
                : 'We could not load listings right now. Please try again shortly.'}{' '}
              <Link href="/" style={{ color: '#1E3A8A', fontWeight: 700 }}>
                Reset filters
              </Link>
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
              gap: '18px',
            }}
          >
            {listings.map((item) => {
              const verdictBadge = formatVerdictBadge(item.fairPriceVerdict);
              const itemTheme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const detailHref = `/listing/${encodeURIComponent(item.id)}${
                locale !== 'en' ? `?lang=${locale}` : ''
              }`;

              return (
                <article
                  key={item.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: `1px solid ${itemTheme.border}`,
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: itemTheme.accent,
                          backgroundColor: itemTheme.softBg,
                          border: `1px solid ${itemTheme.border}`,
                          padding: '3px 9px',
                          borderRadius: '999px',
                        }}
                      >
                        {getLocalizedModeLabel(item.modeKey, locale)} ·{' '}
                        {item.publicCode}
                      </span>

                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {item.isInspected ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              backgroundColor: '#ECFDF5',
                              color: '#065F46',
                              border: '1px solid #6EE7B7',
                            }}
                          >
                            ✓ {catalog['chrome.inspectedBadge']}
                          </span>
                        ) : null}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: '999px',
                            backgroundColor: verdictBadge.bg,
                            color: verdictBadge.fg,
                            border: `1px solid ${verdictBadge.border}`,
                          }}
                        >
                          {verdictBadge.label}
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: '12px' }}>
                      {item.categoryKey === 'real_estate.land' &&
                      item.price.pricePerUnit ? (
                        <div
                          data-testid="card-land-unit-price"
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'baseline',
                            gap: '8px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '24px',
                              fontWeight: 800,
                              color: '#047857',
                            }}
                          >
                            {item.price.pricePerUnit.formatted}
                          </span>
                          <span
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 700,
                              color: '#0F172A',
                              padding: '2px 9px',
                              borderRadius: '999px',
                              backgroundColor: '#F1F5F9',
                              border: '1px solid #CBD5E1',
                            }}
                          >
                            Total: {item.price.formatted}
                          </span>
                          {item.price.negotiable ? (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#475569',
                              }}
                            >
                              Negotiable
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <div
                          style={{
                            fontSize: '24px',
                            fontWeight: 800,
                            color: '#0F172A',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'baseline',
                            gap: '8px',
                          }}
                        >
                          <span>{item.price.formatted}</span>
                          {item.price.pricePerUnit ? (
                            <span
                              style={{
                                fontSize: '13px',
                                fontWeight: 700,
                                color: '#475569',
                              }}
                            >
                              ({item.price.pricePerUnit.formatted})
                            </span>
                          ) : null}
                          {item.price.negotiable ? (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#475569',
                              }}
                            >
                              Negotiable
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <h3
                      style={{
                        margin: '6px 0 0',
                        fontSize: '16px',
                        fontWeight: 700,
                        lineHeight: 1.4,
                      }}
                    >
                      <Link
                        href={detailHref}
                        style={{ color: '#0F172A', textDecoration: 'none' }}
                      >
                        {item.title}
                      </Link>
                    </h3>

                    {item.cardSpecs.length > 0 ? (
                      <ul
                        aria-label="Key Listing Specifications"
                        style={{
                          listStyle: 'none',
                          margin: '12px 0 0',
                          padding: 0,
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                        }}
                      >
                        {item.cardSpecs.map((spec) => (
                          <li
                            key={spec.key}
                            style={{
                              fontSize: '12px',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#F8FAFC',
                              border: '1px solid #E2E8F0',
                              color: '#334155',
                              fontWeight: 600,
                            }}
                          >
                            {spec.label}: {spec.valueText}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div
                    style={{
                      paddingTop: '12px',
                      borderTop: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <div style={{ fontSize: '13px', color: '#334155' }}>
                      <div>
                        <strong>{item.localityName}</strong>, {item.district}
                      </div>
                      <Link
                        href={`/seller/${encodeURIComponent(item.seller.id)}`}
                        style={{
                          fontSize: '12px',
                          color: '#1E3A8A',
                          textDecoration: 'none',
                          fontWeight: 600,
                        }}
                      >
                        By {item.seller.displayName}
                        {item.seller.ratingAvg !== null
                          ? ` ★ ${item.seller.ratingAvg.toFixed(1)}`
                          : ''}
                      </Link>
                    </div>
                    <Link
                      href={detailHref}
                      style={{
                        padding: '7px 13px',
                        borderRadius: '8px',
                        backgroundColor: itemTheme.accent,
                        color: '#FFFFFF',
                        textDecoration: 'none',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Localized Trust & Safety Banner */}
      <aside
        aria-label="Marketplace Safety and Compliance Notice"
        style={{
          backgroundColor: '#FFFBEB',
          border: '1px solid #F59E0B',
          borderRadius: '14px',
          padding: '18px 20px',
          color: '#78350F',
          fontSize: '13px',
        }}
      >
        <strong style={{ display: 'block', fontSize: '14px', marginBottom: '6px' }}>
          Trust &amp; Safe Handover Guidelines
        </strong>
        <ul style={{ margin: 0, paddingLeft: '18px' }}>
          <li>{catalog['safety.meetInPublic']}</li>
          <li>{catalog['safety.noAdvancePayment']}</li>
          <li>{catalog['safety.protectedReservationNotice']}</li>
        </ul>
      </aside>
    </div>
  );
}

export async function generateMetadata({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  // Next drops the query string from root URLs, so the page renders its own language links.
  const { alternates: _alternates, ...metadata } = buildMarketplaceHomeMetadata(locale);
  return metadata;
}

export default async function MarketplaceHomePage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  const activeMode = resolveModeKey(firstParam(sp['mode']));
  const rawCity = firstParam(sp['city'])?.trim().toLowerCase();
  const activeCity: WebCityKey | 'all' =
    rawCity && MULTI_CITY_HUBS.some((h) => h.key === rawCity)
      ? (rawCity as WebCityKey)
      : 'all';
  const viewMode: DiscoveryViewMode =
    firstParam(sp['view']) === 'map' ? 'map' : 'grid';
  const searchQuery = firstParam(sp['q'])?.trim() ?? '';
  const rawSort = firstParam(sp['sort'])?.trim();
  const validSorts: readonly SortOrder[] = [
    'relevance',
    'nearest',
    'newest',
    'price_asc',
    'price_desc',
    'best_value',
    'most_saved',
  ];
  const sort: SortOrder =
    rawSort && (validSorts as readonly string[]).includes(rawSort)
      ? (rawSort as SortOrder)
      : 'newest';
  const rawMinPrice = Number(firstParam(sp['minPrice']));
  const minPriceInr =
    Number.isFinite(rawMinPrice) && rawMinPrice > 0
      ? Math.floor(rawMinPrice)
      : undefined;
  const rawMaxPrice = Number(firstParam(sp['maxPrice']));
  const maxPriceInr =
    Number.isFinite(rawMaxPrice) && rawMaxPrice > 0
      ? Math.floor(rawMaxPrice)
      : undefined;

  const client = createWebApiClient();
  const discovery = await client.loadMarketplaceDiscovery({
    mode: activeMode,
    city: activeCity,
    ...(searchQuery ? { q: searchQuery } : {}),
    sort,
    ...(minPriceInr !== undefined ? { minPriceInr } : {}),
    ...(maxPriceInr !== undefined ? { maxPriceInr } : {}),
    acceptLanguage: locale,
  });

  const homeUrl = (code: string): string =>
    code === 'en' ? `${SELLOX_CANONICAL_ORIGIN}/` : `${SELLOX_CANONICAL_ORIGIN}/?lang=${code}`;

  return (
    <>
      <link rel="canonical" href={homeUrl(locale)} />
      {SUPPORTED_WEB_LOCALES.map((code) => (
        <link
          key={code}
          rel="alternate"
          hrefLang={WEB_LOCALE_METADATA[code].bcp47}
          href={homeUrl(code)}
        />
      ))}
      <link rel="alternate" hrefLang="x-default" href={homeUrl('en')} />
    <MarketplaceHomeView
      locale={locale}
      activeMode={activeMode}
      activeCity={activeCity}
      viewMode={viewMode}
      searchQuery={searchQuery}
      sort={sort}
      {...(minPriceInr !== undefined ? { minPriceInr } : {})}
      {...(maxPriceInr !== undefined ? { maxPriceInr } : {})}
      listings={discovery.listings}
      modes={discovery.modes}
      dataSource={discovery.source}
    />
    </>
  );
}

