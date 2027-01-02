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
import { HomeFeedNotice, HomeListingsBoard } from '../components/HomeListingsBoard';
import { HomeSearchBar } from '../components/HomeSearchBar';
import { MODE_THEMES } from '../lib/consumerApi';
import {
  buildLocaleSwitcherModel,
  buildMarketplaceHomeMetadata,
  getLocalizedModeLabel,
  normalizeWebLocale,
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
  /** `/?focus=search`, the app's Search screen on mobile. */
  readonly searchView?: boolean;
}

function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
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
  searchView = false,
}: MarketplaceHomeViewProps) {
  const activeModeTheme = MODE_THEMES[activeMode] ?? MODE_THEMES.all;
  const switcher = buildLocaleSwitcherModel({
    locale,
    pathname: '/',
    query: {
      ...(activeMode !== 'all' ? { mode: activeMode } : {}),
      ...(activeCity !== 'all' ? { city: activeCity } : {}),
      ...(lat !== undefined && lng !== undefined
        ? {
            lat: String(lat),
            lng: String(lng),
            ...(localityLabel ? { locality: localityLabel } : {}),
          }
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
  const activePanCity =
    activeCity !== 'all' ? resolvePanIndiaCity(activeCity) : null;
  const hasGpsFilter = lat !== undefined && lng !== undefined;
  const exploreHref = buildExploreMapHref({
    mode: activeMode,
    city: activeCity,
    ...(hasGpsFilter ? { lat, lng } : {}),
    q: searchQuery,
    sort: searchQuery && sort === 'relevance' ? 'newest' : sort,
    minPriceInr,
    maxPriceInr,
  });

  const langQuery = locale !== 'en' ? `lang=${locale}` : '';
  const clearHref = langQuery ? `/?${langQuery}` : '/';
  const widenHref = (() => {
    if (!activePanCity && !hasGpsFilter) {
      return null;
    }
    const sp = new URLSearchParams(langQuery);
    if (activeMode !== 'all') sp.set('mode', activeMode);
    if (searchQuery) sp.set('q', searchQuery);
    if (sort !== (searchQuery ? 'relevance' : 'newest')) sp.set('sort', sort);
    if (minPriceInr !== undefined) sp.set('minPrice', String(minPriceInr));
    if (maxPriceInr !== undefined) sp.set('maxPrice', String(maxPriceInr));
    if (listingType !== 'ALL') sp.set('listingType', listingType);
    if (condition !== 'ALL') sp.set('condition', condition);
    if (inspectedOnly) sp.set('inspectedOnly', 'true');
    const qs = sp.toString();
    return qs ? `/?${qs}` : '/';
  })();
  // Client navigation (mode sheet, back button) keeps the page mounted; a new key
  // makes the search bar start from the filters in the URL again.
  const filterKey = [
    activeMode, activeCity, lat, lng, searchQuery, sort, minPriceInr, maxPriceInr,
    listingType, condition, inspectedOnly,
  ].join('|');

  return (
    <div
      className="sx-home-page"
      data-search-view={searchView}
      lang={switcher.activeMetadata.bcp47}
      dir={switcher.activeMetadata.dir}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      {/* Compact Header + 2-Row Unified Search Capsule & Filter Strip */}
      <section
        className="sx-home-controls"
        aria-labelledby="marketplace-hero-heading"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          className="sx-page-heading"
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <h1
              id="marketplace-hero-heading"
              style={{
                margin: 0,
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--sx-ink, #0F172A)',
                letterSpacing: '-0.02em',
              }}
            >
              {catalog['nav.explore']} · Sell-Ox
            </h1>
            {!switcher.activeMetadata.reviewed ? (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
                  color: 'var(--sx-ink-muted, #64748B)',
                  border: '1px solid var(--sx-border-subtle, #E2E8F0)',
                }}
              >
                {switcher.activeMetadata.nativeName} (Beta)
              </span>
            ) : null}
          </div>
          <span
            style={{
              fontSize: '12px',
              color: 'var(--sx-ink-muted, #64748B)',
            }}
          >
            {catalog['safety.approximateLocationNotice']}
          </span>
        </div>

        <HomeSearchBar
          key={filterKey}
          searchView={searchView}
          {...(dataSource === 'live_api' ? { resultCount: listings.length } : {})}
          locale={locale}
          activeMode={activeMode}
          activeCity={activeCity}
          viewMode={viewMode}
          {...(lat !== undefined ? { initialLat: lat } : {})}
          {...(lng !== undefined ? { initialLng: lng } : {})}
          {...(localityLabel ? { initialLocalityLabel: localityLabel } : {})}
          initialQuery={searchQuery}
          initialSort={sort}
          {...(minPriceInr !== undefined
            ? { initialMinPriceInr: minPriceInr }
            : {})}
          {...(maxPriceInr !== undefined
            ? { initialMaxPriceInr: maxPriceInr }
            : {})}
          initialListingType={listingType}
          initialCondition={condition}
          initialInspectedOnly={inspectedOnly}
          searchPlaceholder="Search cars, plots, phones, furniture…"
          submitLabel={catalog['nav.browse']}
          accentColor={activeModeTheme.accent}
          modes={modes}
          exploreHref={exploreHref}
        />
      </section>

      {/* Optional Map Preview Panel (only when ?view=map is explicitly visited) */}
      {viewMode === 'map' ? (
        <section
          className={searchView ? 'sx-desktop-only' : undefined}
          aria-labelledby="neighbourhood-map-preview-heading"
          style={{
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
            color: 'var(--sx-ink, #0F172A)',
            borderRadius: '14px',
            padding: '18px 20px',
            border: '1px solid var(--sx-border, #CBD5E1)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div>
              <h2
                id="neighbourhood-map-preview-heading"
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--sx-ink, #0F172A)',
                }}
              >
                Hyperlocal Fuzzed-Pin Map Preview ·{' '}
                {activePanCity
                  ? `${activePanCity.label}, ${activePanCity.state}`
                  : localityLabel
                    ? localityLabel
                    : 'India'}
              </h2>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '12.5px',
                  color: 'var(--sx-ink-muted, #64748B)',
                }}
              >
                Every pin uses a deterministic 250–600m privacy annulus around
                the neighbourhood center.
              </p>
            </div>
            <Link
              href={exploreHref}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'var(--sx-brand, #7459D9)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Open Full Interactive Map →
            </Link>
          </div>

          <div
            style={{
              marginTop: '14px',
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: '10px',
            }}
          >
            {listings.map((item) => (
              <div
                key={`map-pin-${item.id}`}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface-subtle, #F8FAFC)',
                  border: '1px solid var(--sx-border-subtle, #E2E8F0)',
                }}
              >
                <div
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--sx-brand, #7459D9)',
                    fontWeight: 700,
                  }}
                >
                  ~{item.approxRadiusMeters ?? 400}m Privacy Circle ·{' '}
                  {item.localityName}
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    marginTop: '4px',
                    color: 'var(--sx-ink, #0F172A)',
                  }}
                >
                  {item.categoryKey === 'real_estate.land' &&
                  item.price.pricePerUnit
                    ? `${item.price.pricePerUnit.formatted} (Total: ${item.price.formatted})`
                    : item.price.shortFormatted}{' '}
                  — {item.title}
                </div>
                <div
                  style={{
                    marginTop: '6px',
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
        </section>
      ) : null}

      {/* Listing Cards Grid — Immediately Above the Fold */}
      <section
        className={searchView ? 'sx-desktop-only' : undefined}
        aria-labelledby="active-listings-heading"
      >
        <div
          className="sx-page-heading"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <h2
            id="active-listings-heading"
            style={{
              margin: 0,
              fontSize: '18px',
              fontWeight: 800,
              color: 'var(--sx-ink, #0F172A)',
            }}
          >
            {getLocalizedModeLabel(activeMode, locale)} ({listings.length})
          </h2>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '3px 10px',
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
            {dataSource === 'live_api'
              ? '● Live /v1 Feed'
              : '○ Listings unavailable'}
          </span>
        </div>

        {listings.length === 0 ? (
          <>
          <HomeFeedNotice
            failed={dataSource !== 'live_api'}
            areaLabel={
              hasGpsFilter ? (localityLabel ?? null) : (activePanCity?.label ?? null)
            }
            widenHref={widenHref}
            clearHref={clearHref}
          />
          <div
            className="sx-desktop-only"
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
          </>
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
        className="sx-desktop-only"
        aria-label="Marketplace Safety and Compliance Notice"
        style={{
          backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
          border: '1px solid var(--sx-warning, #D97706)',
          borderRadius: '14px',
          padding: '16px 18px',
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
  const { alternates: _alternates, ...metadata } =
    buildMarketplaceHomeMetadata(locale);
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
      : searchQuery
        ? 'relevance' // The API ignores the search text under any other sort.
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
  const validListingTypes: readonly ListingType[] = [
    'SALE',
    'RENT',
    'GIVEAWAY',
  ];
  const listingType: ListingType | 'ALL' =
    rawListingType &&
    (validListingTypes as readonly string[]).includes(rawListingType)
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
    rawCondition &&
    (validConditions as readonly string[]).includes(rawCondition)
      ? (rawCondition as ItemCondition)
      : 'ALL';

  const inspectedOnly = firstParam(sp['inspectedOnly']) === 'true';

  const client = createWebApiClient();
  const discovery = await client.loadMarketplaceDiscovery({
    mode: activeMode,
    city: activeCity,
    ...(lat !== undefined && lng !== undefined
      ? { lat, lng, radiusKm: 25 }
      : {}),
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
    code === 'en'
      ? `${SELLOX_CANONICAL_ORIGIN}/`
      : `${SELLOX_CANONICAL_ORIGIN}/?lang=${code}`;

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
        searchView={firstParam(sp['focus']) === 'search'}
      />
    </>
  );
}
