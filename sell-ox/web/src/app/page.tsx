import type {
  ItemCondition,
  ListingType,
  ModeKey,
  ModeSummaryDto,
  PublicListingDto,
  SortOrder,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HomeListingsBoard } from '../components/HomeListingsBoard';
import { HomeSearchBar } from '../components/HomeSearchBar';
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
  PAN_INDIA_POPULAR_CITIES,
  createWebApiClient,
  resolveModeKey,
  resolvePanIndiaCity,
} from '../lib/webApiClient';

export type DiscoveryViewMode = 'grid' | 'map';

export const DISCOVERY_SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly label: string;
}[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest First' },
  { value: 'nearest', label: 'Nearest to Me' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
];

export interface MarketplaceHomeViewProps {
  readonly locale?: SupportedWebLocale;
  readonly activeMode?: ModeKey;
  readonly activeCity?: string;
  readonly lat?: number;
  readonly lng?: number;
  readonly localityLabel?: string;
  readonly viewMode?: DiscoveryViewMode;
  readonly searchQuery?: string;
  readonly sort?: SortOrder;
  readonly minPriceInr?: number;
  readonly maxPriceInr?: number;
  readonly listingType?: ListingType | 'ALL';
  readonly condition?: ItemCondition | 'ALL';
  readonly inspectedOnly?: boolean;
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
  readonly city: string;
  readonly lat?: number;
  readonly lng?: number;
  readonly locality?: string;
  readonly view: DiscoveryViewMode;
  readonly q?: string;
  readonly sort?: SortOrder;
  readonly minPriceInr?: number;
  readonly maxPriceInr?: number;
  readonly listingType?: ListingType | 'ALL';
  readonly condition?: ItemCondition | 'ALL';
  readonly inspectedOnly?: boolean;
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
  if (params.lat !== undefined && params.lng !== undefined) {
    sp.set('lat', String(params.lat));
    sp.set('lng', String(params.lng));
    if (params.locality) {
      sp.set('locality', params.locality);
    }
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
  if (params.listingType && params.listingType !== 'ALL') {
    sp.set('listingType', params.listingType);
  }
  if (params.condition && params.condition !== 'ALL') {
    sp.set('condition', params.condition);
  }
  if (params.inspectedOnly) {
    sp.set('inspectedOnly', 'true');
  }
  const qs = sp.toString();
  return qs ? `/?${qs}` : '/';
}

function buildExploreMapHref(params: {
  readonly mode: ModeKey;
  readonly city: string;
  readonly lat?: number;
  readonly lng?: number;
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
  if (params.lat !== undefined && params.lng !== undefined) {
    sp.set('lat', String(params.lat));
    sp.set('lng', String(params.lng));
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

export function MarketplaceHomeView({
  locale = 'en',
  activeMode = 'all',
  activeCity = 'all',
  lat,
  lng,
  localityLabel,
  viewMode = 'grid',
  searchQuery = '',
  sort = 'newest',
  minPriceInr,
  maxPriceInr,
  listingType = 'ALL',
  condition = 'ALL',
  inspectedOnly = false,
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
      ...(lat !== undefined && lng !== undefined
        ? { lat: String(lat), lng: String(lng), ...(localityLabel ? { locality: localityLabel } : {}) }
        : {}),
      ...(viewMode !== 'grid' ? { view: viewMode } : {}),
      ...(searchQuery ? { q: searchQuery } : {}),
      ...(sort !== 'newest' ? { sort } : {}),
      ...(minPriceInr !== undefined ? { minPrice: String(minPriceInr) } : {}),
      ...(maxPriceInr !== undefined ? { maxPrice: String(maxPriceInr) } : {}),
      ...(listingType !== 'ALL' ? { listingType } : {}),
      ...(condition !== 'ALL' ? { condition } : {}),
      ...(inspectedOnly ? { inspectedOnly: 'true' } : {}),
    },
  });
  const { catalog } = switcher;
  const primaryLocaleSet: ReadonlySet<string> = new Set(PRIMARY_WEB_LOCALES);
  const primaryOptions = PRIMARY_WEB_LOCALES.map((code) =>
    switcher.options.find((opt) => opt.code === code),
  ).filter((opt): opt is NonNullable<typeof opt> => opt !== undefined);
  const activePanCity = activeCity !== 'all' ? resolvePanIndiaCity(activeCity) : null;
  const hasGpsFilter = lat !== undefined && lng !== undefined;
  const exploreHref = buildExploreMapHref({
    mode: activeMode,
    city: activeCity,
    ...(hasGpsFilter ? { lat, lng } : {}),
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
          backgroundColor: 'var(--sx-surface, #FFFFFF)',
          border: '1px solid var(--sx-border, #CBD5E1)',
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
                color: 'var(--sx-ink, #0F172A)',
                letterSpacing: '-0.02em',
              }}
            >
              {catalog['nav.explore']} · Sell-Ox
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '15px',
                color: 'var(--sx-ink-secondary, #334155)',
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
                      backgroundColor: opt.active
                        ? 'var(--sx-brand, #7459D9)'
                        : 'var(--sx-surface-elevated, #F1F5F9)',
                      color: opt.active ? '#FFFFFF' : 'var(--sx-ink, #0F172A)',
                      border: `1px solid ${
                        opt.active
                          ? 'var(--sx-brand, #7459D9)'
                          : 'var(--sx-border, #CBD5E1)'
                      }`,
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
                  color: 'var(--sx-ink-muted, #64748B)',
                }}
              >
                {switcher.activeMetadata.nativeName} ({switcher.activeMetadata.englishName})
                {!switcher.activeMetadata.reviewed ? ' · Beta' : ''}
              </span>
            ) : null}
          </nav>
        </div>

        {/* Enhanced Search Bar + Filter Pills + Map/Grid Toggle */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <HomeSearchBar
            locale={locale}
            activeMode={activeMode}
            activeCity={activeCity}
            viewMode={viewMode}
            {...(lat !== undefined ? { initialLat: lat } : {})}
            {...(lng !== undefined ? { initialLng: lng } : {})}
            {...(localityLabel ? { initialLocalityLabel: localityLabel } : {})}
            initialQuery={searchQuery}
            initialSort={sort}
            {...(minPriceInr !== undefined ? { initialMinPriceInr: minPriceInr } : {})}
            {...(maxPriceInr !== undefined ? { initialMaxPriceInr: maxPriceInr } : {})}
            initialListingType={listingType}
            initialCondition={condition}
            initialInspectedOnly={inspectedOnly}
            searchPlaceholder={catalog['chrome.searchPlaceholder']}
            submitLabel={catalog['nav.browse']}
            accentColor={activeModeTheme.accent}
          />

          <nav
            aria-label="Discovery View Toggle"
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              paddingTop: '10px',
              borderTop: '1px solid var(--sx-border-subtle, #E2E8F0)',
            }}
          >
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
                  listingType,
                  condition,
                  inspectedOnly,
                })}
                aria-current={viewMode === 'grid' ? 'page' : undefined}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  backgroundColor:
                    viewMode === 'grid'
                      ? 'var(--sx-brand, #7459D9)'
                      : 'var(--sx-surface-elevated, #F1F5F9)',
                  color:
                    viewMode === 'grid' ? '#FFFFFF' : 'var(--sx-ink, #0F172A)',
                  border: '1px solid var(--sx-border, #CBD5E1)',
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
                  listingType,
                  condition,
                  inspectedOnly,
                })}
                aria-current={viewMode === 'map' ? 'page' : undefined}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  backgroundColor:
                    viewMode === 'map'
                      ? 'var(--sx-brand, #7459D9)'
                      : 'var(--sx-surface-elevated, #F1F5F9)',
                  color:
                    viewMode === 'map' ? '#FFFFFF' : 'var(--sx-ink, #0F172A)',
                  border: '1px solid var(--sx-border, #CBD5E1)',
                }}
              >
                Map Preview
              </Link>
              <Link
                href={exploreHref}
                style={{
                  padding: '8px 15px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 800,
                  textDecoration: 'none',
                  backgroundColor: 'var(--sx-brand, #7459D9)',
                  color: '#FFFFFF',
                  border: '1px solid var(--sx-brand, #7459D9)',
                }}
              >
                Interactive Slippy Map →
              </Link>
            </div>
          </nav>
        </div>
      </section>

      {/* Pan-India Location Bar */}
      <nav
        aria-label="Kerala and South India Locality Selector"
        style={{
          backgroundColor: 'var(--sx-surface, #FFFFFF)',
          border: '1px solid var(--sx-border, #CBD5E1)',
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
            color: 'var(--sx-ink-muted, #64748B)',
            marginBottom: '10px',
          }}
        >
          {catalog['chrome.nearMe']} · Popular Cities Across India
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
                listingType,
                condition,
                inspectedOnly,
              })}
              aria-current={activeCity === 'all' && !hasGpsFilter ? 'page' : undefined}
              style={{
                display: 'inline-block',
                padding: '7px 13px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
                backgroundColor:
                  activeCity === 'all' && !hasGpsFilter
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-surface-subtle, #F8FAFC)',
                color:
                  activeCity === 'all' && !hasGpsFilter
                    ? '#FFFFFF'
                    : 'var(--sx-ink, #0F172A)',
                border: `1px solid ${
                  activeCity === 'all' && !hasGpsFilter
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-border, #CBD5E1)'
                }`,
              }}
            >
              All India
            </Link>
          </li>
          {hasGpsFilter ? (
            <li>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 13px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 700,
                  backgroundColor: 'var(--sx-success, #059669)',
                  color: '#FFFFFF',
                  border: '1px solid var(--sx-success, #059669)',
                }}
              >
                📍 {localityLabel || 'Near Me (GPS)'}
              </span>
            </li>
          ) : null}
          {PAN_INDIA_POPULAR_CITIES.map((cityPreset) => {
            const isSelected = activeCity === cityPreset.key && !hasGpsFilter;
            return (
              <li key={cityPreset.key}>
                <Link
                  href={buildDiscoveryHref({
                    lang: locale,
                    mode: activeMode,
                    city: cityPreset.key,
                    view: viewMode,
                    q: searchQuery,
                    listingType,
                    condition,
                    inspectedOnly,
                  })}
                  aria-current={isSelected ? 'page' : undefined}
                  style={{
                    display: 'inline-block',
                    padding: '7px 13px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    backgroundColor: isSelected
                      ? 'var(--sx-brand, #7459D9)'
                      : 'var(--sx-surface-subtle, #F8FAFC)',
                    color: isSelected ? '#FFFFFF' : 'var(--sx-ink, #0F172A)',
                    border: `1px solid ${
                      isSelected
                        ? 'var(--sx-brand, #7459D9)'
                        : 'var(--sx-border, #CBD5E1)'
                    }`,
                  }}
                >
                  {cityPreset.label}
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
          backgroundColor: 'var(--sx-surface, #FFFFFF)',
          border: '1px solid var(--sx-border, #CBD5E1)',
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
                    listingType,
                    condition,
                    inspectedOnly,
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
          backgroundColor: 'var(--sx-surface-subtle, #0F172A)',
          color: 'var(--sx-ink, #0F172A)',
          borderRadius: '16px',
          padding: viewMode === 'map' ? '24px' : '16px 20px',
          border: '1px solid var(--sx-border, #CBD5E1)',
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
              style={{
                margin: 0,
                fontSize: '17px',
                fontWeight: 700,
                color: 'var(--sx-ink, #0F172A)',
              }}
            >
              Hyperlocal Fuzzed-Pin Map Preview ·{' '}
              {activePanCity
                ? `${activePanCity.label}, ${activePanCity.state}`
                : localityLabel
                  ? localityLabel
                  : 'India Map Preview'}
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--sx-ink-muted, #64748B)',
              }}
            >
              Every pin uses a deterministic 250–600m privacy annulus around the
              neighbourhood center — exact house locations are never transmitted.
            </p>
          </div>
          <span
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: 'rgba(5, 150, 105, 0.14)',
              color: 'var(--sx-success, #059669)',
              border: '1px solid rgba(5, 150, 105, 0.35)',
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
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: '12px',
            }}
          >
            {listings.map((item) => (
              <div
                key={`map-pin-${item.id}`}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--sx-surface, #FFFFFF)',
                  border: '1px solid var(--sx-border, #CBD5E1)',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    color: 'var(--sx-brand, #7459D9)',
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
                    color: 'var(--sx-ink, #0F172A)',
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
                    color: 'var(--sx-ink-muted, #64748B)',
                  }}
                >
                  {item.district}, {item.state} ·{' '}
                  <Link
                    href={`/listing/${encodeURIComponent(item.id)}${locale !== 'en' ? `?lang=${locale}` : ''}`}
                    style={{
                      color: 'var(--sx-brand, #7459D9)',
                      fontWeight: 700,
                    }}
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
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <h2
            id="active-listings-heading"
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: 800,
              color: 'var(--sx-ink, #0F172A)',
            }}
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
                backgroundColor:
                  dataSource === 'live_api'
                    ? 'rgba(5, 150, 105, 0.14)'
                    : 'var(--sx-surface-elevated, #F1F5F9)',
                color:
                  dataSource === 'live_api'
                    ? 'var(--sx-success, #059669)'
                    : 'var(--sx-ink-muted, #64748B)',
                border: `1px solid ${
                  dataSource === 'live_api'
                    ? 'rgba(5, 150, 105, 0.35)'
                    : 'var(--sx-border, #CBD5E1)'
                }`,
              }}
            >
              {dataSource === 'live_api' ? '● Live /v1 Feed' : '○ Listings unavailable'}
            </span>
            <Link
              href={exploreHref}
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--sx-brand, #7459D9)',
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
              backgroundColor: 'var(--sx-surface, #FFFFFF)',
              border: '1px solid var(--sx-border, #CBD5E1)',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '15px',
                color: 'var(--sx-ink-secondary, #334155)',
              }}
            >
              {dataSource === 'live_api'
                ? 'No active listings matched this filter combination.'
                : 'We could not load listings right now. Please try again shortly.'}{' '}
              <Link
                href="/"
                style={{ color: 'var(--sx-brand, #7459D9)', fontWeight: 700 }}
              >
                Reset filters
              </Link>
            </p>
          </div>
        ) : (
          <HomeListingsBoard
            listings={listings}
            locale={locale}
            activeMode={activeMode}
            inspectedLabel={catalog['chrome.inspectedBadge']}
          />
        )}
      </section>

      {/* Localized Trust & Safety Banner */}
      <aside
        aria-label="Marketplace Safety and Compliance Notice"
        style={{
          backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
          border: '1px solid var(--sx-warning, #D97706)',
          borderRadius: '14px',
          padding: '18px 20px',
          color: 'var(--sx-ink-secondary, #334155)',
          fontSize: '13px',
        }}
      >
        <strong
          style={{
            display: 'block',
            fontSize: '14px',
            marginBottom: '6px',
            color: 'var(--sx-ink, #0F172A)',
          }}
        >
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
  const activeCity: string =
    rawCity &&
    (PAN_INDIA_POPULAR_CITIES.some((c) => c.key === rawCity) ||
      MULTI_CITY_HUBS.some((h) => h.key === rawCity))
      ? rawCity
      : 'all';
  const rawLat = Number(firstParam(sp['lat']));
  const rawLng = Number(firstParam(sp['lng']));
  const hasValidCoords =
    firstParam(sp['lat']) !== undefined &&
    firstParam(sp['lng']) !== undefined &&
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    rawLat >= -90 &&
    rawLat <= 90 &&
    rawLng >= -180 &&
    rawLng <= 180;
  const lat = hasValidCoords ? rawLat : undefined;
  const lng = hasValidCoords ? rawLng : undefined;
  const localityLabel = firstParam(sp['locality'])?.trim() || undefined;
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

  const rawListingType = firstParam(sp['listingType'])?.trim().toUpperCase();
  const validListingTypes: readonly ListingType[] = ['SALE', 'RENT', 'GIVEAWAY'];
  const listingType: ListingType | 'ALL' =
    rawListingType && (validListingTypes as readonly string[]).includes(rawListingType)
      ? (rawListingType as ListingType)
      : 'ALL';

  const rawCondition = firstParam(sp['condition'])?.trim().toUpperCase();
  const validConditions: readonly ItemCondition[] = [
    'NEW',
    'LIKE_NEW',
    'GOOD',
    'FAIR',
  ];
  const condition: ItemCondition | 'ALL' =
    rawCondition && (validConditions as readonly string[]).includes(rawCondition)
      ? (rawCondition as ItemCondition)
      : 'ALL';

  const inspectedOnly = firstParam(sp['inspectedOnly']) === 'true';

  const client = createWebApiClient();
  const discovery = await client.loadMarketplaceDiscovery({
    mode: activeMode,
    city: activeCity,
    ...(lat !== undefined && lng !== undefined ? { lat, lng, radiusKm: 25 } : {}),
    ...(searchQuery ? { q: searchQuery } : {}),
    sort,
    ...(minPriceInr !== undefined ? { minPriceInr } : {}),
    ...(maxPriceInr !== undefined ? { maxPriceInr } : {}),
    acceptLanguage: locale,
  });

  const filteredListings = discovery.listings.filter((item) => {
    if (listingType !== 'ALL' && item.listingType !== listingType) {
      return false;
    }
    if (condition !== 'ALL' && item.condition !== condition) {
      return false;
    }
    if (inspectedOnly && !item.isInspected) {
      return false;
    }
    return true;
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
        {...(lat !== undefined ? { lat } : {})}
        {...(lng !== undefined ? { lng } : {})}
        {...(localityLabel ? { localityLabel } : {})}
        viewMode={viewMode}
        searchQuery={searchQuery}
        sort={sort}
        {...(minPriceInr !== undefined ? { minPriceInr } : {})}
        {...(maxPriceInr !== undefined ? { maxPriceInr } : {})}
        listingType={listingType}
        condition={condition}
        inspectedOnly={inspectedOnly}
        listings={filteredListings}
        modes={discovery.modes}
        dataSource={discovery.source}
      />
    </>
  );
}
