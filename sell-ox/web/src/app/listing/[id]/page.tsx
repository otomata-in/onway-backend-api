import {
  computeMaxReservationHoldInr,
  type PublicListingDto,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ListingInteractiveActions,
  SellerAvatar,
} from '../../../components/ListingInteractiveActions';
import { ListingModeExtrasBlock } from '../../../components/ListingModeExtrasBlock';
import { ListingPhotoGallery } from '../../../components/ListingPhotoGallery';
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

function formatVerificationBadge(verification: string): string {
  switch (verification.toUpperCase()) {
    case 'PHONE':
      return 'Phone Verified';
    case 'EMAIL':
      return 'Email Verified';
    case 'GOVT_ID':
      return 'ID Verified';
    case 'DEALER_GST':
      return 'Verified Dealer (GST)';
    case 'RERA':
      return 'RERA Verified';
    default:
      return `${verification.replace(/_/g, ' ')} Verified`;
  }
}

function formatRelativePublishedAt(publishedAt: string | null): string | null {
  if (!publishedAt) return null;
  const parsed = new Date(publishedAt);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = Date.now() - parsed.getTime();
  if (diffMs < 0) {
    return `Posted ${parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`;
  }
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `Posted ${Math.max(1, diffMinutes)}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Posted ${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 30) {
    return `Posted ${diffDays}d ago`;
  }
  return `Posted ${parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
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
        bg: 'rgba(5, 150, 105, 0.12)',
        fg: 'var(--sx-success)',
        border: 'rgba(5, 150, 105, 0.45)',
      };
    case 'FAIR':
      return {
        title: 'Fair-Price Verdict: Fair Market Price',
        bg: 'rgba(59, 130, 246, 0.12)',
        fg: 'var(--sx-ink)',
        border: 'rgba(59, 130, 246, 0.4)',
      };
    case 'HIGH':
      return {
        title: 'Fair-Price Verdict: Above Neighbourhood Median',
        bg: 'rgba(217, 119, 6, 0.12)',
        fg: 'var(--sx-warning)',
        border: 'rgba(217, 119, 6, 0.45)',
      };
    default:
      return {
        title: 'Fair-Price Verdict: Community Giveaway / Unrated',
        bg: 'var(--sx-surface-elevated)',
        fg: 'var(--sx-ink-secondary)',
        border: 'var(--sx-border)',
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

  const host = parsed.hostname
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/^m\./, '');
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
        const match = pathname.match(
          /^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{6,20})/,
        );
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

  if (
    host === 'facebook.com' ||
    host === 'fb.watch' ||
    host === 'web.facebook.com'
  ) {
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
      if (
        spanX <= DETAIL_MAP_WIDTH * 0.68 &&
        spanY <= DETAIL_MAP_HEIGHT * 0.68
      ) {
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
  const relativePosted = formatRelativePublishedAt(listing.publishedAt);
  const hasRiskBanner =
    Boolean(listing.riskNotice) ||
    Boolean(listing.riskSignals && listing.riskSignals.length > 0);
  const showStatusBanner =
    listing.status === 'SOLD' || listing.status === 'RESERVED';

  return (
    <article
      lang={switcher.activeMetadata.bcp47}
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      <style>{`
        .sx-detail-grid {
          display: grid;
          grid-template-columns: minmax(0, 65fr) minmax(300px, 35fr);
          gap: 24px;
          align-items: start;
        }
        .sx-detail-sticky-col {
          position: sticky;
          top: 76px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        @media (max-width: 900px) {
          .sx-detail-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 18px;
          }
          .sx-detail-sticky-col {
            position: static;
          }
        }
        @media (max-width: 767px) {
          .sx-detail-grid {
            padding-bottom: 76px;
          }
        }
      `}</style>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLdForScript(jsonLd),
        }}
      />

      {/* Breadcrumb + Language Switcher */}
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
              color: 'var(--sx-ink-secondary)',
            }}
          >
            <li>
              <Link
                href={locale !== 'en' ? `/?lang=${locale}` : '/'}
                style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
              >
                Sell-Ox
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/?mode=${listing.modeKey}${locale !== 'en' ? `&lang=${locale}` : ''}`}
                style={{ color: 'var(--sx-brand)', fontWeight: 600 }}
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
                    backgroundColor: opt.active
                      ? 'var(--sx-brand)'
                      : 'var(--sx-surface)',
                    color: opt.active ? '#FFFFFF' : 'var(--sx-ink)',
                    border: `1px solid ${opt.active ? 'var(--sx-brand)' : 'var(--sx-border)'}`,
                  }}
                >
                  {opt.nativeName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Responsive 65/35 Desktop 2-Column Grid */}
      <div className="sx-detail-grid">
        {/* ================= LEFT COLUMN (65%) ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* SOLD / RESERVED Amber Status Banner */}
          {showStatusBanner ? (
            <div
              role="status"
              data-testid="listing-status-banner"
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                backgroundColor: 'rgba(217, 119, 6, 0.14)',
                border: '1.5px solid var(--sx-warning)',
                color: 'var(--sx-ink)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '14px',
                fontWeight: 700,
              }}
            >
              <span aria-hidden="true" style={{ fontSize: '18px' }}>
                ⚠️
              </span>
              <span>
                {listing.status === 'SOLD'
                  ? 'This listing has been marked as SOLD. Browse similar listings below.'
                  : 'This listing is currently RESERVED by another buyer.'}
              </span>
            </div>
          ) : null}

          {/* Non-Dismissible Risk Notice / Risk Signals Warning Banner */}
          {hasRiskBanner ? (
            <aside
              role="alert"
              data-testid="listing-risk-banner"
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                backgroundColor: 'var(--sx-danger-soft)',
                border: '1.5px solid var(--sx-danger)',
                color: 'var(--sx-ink)',
                fontSize: '13.5px',
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  color: 'var(--sx-danger)',
                  marginBottom: '6px',
                }}
              >
                🛡️ Trust &amp; Safety Advisory
                {listing.riskNotice?.level
                  ? ` (${listing.riskNotice.level} Risk)`
                  : ''}
              </div>
              {listing.riskNotice?.reasons &&
              listing.riskNotice.reasons.length > 0 ? (
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  {listing.riskNotice.reasons.map((reason, idx) => (
                    <li key={`rn-${idx}`}>{reason}</li>
                  ))}
                </ul>
              ) : null}
              {listing.riskSignals && listing.riskSignals.length > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    marginTop: '8px',
                  }}
                >
                  {listing.riskSignals.map((sig, idx) => (
                    <span
                      key={`${sig.signalType}-${idx}`}
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        backgroundColor: 'var(--sx-surface)',
                        border: '1px solid var(--sx-danger)',
                        color: 'var(--sx-danger)',
                      }}
                    >
                      {sig.signalType.replace(/_/g, ' ')} · {sig.riskLevel}
                    </span>
                  ))}
                </div>
              ) : null}
            </aside>
          ) : null}

          {/* Photo Gallery Carousel + Fullscreen Lightbox */}
          <ListingPhotoGallery
            media={listing.media}
            thumbnail={listing.thumbnail}
            title={listing.title}
            status={listing.status}
          />

          {/* External Video Walkthrough Card (YouTube / Instagram Reels / Facebook) */}
          {externalVideo ? (
            <section
              aria-labelledby="listing-video-heading"
              style={{
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-border)',
                borderRadius: '16px',
                padding: '18px 20px',
              }}
            >
              <h2
                id="listing-video-heading"
                style={{
                  margin: '0 0 10px',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                }}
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
                  border: '1px solid var(--sx-border)',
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
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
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

          {/* Main Details Card: Title, Pills, Highlights, Mode Extras, Description, Full Specs */}
          <section
            aria-labelledby="listing-detail-title"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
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
                  backgroundColor: 'var(--sx-brand-soft)',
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
                    backgroundColor: 'rgba(5, 150, 105, 0.14)',
                    color: 'var(--sx-success)',
                    border: '1px solid rgba(5, 150, 105, 0.4)',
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
                    backgroundColor: 'var(--sx-surface-elevated)',
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  Condition: {listing.condition.replace(/_/g, ' ')}
                </span>
              ) : null}

              {listing.openToExchange ? (
                <span
                  data-testid="open-to-exchange-badge"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(116, 89, 217, 0.14)',
                    color: 'var(--sx-brand)',
                    border: '1px solid var(--sx-brand-border)',
                  }}
                >
                  🔄 Open to Exchange
                </span>
              ) : null}
            </div>

            <h1
              id="listing-detail-title"
              style={{
                margin: 0,
                fontSize: '25px',
                fontWeight: 800,
                color: 'var(--sx-ink)',
                lineHeight: 1.3,
              }}
            >
              {listing.title}
            </h1>

            <div
              style={{
                marginTop: '8px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                fontSize: '13px',
                color: 'var(--sx-ink-muted)',
              }}
            >
              <span>
                📍 {listing.localityName}, {listing.district}, {listing.state}
              </span>
              {relativePosted ? <span>🕒 {relativePosted}</span> : null}
            </div>

            {/* Key Highlights / Card Specs */}
            {listing.cardSpecs.length > 0 ? (
              <section
                aria-labelledby="listing-specs-heading"
                style={{ marginTop: '20px' }}
              >
                <h2
                  id="listing-specs-heading"
                  style={{
                    margin: '0 0 10px',
                    fontSize: '16px',
                    fontWeight: 700,
                    color: 'var(--sx-ink)',
                  }}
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
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-border-subtle)',
                      }}
                    >
                      <dt
                        style={{
                          fontSize: '12px',
                          color: 'var(--sx-ink-muted)',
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
                          color: 'var(--sx-ink)',
                        }}
                      >
                        {spec.valueText}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {/* Interactive Mode-Specific Extras Block (Area Converter / EMI Calc / Callouts) */}
            <ListingModeExtrasBlock
              modeKey={listing.modeKey}
              priceInr={listing.price.amountInr}
              attributes={listing.attributes}
            />

            {/* Description */}
            <section
              aria-labelledby="listing-description-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-description-heading"
                style={{
                  margin: '0 0 8px',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                }}
              >
                Description
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: '15px',
                  color: 'var(--sx-ink-secondary)',
                  lineHeight: 1.65,
                  whiteSpace: 'pre-line',
                }}
              >
                {listing.description ??
                  `${listing.title} available in ${listing.localityName}, ${listing.district}.`}
              </p>
            </section>

            {/* Full Category Specifications */}
            {attributeEntries.length > 0 ? (
              <section
                aria-labelledby="listing-schema-attributes-heading"
                style={{ marginTop: '20px' }}
              >
                <h2
                  id="listing-schema-attributes-heading"
                  style={{
                    margin: '0 0 10px',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: 'var(--sx-ink)',
                  }}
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
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-border-subtle)',
                      }}
                    >
                      <dt
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--sx-ink-muted)',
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
                          color: 'var(--sx-ink)',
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
          </section>

          {/* Secondary Interactive Sections: IQR Gauge, Price History, SafeMeetSpots, Partner Quotes, Q&A, Similar */}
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
            status={listing.status}
            publicPoint={listing.publicPoint}
            section="secondary"
          />
        </div>

        {/* ================= RIGHT STICKY COLUMN (35%) ================= */}
        <div className="sx-detail-sticky-col">
          {/* Hero Price + Fair-Price Badge Card */}
          <section
            aria-label="Listing Price and Verdict"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            {listing.categoryKey === 'real_estate.land' &&
            listing.price.pricePerUnit ? (
              <div
                data-testid="detail-land-unit-price"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '28px',
                    fontWeight: 800,
                    color: 'var(--sx-success)',
                  }}
                >
                  {listing.price.pricePerUnit.formatted}
                </span>
                <span
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(5, 150, 105, 0.14)',
                    border: '1px solid rgba(5, 150, 105, 0.4)',
                  }}
                >
                  Total: {listing.price.formatted}
                </span>
                {listing.price.negotiable ? (
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 700,
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    Negotiable
                  </span>
                ) : null}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '28px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                  }}
                >
                  {listing.price.formatted}
                </span>
                {listing.price.pricePerUnit ? (
                  <span
                    data-testid="detail-secondary-unit-price"
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      border: '1px solid var(--sx-border)',
                    }}
                  >
                    {listing.price.pricePerUnit.formatted}
                  </span>
                ) : null}
                {listing.price.negotiable ? (
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    Negotiable
                  </span>
                ) : null}
              </div>
            )}

            {/* Unified Fair-Price Badge */}
            <div
              data-testid="fair-price-badge"
              style={{
                marginTop: '14px',
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: verdictMeta.bg,
                color: verdictMeta.fg,
                border: `1px solid ${verdictMeta.border}`,
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '13.5px' }}>
                {verdictMeta.title}
              </div>
              {listing.fairPriceBand ? (
                <p
                  style={{
                    margin: '5px 0 0',
                    fontSize: '12.5px',
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  {listing.fairPriceBand.explanation}{' '}
                  {listing.fairPriceBand.bandMinInr !== null &&
                  listing.fairPriceBand.bandMaxInr !== null ? (
                    <strong>
                      (Local band: ₹
                      {listing.fairPriceBand.bandMinInr.toLocaleString('en-IN')}{' '}
                      – ₹
                      {listing.fairPriceBand.bandMaxInr.toLocaleString('en-IN')})
                    </strong>
                  ) : null}
                </p>
              ) : null}
            </div>
          </section>

          {/* Primary Interactive Actions (Chat/Offer, Save, Share, Compare, Ask AI, Report Ad) */}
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
            status={listing.status}
            publicPoint={listing.publicPoint}
            section="primary"
          />

          {/* Seller Trust Card (Zero PII) */}
          <section
            aria-labelledby="seller-trust-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <SellerAvatar
                avatarUrl={listing.seller.avatarUrl}
                displayName={listing.seller.displayName}
                size={48}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '6px',
                  }}
                >
                  <h2
                    id="seller-trust-heading"
                    style={{
                      margin: 0,
                      fontSize: '16px',
                      fontWeight: 800,
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <Link
                      href={`/seller/${encodeURIComponent(listing.seller.id)}`}
                      style={{ color: 'var(--sx-ink)', textDecoration: 'none' }}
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
                        backgroundColor: 'var(--sx-brand-soft)',
                        color: 'var(--sx-brand)',
                        border: '1px solid var(--sx-brand-border)',
                      }}
                    >
                      PRO Seller
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    marginTop: '3px',
                    fontSize: '12.5px',
                    color: 'var(--sx-ink-muted)',
                  }}
                >
                  {listing.seller.ratingAvg !== null
                    ? `★ ${listing.seller.ratingAvg.toFixed(1)} (${listing.seller.ratingCount} reviews)`
                    : 'New community member'}{' '}
                  · Member since{' '}
                  {new Date(listing.seller.memberSince).toLocaleDateString(
                    'en-IN',
                    { month: 'short', year: 'numeric' },
                  )}
                </div>
              </div>
            </div>

            {listing.seller.verifications.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {listing.seller.verifications.map((v) => (
                  <span
                    key={v}
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(5, 150, 105, 0.12)',
                      color: 'var(--sx-success)',
                      border: '1px solid rgba(5, 150, 105, 0.4)',
                    }}
                  >
                    ✓ {formatVerificationBadge(v)}
                  </span>
                ))}
              </div>
            ) : null}

            <Link
              href={`/seller/${encodeURIComponent(listing.seller.id)}`}
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--sx-brand)',
                textDecoration: 'underline',
              }}
            >
              View Seller Profile, Active Listings &amp; Verified Reviews →
            </Link>
          </section>

          {/* Interactive OSM Map + Plot Boundary / Privacy Circle Preview */}
          <section
            aria-labelledby="fuzzed-neighbourhood-heading"
            data-testid="listing-osm-map-card"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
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
                  style={{
                    margin: 0,
                    fontSize: '15.5px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                  }}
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
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: osmMap.polygonPoints
                      ? 'var(--sx-success)'
                      : 'var(--sx-brand)',
                    border: '1px solid var(--sx-brand-border)',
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
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--sx-ink-secondary)',
                }}
              >
                {listing.localityName}, {listing.district}, {listing.state}
              </p>
            </div>

            <div
              style={{
                position: 'relative',
                backgroundColor: 'var(--sx-surface-elevated)',
              }}
            >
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
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                  color: '#FFFFFF',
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
                  color: 'var(--sx-ink-muted)',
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
                  color: 'var(--sx-brand)',
                  textDecoration: 'underline',
                  alignSelf: 'flex-start',
                }}
              >
                Open area in OpenStreetMap ↗
              </a>
            </div>
          </section>

          {/* Compact Secondary "Open in Sell-Ox App" Card (Demoted Below Primary Actions) */}
          <section
            aria-labelledby="app-deeplink-cta-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '14px',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <h2
                id="app-deeplink-cta-heading"
                style={{
                  margin: 0,
                  fontSize: '14px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                Continue on Mobile App
              </h2>
              <a
                href={canonicalUrl}
                data-native-deeplink={nativeAppDeepLink}
                style={{
                  display: 'inline-block',
                  padding: '7px 13px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-brand)',
                  backgroundColor: 'var(--sx-brand-soft)',
                  color: 'var(--sx-brand)',
                  textDecoration: 'none',
                  fontWeight: 800,
                  fontSize: '12.5px',
                }}
              >
                Open in Sell-Ox App
              </a>
            </div>

            {maxTokenHoldInr > 0 ? (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                  fontSize: '12px',
                  color: 'var(--sx-ink-secondary)',
                }}
              >
                <strong>{catalog['chrome.reserveWithToken']}:</strong> Up to ₹
                {maxTokenHoldInr.toLocaleString('en-IN')} (capped at 5% / max
                ₹25,000, released only after 6-digit handover PIN).
              </div>
            ) : null}
          </section>

          {/* Localized Safety Checklist */}
          <aside
            aria-label="Buyer Safety Checklist"
            style={{
              backgroundColor: 'rgba(217, 119, 6, 0.1)',
              border: '1px solid rgba(217, 119, 6, 0.45)',
              borderRadius: '14px',
              padding: '14px 16px',
              color: 'var(--sx-ink)',
              fontSize: '12.5px',
            }}
          >
            <strong
              style={{
                display: 'block',
                marginBottom: '6px',
                color: 'var(--sx-warning)',
              }}
            >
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
