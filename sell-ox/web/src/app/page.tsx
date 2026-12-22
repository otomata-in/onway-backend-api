import type { ModeKey, ModeSummaryDto, PublicListingDto } from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  buildLocaleSwitcherModel,
  buildMarketplaceHomeMetadata,
  getLocalizedModeLabel,
  normalizeWebLocale,
  type SupportedWebLocale,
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

export interface MarketplaceHomeViewProps {
  readonly locale?: SupportedWebLocale;
  readonly activeMode?: ModeKey;
  readonly activeCity?: WebCityKey | 'all';
  readonly viewMode?: DiscoveryViewMode;
  readonly searchQuery?: string;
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
  const qs = sp.toString();
  return qs ? `/?${qs}` : '/';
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
  listings = FALLBACK_PUBLIC_LISTINGS,
  modes = FALLBACK_PUBLIC_MODES,
}: MarketplaceHomeViewProps) {
  const switcher = buildLocaleSwitcherModel({
    locale,
    pathname: '/',
    query: {
      ...(activeMode !== 'all' ? { mode: activeMode } : {}),
      ...(activeCity !== 'all' ? { city: activeCity } : {}),
      ...(viewMode !== 'grid' ? { view: viewMode } : {}),
      ...(searchQuery ? { q: searchQuery } : {}),
    },
  });
  const { catalog } = switcher;
  const activeHub = activeCity !== 'all' ? resolveCityHub(activeCity) : null;

  return (
    <div
      lang={switcher.activeMetadata.bcp47}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      {/* Hero + 5-Language Switcher */}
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
              {switcher.options.map((opt) => (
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
                  </Link>
                </li>
              ))}
            </ul>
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
                flex: 1,
                minWidth: '220px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #94A3B8',
                fontSize: '14px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#1E3A8A',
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
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link
                href={buildDiscoveryHref({
                  lang: locale,
                  mode: activeMode,
                  city: activeCity,
                  view: 'grid',
                  q: searchQuery,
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
            return (
              <li key={m.key}>
                <Link
                  href={buildDiscoveryHref({
                    lang: locale,
                    mode: m.key,
                    city: activeCity,
                    view: viewMode,
                    q: searchQuery,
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
                    backgroundColor: selected ? '#1E3A8A' : '#F1F5F9',
                    color: selected ? '#FFFFFF' : '#0F172A',
                    border: `1px solid ${selected ? '#1E3A8A' : '#CBD5E1'}`,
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
                  {item.price.shortFormatted} — {item.title}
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
              No active listings matched this filter combination.{' '}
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
              const detailHref = `/listing/${encodeURIComponent(item.id)}${
                locale !== 'en' ? `?lang=${locale}` : ''
              }`;

              return (
                <article
                  key={item.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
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
                          color: '#334155',
                          backgroundColor: '#F1F5F9',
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

                    <div
                      style={{
                        fontSize: '24px',
                        fontWeight: 800,
                        color: '#0F172A',
                        marginTop: '12px',
                      }}
                    >
                      {item.price.formatted}
                      {item.price.negotiable ? (
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#475569',
                            marginLeft: '8px',
                          }}
                        >
                          Negotiable
                        </span>
                      ) : null}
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
                      <strong>{item.localityName}</strong>, {item.district}
                    </div>
                    <Link
                      href={detailHref}
                      style={{
                        padding: '7px 13px',
                        borderRadius: '8px',
                        backgroundColor: '#1E3A8A',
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
  return buildMarketplaceHomeMetadata(locale);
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

  const client = createWebApiClient();
  const discovery = await client.loadMarketplaceDiscovery({
    mode: activeMode,
    city: activeCity,
    ...(searchQuery ? { q: searchQuery } : {}),
    acceptLanguage: locale,
  });

  return (
    <MarketplaceHomeView
      locale={locale}
      activeMode={activeMode}
      activeCity={activeCity}
      viewMode={viewMode}
      searchQuery={searchQuery}
      listings={discovery.listings}
      modes={discovery.modes}
      dataSource={discovery.source}
    />
  );
}

