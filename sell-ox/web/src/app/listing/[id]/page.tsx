import {
  computeMaxReservationHoldInr,
  type PublicListingDto,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ListingInteractiveActions } from '../../../components/ListingInteractiveActions';
import { MODE_THEMES } from '../../../lib/consumerApi';
import {
  buildCanonicalListingUrl,
  buildListingPageMetadata,
  buildLocaleSwitcherModel,
  buildNativeAppDeepLink,
  generateListingJsonLd,
  getLocalizedModeLabel,
  normalizeWebLocale,
  serializeJsonLdForScript,
  type SupportedWebLocale,
} from '../../../lib/seoMetadata';
import { createWebApiClient } from '../../../lib/webApiClient';

export interface ListingDetailViewProps {
  readonly listing: PublicListingDto;
  readonly locale?: SupportedWebLocale;
}

function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function describeFairPriceVerdict(
  verdict: PublicListingDto['fairPriceVerdict'],
): {
  readonly title: string;
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
} {
  switch (verdict) {
    case 'GOOD':
      return {
        title: 'Fair-Price Verdict: Great Deal (Below Local Median)',
        bg: '#ECFDF5',
        fg: '#065F46',
        border: '#6EE7B7',
      };
    case 'FAIR':
      return {
        title: 'Fair-Price Verdict: Fair Market Price',
        bg: '#EFF6FF',
        fg: '#1E40AF',
        border: '#93C5FD',
      };
    case 'HIGH':
      return {
        title: 'Fair-Price Verdict: Above Neighbourhood Median',
        bg: '#FFFBEB',
        fg: '#92400E',
        border: '#FCD34D',
      };
    default:
      return {
        title: 'Fair-Price Verdict: Community Giveaway / Unrated',
        bg: '#F1F5F9',
        fg: '#334155',
        border: '#CBD5E1',
      };
  }
}

const INTERNAL_HIDDEN_ATTRIBUTE_KEYS = new Set([
  'area_sqft_normalized',
  'pricing_basis',
  'price_unit',
  'price_per_unit_inr',
  'external_video_url',
  'youtube_video_url',
  'privacy_radius_m',
]);

const DETAIL_OSM_TILE_SIZE = 256;
const DETAIL_MAP_WIDTH = 560;
const DETAIL_MAP_HEIGHT = 280;

function detailLngToWorldX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * DETAIL_OSM_TILE_SIZE * Math.pow(2, zoom);
}

function detailLatToWorldY(lat: number, zoom: number): number {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const rad = (clamped * Math.PI) / 180;
  const merc = Math.log(Math.tan(Math.PI / 4 + rad / 2));
  return ((1 - merc / Math.PI) / 2) * DETAIL_OSM_TILE_SIZE * Math.pow(2, zoom);
}

function detailMetersPerPixel(lat: number, zoom: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}

interface DetailExternalVideo {
  readonly url: string;
  readonly platform: 'youtube' | 'instagram' | 'facebook' | 'other';
  readonly badgeLabel: string;
  readonly ctaLabel: string;
  readonly thumbnailUrl: string | null;
}

function resolveListingExternalVideo(
  attributes: Readonly<Record<string, unknown>> | undefined,
): DetailExternalVideo | null {
  const raw =
    typeof attributes?.external_video_url === 'string' &&
    attributes.external_video_url.trim().length > 0
      ? attributes.external_video_url.trim()
      : typeof attributes?.youtube_video_url === 'string' &&
          attributes.youtube_video_url.trim().length > 0
        ? attributes.youtube_video_url.trim()
        : null;
  if (!raw) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const pathname = parsed.pathname;

  if (
    host === 'youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId: string | null = null;
    if (host === 'youtu.be') {
      const seg = pathname.split('/').filter(Boolean)[0];
      if (seg && /^[A-Za-z0-9_-]{6,20}$/.test(seg)) {
        videoId = seg;
      }
    } else {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{6,20}$/.test(vParam)) {
        videoId = vParam;
      } else {
        const match = pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{6,20})/);
        if (match?.[1]) {
          videoId = match[1];
        }
      }
    }
    return {
      url: raw,
      platform: 'youtube',
      badgeLabel: 'YouTube Video',
      ctaLabel: 'Watch Video Walkthrough on YouTube ↗',
      thumbnailUrl: videoId
        ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
        : null,
    };
  }

  if (host === 'instagram.com' || host === 'instagr.am') {
    return {
      url: raw,
      platform: 'instagram',
      badgeLabel: 'Instagram Reels',
      ctaLabel: 'Watch Reel on Instagram ↗',
      thumbnailUrl: null,
    };
  }

  if (host === 'facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
    return {
      url: raw,
      platform: 'facebook',
      badgeLabel: 'Facebook Video',
      ctaLabel: 'Watch Video on Facebook ↗',
      thumbnailUrl: null,
    };
  }

  return {
    url: raw,
    platform: 'other',
    badgeLabel: 'External Video',
    ctaLabel: 'Watch Listing Video ↗',
    thumbnailUrl: null,
  };
}

function buildDetailOsmMapModel(params: {
  readonly publicPoint: { readonly lat: number; readonly lng: number };
  readonly locationPrecision: PublicListingDto['locationPrecision'];
  readonly boundary: PublicListingDto['boundary'];
  readonly approxRadiusMeters: number;
}) {
  const ring =
    params.locationPrecision === 'EXACT' &&
    params.boundary &&
    Array.isArray(params.boundary.coordinates?.[0]) &&
    params.boundary.coordinates[0].length >= 3
      ? params.boundary.coordinates[0]
      : null;

  let centerLat = params.publicPoint.lat;
  let centerLng = params.publicPoint.lng;
  let zoom = 15;

  if (ring) {
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const coord of ring) {
      const lng = coord[0];
      const lat = coord[1];
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
    centerLat = (minLat + maxLat) / 2;
    centerLng = (minLng + maxLng) / 2;
    zoom = 17;
    for (let z = 18; z >= 13; z -= 1) {
      const spanX =
        detailLngToWorldX(maxLng, z) - detailLngToWorldX(minLng, z);
      const spanY =
        detailLatToWorldY(minLat, z) - detailLatToWorldY(maxLat, z);
      if (spanX <= DETAIL_MAP_WIDTH * 0.68 && spanY <= DETAIL_MAP_HEIGHT * 0.68) {
        zoom = z;
        break;
      }
    }
  } else if (params.locationPrecision === 'EXACT') {
    zoom = 16;
  } else if (params.approxRadiusMeters >= 2000) {
    zoom = 12;
  } else if (params.approxRadiusMeters >= 800) {
    zoom = 13;
  } else {
    zoom = 15;
  }

  const centerWorldX = detailLngToWorldX(centerLng, zoom);
  const centerWorldY = detailLatToWorldY(centerLat, zoom);
  const originWorldX = centerWorldX - DETAIL_MAP_WIDTH / 2;
  const originWorldY = centerWorldY - DETAIL_MAP_HEIGHT / 2;
  const maxTileIndex = Math.pow(2, zoom);

  const minTileX = Math.floor(originWorldX / DETAIL_OSM_TILE_SIZE);
  const maxTileX = Math.floor(
    (originWorldX + DETAIL_MAP_WIDTH) / DETAIL_OSM_TILE_SIZE,
  );
  const minTileY = Math.floor(originWorldY / DETAIL_OSM_TILE_SIZE);
  const maxTileY = Math.floor(
    (originWorldY + DETAIL_MAP_HEIGHT) / DETAIL_OSM_TILE_SIZE,
  );

  const tiles: Array<{
    readonly key: string;
    readonly url: string;
    readonly x: number;
    readonly y: number;
  }> = [];

  for (let tx = minTileX; tx <= maxTileX; tx += 1) {
    for (let ty = minTileY; ty <= maxTileY; ty += 1) {
      if (ty < 0 || ty >= maxTileIndex) continue;
      const wrappedTx = ((tx % maxTileIndex) + maxTileIndex) % maxTileIndex;
      tiles.push({
        key: `${zoom}-${tx}-${ty}`,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedTx}/${ty}.png`,
        x: tx * DETAIL_OSM_TILE_SIZE - originWorldX,
        y: ty * DETAIL_OSM_TILE_SIZE - originWorldY,
      });
    }
  }

  const toCanvas = (lat: number, lng: number) => ({
    x: detailLngToWorldX(lng, zoom) - originWorldX,
    y: detailLatToWorldY(lat, zoom) - originWorldY,
  });

  const pinCanvas = toCanvas(params.publicPoint.lat, params.publicPoint.lng);
  const polygonPoints = ring
    ? ring.map(([lng, lat]) => toCanvas(lat, lng))
    : null;
  const metersPerPx = detailMetersPerPixel(centerLat, zoom);
  const circleRadiusPx = Math.max(
    26,
    Math.min(115, params.approxRadiusMeters / metersPerPx),
  );

  return {
    zoom,
    centerLat,
    centerLng,
    tiles,
    pinCanvas,
    polygonPoints,
    circleRadiusPx,
  };
}

export function ListingDetailView({
  listing,
  locale = 'en',
}: ListingDetailViewProps) {
  const pathname = `/listing/${encodeURIComponent(listing.id)}`;
  const switcher = buildLocaleSwitcherModel({
    locale,
    pathname,
  });
  const { catalog } = switcher;

  const jsonLd = generateListingJsonLd(listing, locale);
  const canonicalUrl = buildCanonicalListingUrl(listing.id);
  const nativeAppDeepLink = buildNativeAppDeepLink(listing.id);
  const verdictMeta = describeFairPriceVerdict(listing.fairPriceVerdict);
  const maxTokenHoldInr = computeMaxReservationHoldInr(listing.price.amountInr);
  const rawPrivacyRadiusAttr =
    typeof listing.attributes?.privacy_radius_m === 'number' &&
    Number.isFinite(listing.attributes.privacy_radius_m) &&
    listing.attributes.privacy_radius_m > 0
      ? listing.attributes.privacy_radius_m
      : null;
  const radiusMeters =
    listing.approxRadiusMeters ?? rawPrivacyRadiusAttr ?? 400;
  const modeTheme = MODE_THEMES[listing.modeKey] ?? MODE_THEMES.all;
  const externalVideo = resolveListingExternalVideo(listing.attributes);
  const osmMap = buildDetailOsmMapModel({
    publicPoint: listing.publicPoint,
    locationPrecision: listing.locationPrecision,
    boundary: listing.boundary,
    approxRadiusMeters: radiusMeters,
  });
  const radiusLabel =
    radiusMeters >= 1000
      ? `${(radiusMeters / 1000).toFixed(radiusMeters % 1000 === 0 ? 0 : 1)} km`
      : `${radiusMeters}m`;
  const attributeEntries = Object.entries(listing.attributes ?? {}).filter(
    ([key, val]) =>
      !INTERNAL_HIDDEN_ATTRIBUTE_KEYS.has(key) &&
      val !== null &&
      val !== undefined &&
      String(val) !== '',
  );

  return (
    <article
      lang={switcher.activeMetadata.bcp47}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLdForScript(jsonLd),
        }}
      />

      {/* Breadcrumb + 5-Language Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <nav aria-label="Breadcrumb">
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              color: '#334155',
            }}
          >
            <li>
              <Link
                href={locale !== 'en' ? `/?lang=${locale}` : '/'}
                style={{ color: '#5B3FC0', fontWeight: 700 }}
              >
                Sell-Ox
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/?mode=${listing.modeKey}${locale !== 'en' ? `&lang=${locale}` : ''}`}
                style={{ color: '#5B3FC0', fontWeight: 600 }}
              >
                {getLocalizedModeLabel(listing.modeKey, locale)}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" style={{ fontWeight: 600 }}>
              {listing.publicCode}
            </li>
          </ol>
        </nav>

        <nav aria-label="Listing Language Switcher">
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap',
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
                    padding: '5px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    backgroundColor: opt.active ? '#7459D9' : '#FFFFFF',
                    color: opt.active ? '#FFFFFF' : '#0F172A',
                    border: `1px solid ${opt.active ? '#7459D9' : '#CBD5E1'}`,
                  }}
                >
                  {opt.nativeName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Main Listing Card + Actions Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        <section
          aria-labelledby="listing-detail-title"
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
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                backgroundColor: modeTheme.softBg,
                color: modeTheme.accent,
                border: `1px solid ${modeTheme.border}`,
              }}
            >
              {listing.publicCode} · {listing.categoryKey}
            </span>

            {listing.isInspected ? (
              <span
                data-testid="inspected-badge"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '4px 11px',
                  borderRadius: '999px',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  border: '1px solid #6EE7B7',
                }}
              >
                ✓ Inspected · {catalog['chrome.inspectedBadge']}
              </span>
            ) : null}

            {listing.condition ? (
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#EFF6FF',
                  color: '#1E40AF',
                }}
              >
                Condition: {listing.condition.replace('_', ' ')}
              </span>
            ) : null}
          </div>

          <h1
            id="listing-detail-title"
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: 800,
              color: '#0F172A',
              lineHeight: 1.3,
            }}
          >
            {listing.title}
          </h1>

          {listing.categoryKey === 'real_estate.land' &&
          listing.price.pricePerUnit ? (
            <div
              data-testid="detail-land-unit-price"
              style={{
                marginTop: '14px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 800,
                  color: '#047857',
                }}
              >
                {listing.price.pricePerUnit.formatted}
              </span>
              <span
                style={{
                  fontSize: '15.5px',
                  fontWeight: 800,
                  color: '#0F172A',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #6EE7B7',
                }}
              >
                Total: {listing.price.formatted}
              </span>
              {listing.price.negotiable ? (
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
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
                marginTop: '14px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 800,
                  color: '#0F172A',
                }}
              >
                {listing.price.formatted}
              </span>
              {listing.price.pricePerUnit ? (
                <span
                  data-testid="detail-secondary-unit-price"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: '#0F172A',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    backgroundColor: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                  }}
                >
                  {listing.price.pricePerUnit.formatted}
                </span>
              ) : null}
              {listing.price.negotiable ? (
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#475569',
                  }}
                >
                  Negotiable
                </span>
              ) : null}
            </div>
          )}

          {/* Fair-Price Badge & Comparable Band */}
          <div
            data-testid="fair-price-badge"
            style={{
              marginTop: '16px',
              padding: '14px 16px',
              borderRadius: '12px',
              backgroundColor: verdictMeta.bg,
              color: verdictMeta.fg,
              border: `1px solid ${verdictMeta.border}`,
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '14px' }}>
              {verdictMeta.title}
            </div>
            {listing.fairPriceBand ? (
              <p style={{ margin: '6px 0 0', fontSize: '13px' }}>
                {listing.fairPriceBand.explanation}{' '}
                {listing.fairPriceBand.bandMinInr !== null &&
                listing.fairPriceBand.bandMaxInr !== null ? (
                  <strong>
                    (Local band: ₹
                    {listing.fairPriceBand.bandMinInr.toLocaleString('en-IN')} –
                    ₹{listing.fairPriceBand.bandMaxInr.toLocaleString('en-IN')})
                  </strong>
                ) : null}
              </p>
            ) : null}
          </div>

          {/* External Video Card (YouTube / Instagram Reels / Facebook Video) */}
          {externalVideo ? (
            <section
              aria-labelledby="listing-video-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-video-heading"
                style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 700 }}
              >
                Video Walkthrough
              </h2>
              <a
                href={externalVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="external-video-card"
                style={{
                  display: 'block',
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  textDecoration: 'none',
                  border: '1px solid #CBD5E1',
                  background:
                    externalVideo.platform === 'instagram'
                      ? 'linear-gradient(135deg, #833AB4 0%, #FD1D1D 52%, #F77737 100%)'
                      : externalVideo.platform === 'facebook'
                        ? 'linear-gradient(135deg, #1877F2 0%, #0A53B0 100%)'
                        : 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                }}
              >
                {externalVideo.thumbnailUrl ? (
                  <img
                    src={externalVideo.thumbnailUrl}
                    alt={`${listing.title} video thumbnail`}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : null}

                {/* Dark readability scrim */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: externalVideo.thumbnailUrl
                      ? 'linear-gradient(180deg, rgba(15,23,42,0.28) 0%, rgba(15,23,42,0.18) 45%, rgba(15,23,42,0.78) 100%)'
                      : 'linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.45) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '14px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(15, 23, 42, 0.78)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      🎬 {externalVideo.badgeLabel}
                    </span>
                    <span
                      style={{
                        padding: '4px 9px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        color: '#FFFFFF',
                        fontSize: '11.5px',
                        fontWeight: 700,
                      }}
                    >
                      Opens in new tab ↗
                    </span>
                  </div>

                  {/* Center Play Icon */}
                  <div
                    style={{
                      alignSelf: 'center',
                      width: '62px',
                      height: '62px',
                      borderRadius: '999px',
                      backgroundColor:
                        externalVideo.platform === 'youtube'
                          ? '#DC2626'
                          : 'rgba(255, 255, 255, 0.25)',
                      border: '2px solid rgba(255, 255, 255, 0.9)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.45)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        color: '#FFFFFF',
                        fontSize: '24px',
                        marginLeft: '4px',
                        lineHeight: 1,
                      }}
                    >
                      ▶
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 800,
                    }}
                  >
                    <span>{externalVideo.ctaLabel}</span>
                  </div>
                </div>
              </a>
            </section>
          ) : null}

          {/* Key Specifications */}
          {listing.cardSpecs.length > 0 ? (
            <section
              aria-labelledby="listing-specs-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-specs-heading"
                style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 700 }}
              >
                Highlights &amp; Verified Attributes
              </h2>
              <dl
                style={{
                  margin: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '10px',
                }}
              >
                {listing.cardSpecs.map((spec) => (
                  <div
                    key={spec.key}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <dt
                      style={{
                        fontSize: '12px',
                        color: '#475569',
                        fontWeight: 600,
                      }}
                    >
                      {spec.label}
                    </dt>
                    <dd
                      style={{
                        margin: '4px 0 0',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      {spec.valueText}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section
            aria-labelledby="listing-description-heading"
            style={{ marginTop: '20px' }}
          >
            <h2
              id="listing-description-heading"
              style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 700 }}
            >
              Description
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: '15px',
                color: '#1E293B',
                lineHeight: 1.6,
              }}
            >
              {listing.description ??
                `${listing.title} available in ${listing.localityName}, ${listing.district}.`}
            </p>
          </section>

          {attributeEntries.length > 0 ? (
            <section
              aria-labelledby="listing-schema-attributes-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-schema-attributes-heading"
                style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 700 }}
              >
                Full Category Specifications
              </h2>
              <dl
                style={{
                  margin: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '8px',
                }}
              >
                {attributeEntries.map(([attrKey, attrVal]) => (
                  <div
                    key={attrKey}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <dt
                      style={{
                        fontSize: '11.5px',
                        color: '#64748B',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {attrKey.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                    </dt>
                    <dd
                      style={{
                        margin: '2px 0 0',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      {Array.isArray(attrVal)
                        ? attrVal.join(', ')
                        : typeof attrVal === 'boolean'
                          ? attrVal
                            ? 'Yes'
                            : 'No'
                          : String(attrVal)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <div style={{ marginTop: '24px' }}>
            <ListingInteractiveActions
              listingId={listing.id}
              publicCode={listing.publicCode}
              modeKey={listing.modeKey}
              title={listing.title}
              askingPriceInr={listing.price.amountInr}
              localityName={listing.localityName}
              district={listing.district}
              state={listing.state}
              sellerId={listing.seller.id}
              sellerDisplayName={listing.seller.displayName}
              initialFairPriceBand={listing.fairPriceBand ?? null}
            />
          </div>
        </section>

        {/* Right Column: Universal Link CTA, Fuzzed Map Summary, Seller & Safety */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <section
            aria-labelledby="app-deeplink-cta-heading"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              padding: '22px',
            }}
          >
            <h2
              id="app-deeplink-cta-heading"
              style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800 }}
            >
              Chat, Make an Offer &amp; Schedule a SafeMeetSpot Visit
            </h2>
            <p
              style={{
                margin: '0 0 16px',
                fontSize: '13px',
                color: '#334155',
              }}
            >
              Seller phone numbers and private chat stay end-to-end protected
              inside Sell-Ox. Launch this exact listing via universal link:
            </p>

            <a
              href={canonicalUrl}
              data-native-deeplink={nativeAppDeepLink}
              style={{
                display: 'block',
                textAlign: 'center',
                padding: '13px 18px',
                borderRadius: '10px',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '15px',
              }}
            >
              Open in Sell-Ox App
            </a>

            <div
              style={{
                marginTop: '10px',
                fontSize: '12px',
                color: '#475569',
                wordBreak: 'break-all',
              }}
            >
              Universal Link: <code>{canonicalUrl}</code>
            </div>

            {maxTokenHoldInr > 0 ? (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                  color: '#1E293B',
                }}
              >
                <strong>{catalog['chrome.reserveWithToken']}:</strong> Up to ₹
                {maxTokenHoldInr.toLocaleString('en-IN')} (capped at 5% / max
                ₹25,000, released only after 6-digit handover PIN verification).
              </div>
            ) : null}

            <div
              style={{
                marginTop: '10px',
                padding: '12px',
                borderRadius: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #CBD5E1',
                fontSize: '12px',
                color: '#1E293B',
              }}
            >
              <strong>{catalog['chrome.getPartnerQuote']}:</strong> Verified
              Movers, 140-point Vehicle Inspection &amp; Legal Title checks
              available in {listing.district}.
            </div>
          </section>

          {/* Interactive OSM Map + Plot Boundary / Privacy Circle Preview */}
          <section
            aria-labelledby="fuzzed-neighbourhood-heading"
            data-testid="listing-osm-map-card"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '16px 18px 12px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <h2
                  id="fuzzed-neighbourhood-heading"
                  style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0F172A' }}
                >
                  {osmMap.polygonPoints
                    ? 'Exact Plot Boundary Map'
                    : listing.locationPrecision === 'EXACT'
                      ? 'Exact Location Map'
                      : 'Approximate Neighbourhood Map'}
                </h2>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: osmMap.polygonPoints
                      ? '#ECFDF5'
                      : listing.locationPrecision === 'EXACT'
                        ? '#EFF6FF'
                        : '#F3EFFF',
                    color: osmMap.polygonPoints
                      ? '#047857'
                      : listing.locationPrecision === 'EXACT'
                        ? '#1D4ED8'
                        : '#5B3FC0',
                    border: `1px solid ${
                      osmMap.polygonPoints
                        ? '#6EE7B7'
                        : listing.locationPrecision === 'EXACT'
                          ? '#93C5FD'
                          : '#C4B5FD'
                    }`,
                  }}
                >
                  {osmMap.polygonPoints
                    ? '📐 Plot Boundary'
                    : listing.locationPrecision === 'EXACT'
                      ? '📍 Exact Pin'
                      : `🛡️ ~${radiusLabel} Privacy Radius`}
                </span>
              </div>
              <p
                style={{
                  margin: '6px 0 0',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#334155',
                }}
              >
                {listing.localityName}, {listing.district}, {listing.state}
              </p>
            </div>

            <div style={{ position: 'relative', backgroundColor: '#E2E8F0' }}>
              <svg
                role="img"
                aria-label={
                  osmMap.polygonPoints
                    ? `OpenStreetMap preview with exact plot boundary in ${listing.localityName}`
                    : `OpenStreetMap preview showing ${listing.locationPrecision.toLowerCase()} location in ${listing.localityName}`
                }
                viewBox={`0 0 ${DETAIL_MAP_WIDTH} ${DETAIL_MAP_HEIGHT}`}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                }}
              >
                {osmMap.tiles.map((tile) => (
                  <image
                    key={tile.key}
                    href={tile.url}
                    x={tile.x}
                    y={tile.y}
                    width={DETAIL_OSM_TILE_SIZE}
                    height={DETAIL_OSM_TILE_SIZE}
                  />
                ))}

                {osmMap.polygonPoints ? (
                  <>
                    <polygon
                      points={osmMap.polygonPoints
                        .map((pt) => `${pt.x},${pt.y}`)
                        .join(' ')}
                      fill="rgba(4, 120, 87, 0.28)"
                      stroke="#047857"
                      strokeWidth={3}
                    />
                    {osmMap.polygonPoints.slice(0, -1).map((pt, idx) => (
                      <circle
                        key={`poly-v-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={4.5}
                        fill="#047857"
                        stroke="#FFFFFF"
                        strokeWidth={1.8}
                      />
                    ))}
                  </>
                ) : listing.locationPrecision === 'APPROXIMATE' ? (
                  <circle
                    cx={osmMap.pinCanvas.x}
                    cy={osmMap.pinCanvas.y}
                    r={osmMap.circleRadiusPx}
                    fill="rgba(116, 89, 217, 0.18)"
                    stroke="#7459D9"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                ) : (
                  <circle
                    cx={osmMap.pinCanvas.x}
                    cy={osmMap.pinCanvas.y}
                    r={22}
                    fill="rgba(29, 78, 216, 0.16)"
                    stroke="#1D4ED8"
                    strokeWidth={1.5}
                  />
                )}

                {/* Center / Pin Marker */}
                <circle
                  cx={osmMap.pinCanvas.x}
                  cy={osmMap.pinCanvas.y}
                  r={7.5}
                  fill={osmMap.polygonPoints ? '#047857' : '#7459D9'}
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
              </svg>

              <span
                style={{
                  position: 'absolute',
                  right: '8px',
                  bottom: '8px',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  color: '#334155',
                  fontSize: '10.5px',
                  fontWeight: 600,
                }}
              >
                © OpenStreetMap contributors
              </span>
            </div>

            <div
              style={{
                padding: '12px 18px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: '12.5px',
                  color: '#475569',
                }}
              >
                Location Precision: <strong>{listing.locationPrecision}</strong>
                {listing.locationPrecision === 'APPROXIMATE'
                  ? ` (~${radiusLabel} privacy circle). `
                  : osmMap.polygonPoints
                    ? ' (Verified plot boundary polygon). '
                    : '. '}
                {catalog['safety.approximateLocationNotice']}
              </p>
              <a
                href={`https://www.openstreetmap.org/?mlat=${osmMap.centerLat}&mlon=${osmMap.centerLng}#map=${osmMap.zoom}/${osmMap.centerLat}/${osmMap.centerLng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#5B3FC0',
                  textDecoration: 'underline',
                  alignSelf: 'flex-start',
                }}
              >
                Open area in OpenStreetMap ↗
              </a>
            </div>
          </section>

          {/* Seller Profile Summary (Zero PII) */}
          <section
            aria-labelledby="seller-trust-heading"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px',
              }}
            >
              <h2
                id="seller-trust-heading"
                style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
              >
                <Link
                  href={`/seller/${encodeURIComponent(listing.seller.id)}`}
                  style={{ color: '#0F172A', textDecoration: 'none' }}
                >
                  {listing.seller.displayName}
                </Link>
              </h2>
              {listing.seller.isProSeller ? (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                    border: '1px solid #A5B4FC',
                  }}
                >
                  PRO Seller
                </span>
              ) : null}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '8px',
              }}
            >
              {listing.seller.verifications.map((v) => (
                <span
                  key={v}
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #6EE7B7',
                  }}
                >
                  ✓ {v}
                </span>
              ))}
            </div>
            <div style={{ fontSize: '13px', color: '#334155', marginBottom: '10px' }}>
              {listing.seller.ratingAvg !== null
                ? `★ ${listing.seller.ratingAvg.toFixed(1)} (${listing.seller.ratingCount} reviews)`
                : 'New community member'}
            </div>
            <Link
              href={`/seller/${encodeURIComponent(listing.seller.id)}`}
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 700,
                color: '#5B3FC0',
                textDecoration: 'underline',
              }}
            >
              View Seller Profile, Active Listings &amp; Verified Reviews →
            </Link>
          </section>

          {/* Localized Safety Checklist */}
          <aside
            aria-label="Buyer Safety Checklist"
            style={{
              backgroundColor: '#FFFBEB',
              border: '1px solid #F59E0B',
              borderRadius: '14px',
              padding: '16px 18px',
              color: '#78350F',
              fontSize: '13px',
            }}
          >
            <strong style={{ display: 'block', marginBottom: '6px' }}>
              Safe Handover Checklist
            </strong>
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              <li>{catalog['safety.meetInPublic']}</li>
              <li>{catalog['safety.noAdvancePayment']}</li>
              <li>{catalog['safety.neverShareOtp']}</li>
            </ul>
          </aside>
        </div>
      </div>
    </article>
  );
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  const client = createWebApiClient();
  const { listing } = await client.loadListingDetail(id, locale);
  if (!listing) {
    return {
      title: 'Listing Not Found | Sell-Ox',
    };
  }
  return buildListingPageMetadata(listing, locale);
}

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  const client = createWebApiClient();
  const { listing } = await client.loadListingDetail(id, locale);

  if (!listing) {
    notFound();
  }

  return <ListingDetailView listing={listing} locale={locale} />;
}
