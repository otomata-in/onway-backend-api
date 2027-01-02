'use client';

import {
  buildListingCardSpecs,
  resolveListingUnitPricing,
  type ListingCardSpecDto,
  type ListingType,
  type ModeKey,
  type PriceDisplay,
  type PriceVerdict,
} from '@sellox/contracts';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
} from '@/lib/consumerApi';
import {
  ListingThumbnail,
  resolveListingImageUrl,
  type ListingImageMediaItem,
  type ListingThumbnailBadge,
} from './ListingThumbnail';
import { useWebLocale } from './LocaleProvider';
import { SxIcon, type SxIconName } from './SxIcon';

export type ListingCardVariant = 'grid' | 'list' | 'carousel';

export interface ListingCardSeller {
  readonly id: string;
  readonly displayName: string;
  readonly verifications: readonly string[];
  readonly ratingAvg: number | null;
}

export interface ListingCardItem {
  readonly id: string;
  readonly publicCode?: string;
  readonly modeKey: ModeKey;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly status: string;
  readonly title: string;
  readonly price: PriceDisplay;
  readonly fairPriceVerdict?: PriceVerdict;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly thumbnail?: ListingImageMediaItem | null;
  readonly media?: readonly ListingImageMediaItem[] | null;
  readonly thumbnailUrl?: string | null;
  readonly mediaCount?: number;
  readonly cardSpecs?: readonly ListingCardSpecDto[];
  readonly localityName: string;
  readonly district?: string;
  readonly distanceMeters?: number | null;
  readonly isPromoted?: boolean;
  readonly isInspected?: boolean;
  readonly isWatched?: boolean;
  readonly seller: ListingCardSeller;
  readonly publishedAt?: string | null;
}

export interface ListingCardProps {
  readonly listing: ListingCardItem;
  readonly variant?: ListingCardVariant;
  readonly locale?: string;
  readonly href?: string;
  readonly isSelected?: boolean;
  readonly showModeBadge?: boolean;
  readonly showFairPriceBadge?: boolean;
  readonly modeLabel?: string;
  readonly inspectedLabel?: string;
  readonly onWatchToggle?: (listingId: string, nextWatched: boolean) => void;
}

function getVerdictBadge(
  verdict: PriceVerdict | undefined,
): ListingThumbnailBadge | null {
  switch (verdict) {
    case 'GOOD':
      return {
        label: 'Great Price',
        bg: 'rgba(236, 253, 245, 0.95)',
        color: '#065F46',
        border: '#6EE7B7',
      };
    case 'FAIR':
      return {
        label: 'Fair Price',
        bg: 'rgba(239, 246, 255, 0.95)',
        color: '#1E40AF',
        border: '#93C5FD',
      };
    case 'HIGH':
      return {
        label: 'Above Median',
        bg: 'rgba(255, 251, 235, 0.95)',
        color: '#92400E',
        border: '#FCD34D',
      };
    default:
      return null;
  }
}

type Translate = ReturnType<typeof useWebLocale>['tArb'];

const VERDICT_TAGS: Readonly<
  Record<string, { readonly key: string; readonly icon: SxIconName }>
> = {
  GOOD: { key: 'shellFairPriceGreatCompact', icon: 'trending_down' },
  FAIR: { key: 'shellFairPriceFairCompact', icon: 'check_circle' },
  HIGH: { key: 'shellFairPriceHighCompact', icon: 'trending_up' },
  UNKNOWN: { key: 'shellFairPriceUnknownCompact', icon: 'help' },
};

/** The app's compact fair-price badge, for the mobile layout. */
export function VerdictTag({ verdict }: { readonly verdict?: PriceVerdict | undefined }) {
  const { tArb } = useWebLocale();
  const wire = verdict && VERDICT_TAGS[verdict] ? verdict : 'UNKNOWN';
  const tag = VERDICT_TAGS[wire]!;
  return (
    <span className="sx-home-verdict" data-verdict={wire}>
      <SxIcon name={tag.icon} size={13} strokeWidth={2.2} />
      <span>{tArb(tag.key)}</span>
    </span>
  );
}

/** Short card price as the app writes it: `₹27,000`, `₹14.2 L`, `₹9,500/mo`. */
export function formatCardPrice(
  listing: Pick<ListingCardItem, 'price' | 'listingType'>,
  t: Translate,
): string {
  const amount = listing.price.amountInr;
  if (amount === 0 && listing.listingType === 'GIVEAWAY') {
    return t('priceFree');
  }
  const short =
    amount >= 10_000_000
      ? `₹${Number((amount / 10_000_000).toFixed(2))} Cr`
      : amount >= 100_000
        ? `₹${Number((amount / 100_000).toFixed(1))} L`
        : `₹${amount.toLocaleString('en-IN')}`;
  return listing.listingType === 'RENT'
    ? `${short}${t('pricePerMonthSuffix')}`
    : short;
}

function formatCardDistance(meters: number, t: Translate): string {
  if (meters < 1000) {
    return t('distanceMeters', { meters: String(Math.max(0, Math.round(meters))) });
  }
  const km = meters / 1000;
  return t('distanceKilometers', {
    km: String(km < 10 ? Number(km.toFixed(1)) : Math.round(km)),
  });
}

/** Relative age for a week, then the calendar date in India. */
function formatCardAge(
  iso: string | null | undefined,
  locale: string,
  t: Translate,
): string | null {
  const ts = iso ? Date.parse(iso) : Number.NaN;
  if (Number.isNaN(ts)) {
    return null;
  }
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (minutes < 1) return t('timeJustNow');
  if (minutes < 60) return t('timeMinutesAgo', { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('timeHoursAgo', { hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('timeDaysAgo', { days });
  // India keeps UTC+05:30 all year, so shifted UTC fields are the local date.
  const inIndia = (ms: number) => new Date(ms + 5.5 * 3_600_000);
  const date = inIndia(ts);
  const month = date.toLocaleDateString(`${locale}-IN`, { month: 'short', timeZone: 'UTC' });
  const year = date.getUTCFullYear();
  const sameYear = year === inIndia(Date.now()).getUTCFullYear();
  return `${date.getUTCDate()} ${month}${sameYear ? '' : ` ${year}`}`;
}

function formatDistanceMeters(meters: number): string {
  if (meters < 1000) {
    return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  }
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

function formatRelativeTime(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) {
    return null;
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) {
    return 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}

export function ListingCard({
  listing,
  variant = 'grid',
  locale = 'en',
  href,
  isSelected = false,
  showModeBadge = true,
  showFairPriceBadge = true,
  modeLabel,
  inspectedLabel = 'Inspected',
  onWatchToggle,
}: ListingCardProps) {
  const { locale: uiLocale, tArb } = useWebLocale();
  const [isWatched, setIsWatched] = useState<boolean>(listing.isWatched ?? false);
  const [isPopping, setIsPopping] = useState<boolean>(false);
  const [isToggling, setIsToggling] = useState<boolean>(false);

  useEffect(() => {
    setIsWatched(listing.isWatched ?? false);
  }, [listing.id, listing.isWatched]);

  const theme = MODE_THEMES[listing.modeKey] ?? MODE_THEMES.all;
  const detailHref =
    href ??
    `/listing/${encodeURIComponent(listing.id)}${
      locale && locale !== 'en' ? `?lang=${encodeURIComponent(locale)}` : ''
    }`;
  const sellerHref = `/seller/${encodeURIComponent(listing.seller.id)}`;

  const imageUrl = resolveListingImageUrl(listing);
  const baseVerdictBadge = showFairPriceBadge
    ? getVerdictBadge(listing.fairPriceVerdict)
    : null;
  const verdictBadge: ListingThumbnailBadge | null = baseVerdictBadge
    ? {
        ...baseVerdictBadge,
        mobile: <VerdictTag verdict={listing.fairPriceVerdict} />,
      }
    : null;

  const modeBadge: ListingThumbnailBadge | null = showModeBadge
    ? {
        label: modeLabel ?? theme.label,
        bg: theme.softBg,
        color: theme.accent,
        border: theme.border,
      }
    : null;

  // Resolve unit pricing (land/plots primary rate vs area rate vs standard INR)
  const resolvedUnit = resolveListingUnitPricing({
    categoryKey: listing.categoryKey,
    modeKey: listing.modeKey,
    listingType: listing.listingType,
    priceInr: listing.price.amountInr,
    attributes: listing.attributes,
  });

  const serverUnitFormatted = listing.price.pricePerUnit?.formatted ?? null;
  const isLandPrimary =
    listing.categoryKey.trim().toLowerCase() === 'real_estate.land' &&
    Boolean(serverUnitFormatted || resolvedUnit?.formatted);
  const primaryUnitText = serverUnitFormatted ?? resolvedUnit?.formatted ?? null;
  const secondaryUnitText =
    !isLandPrimary ? (serverUnitFormatted ?? resolvedUnit?.formatted ?? null) : null;
  const formattedTotalPrice =
    listing.price.formatted || formatInr(listing.price.amountInr);

  // Up to 3 compact spec chips
  const rawSpecs =
    listing.cardSpecs && listing.cardSpecs.length > 0
      ? listing.cardSpecs
      : buildListingCardSpecs({
          categoryKey: listing.categoryKey,
          modeKey: listing.modeKey,
          listingType: listing.listingType,
          attributes: listing.attributes,
        });
  const specs = rawSpecs.slice(0, 3);

  // Meta line: localityName, district · 2.4 km · 2h ago
  const locationLabel = listing.district
    ? `${listing.localityName}, ${listing.district}`
    : listing.localityName;
  const metaParts: string[] = [locationLabel];
  if (
    typeof listing.distanceMeters === 'number' &&
    Number.isFinite(listing.distanceMeters)
  ) {
    metaParts.push(formatDistanceMeters(listing.distanceMeters));
  }
  const relTime = formatRelativeTime(listing.publishedAt);
  if (relTime) {
    metaParts.push(relTime);
  }
  const metaLine = metaParts.join(' · ');
  const mobileMetaLine = [
    listing.localityName,
    typeof listing.distanceMeters === 'number' &&
    Number.isFinite(listing.distanceMeters)
      ? formatCardDistance(listing.distanceMeters, tArb)
      : null,
    formatCardAge(listing.publishedAt, uiLocale, tArb),
  ]
    .filter(Boolean)
    .join(' · ');
  const mobilePrice = formatCardPrice(listing, tArb);

  const isSellerVerified = listing.seller.verifications.length > 0;

  const redirectToLogin = () => {
    if (typeof window !== 'undefined') {
      const from = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/login?from=${encodeURIComponent(from)}`);
    }
  };

  const handleWatchClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const session = readWebSession();
    if (!session?.accessToken) {
      redirectToLogin();
      return;
    }
    if (isToggling) {
      return;
    }

    const nextWatched = !isWatched;
    setIsWatched(nextWatched);
    setIsPopping(true);
    setIsToggling(true);
    onWatchToggle?.(listing.id, nextWatched);

    setTimeout(() => setIsPopping(false), 180);

    try {
      await apiFetch(`/v1/watchlist/${encodeURIComponent(listing.id)}`, {
        method: nextWatched ? 'POST' : 'DELETE',
      });
    } catch (err) {
      setIsWatched(!nextWatched);
      onWatchToggle?.(listing.id, !nextWatched);
      if (err instanceof ConsumerApiError && err.status === 401) {
        redirectToLogin();
      }
    } finally {
      setIsToggling(false);
    }
  };

  const renderWatchButton = (overlaid: boolean) => (
    <button
      type="button"
      onClick={handleWatchClick}
      aria-label={isWatched ? 'Remove from watchlist' : 'Save to watchlist'}
      aria-pressed={isWatched}
      className={overlaid ? 'sx-home-card-watch' : 'sx-home-card-watch-inline'}
      title={isWatched ? 'Remove from watchlist' : 'Save to watchlist'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: overlaid ? '34px' : '32px',
        height: overlaid ? '34px' : '32px',
        borderRadius: '999px',
        border: overlaid ? 'none' : '1px solid var(--sx-border-subtle, #E2E8F0)',
        backgroundColor: overlaid
          ? 'rgba(15, 23, 42, 0.56)'
          : 'var(--sx-surface-elevated, #F1F5F9)',
        color: isWatched
          ? 'var(--sx-danger, #DC2626)'
          : overlaid
            ? '#FFFFFF'
            : 'var(--sx-ink-secondary, #334155)',
        cursor: 'pointer',
        padding: 0,
        flexShrink: 0,
        backdropFilter: overlaid ? 'blur(4px)' : undefined,
        transform: isPopping ? 'scale(1.22)' : 'scale(1)',
        transition: 'transform 140ms ease, background-color 140ms ease, color 140ms ease',
      }}
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill={isWatched ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );

  const renderPriceBlock = (inlineVerdict: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
      {isLandPrimary && primaryUnitText ? (
        <div
          data-testid="card-land-unit-price"
          style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px',
            }}
          >
            <span
              className="sx-home-card-price"
              style={{
                fontSize: variant === 'grid' ? '19px' : '17px',
                fontWeight: 800,
                lineHeight: 1.2,
                color: 'var(--sx-ink, #0F172A)',
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.01em',
              }}
            >
              {primaryUnitText}
            </span>
            {listing.price.negotiable ? (
              <span
                className="sx-desktop-only"
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--sx-ink-muted, #64748B)',
                  backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
                  padding: '1px 6px',
                  borderRadius: '4px',
                }}
              >
                Negotiable
              </span>
            ) : null}
            {inlineVerdict && verdictBadge ? (
              <span className="sx-home-mobile-only">{verdictBadge.mobile}</span>
            ) : null}
            {inlineVerdict && verdictBadge ? (
              <span
                className="sx-desktop-only"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: '5px',
                  backgroundColor: verdictBadge.bg,
                  color: verdictBadge.color,
                  border: verdictBadge.border
                    ? `1px solid ${verdictBadge.border}`
                    : undefined,
                }}
              >
                {verdictBadge.label}
              </span>
            ) : null}
          </div>
          <span
            className="sx-desktop-only"
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--sx-ink-secondary, #334155)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {`Total: ${formattedTotalPrice}`}
          </span>
          <span className="sx-home-mobile-only sx-home-card-total sx-tabular">
            {tArb('shellListingTotalPrice', { price: mobilePrice })}
          </span>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px',
            }}
          >
            <span
              className="sx-home-card-price"
              style={{
                fontSize: variant === 'grid' ? '19px' : '17px',
                fontWeight: 800,
                lineHeight: 1.2,
                color: 'var(--sx-ink, #0F172A)',
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.01em',
              }}
            >
              <span className="sx-desktop-only">{formattedTotalPrice}</span>
              <span className="sx-home-mobile-only">{mobilePrice}</span>
            </span>
            {listing.price.negotiable ? (
              <span
                className="sx-desktop-only"
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--sx-ink-muted, #64748B)',
                  backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
                  padding: '1px 6px',
                  borderRadius: '4px',
                }}
              >
                Negotiable
              </span>
            ) : null}
            {inlineVerdict && verdictBadge ? (
              <span className="sx-home-mobile-only">{verdictBadge.mobile}</span>
            ) : null}
            {inlineVerdict && verdictBadge ? (
              <span
                className="sx-desktop-only"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: '5px',
                  backgroundColor: verdictBadge.bg,
                  color: verdictBadge.color,
                  border: verdictBadge.border
                    ? `1px solid ${verdictBadge.border}`
                    : undefined,
                }}
              >
                {verdictBadge.label}
              </span>
            ) : null}
          </div>
          {secondaryUnitText ? (
            <>
              <span
                className="sx-desktop-only"
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--sx-ink-muted, #64748B)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ({secondaryUnitText})
              </span>
              <span className="sx-home-mobile-only sx-home-card-total sx-tabular">
                {secondaryUnitText}
              </span>
            </>
          ) : null}
        </>
      )}
    </div>
  );

  const renderSpecs = () => {
    if (specs.length === 0 && !listing.isInspected) {
      return null;
    }
    return (
      <div
        aria-label="Key Listing Specifications"
        className="sx-home-card-specs"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '5px',
          marginTop: '6px',
        }}
      >
        {listing.isInspected ? (
          <span
            className="sx-home-card-inspected"
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: '5px',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              color: 'var(--sx-success, #059669)',
              border: '1px solid rgba(5, 150, 105, 0.28)',
            }}
          >
            ✓ {inspectedLabel}
          </span>
        ) : null}
        {specs.map((spec) => (
          <span
            key={spec.key}
            title={`${spec.label}: ${spec.valueText}`}
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '2px 7px',
              borderRadius: '5px',
              backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
              color: 'var(--sx-ink-secondary, #334155)',
              border: '1px solid var(--sx-border-subtle, #E2E8F0)',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {spec.valueText}
          </span>
        ))}
      </div>
    );
  };

  const renderMeta = () => (
    <>
      <div className="sx-desktop-only" style={metaStyle} title={metaLine}>
        {metaLine}
      </div>
      <div className="sx-home-mobile-only sx-home-card-meta" suppressHydrationWarning>
        {mobileMetaLine}
      </div>
    </>
  );

  const renderSellerFooter = () => (
    <div
      className="sx-home-card-seller"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        marginTop: '8px',
        paddingTop: '8px',
        borderTop: '1px solid var(--sx-border-subtle, #E2E8F0)',
        fontSize: '12px',
        color: 'var(--sx-ink-secondary, #334155)',
      }}
    >
      <Link
        href={sellerHref}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          minWidth: 0,
          color: 'var(--sx-ink-secondary, #334155)',
          textDecoration: 'none',
          fontWeight: 600,
        }}
      >
        {isSellerVerified ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="var(--sx-success, #059669)"
            aria-label="Verified seller"
            style={{ flexShrink: 0 }}
          >
            <path d="M12 2l2.39 1.98 3.09-.24 1.15 2.88 2.65 1.62-.69 3.02L22 14l-1.41 2.74.69 3.02-2.65 1.62-1.15 2.88-3.09-.24L12 22l-2.39-1.98-3.09.24-1.15-2.88-2.65-1.62.69-3.02L2 14l1.41-2.74-.69-3.02 2.65-1.62 1.15-2.88 3.09.24L12 2zm-1.2 13.4l5.2-5.2-1.4-1.4-3.8 3.8-1.8-1.8-1.4 1.4 3.2 3.2z" />
          </svg>
        ) : null}
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {listing.seller.displayName}
        </span>
      </Link>
      {listing.seller.ratingAvg !== null ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            flexShrink: 0,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--sx-ink-secondary, #334155)',
          }}
        >
          <span aria-hidden="true" style={{ color: '#F59E0B' }}>
            ★
          </span>
          <span>{listing.seller.ratingAvg.toFixed(1)}</span>
        </span>
      ) : null}
    </div>
  );

  const cardStyle: CSSProperties = {
    backgroundColor: 'var(--sx-surface, #FFFFFF)',
    border: isSelected
      ? `1.75px solid ${theme.accent}`
      : '1px solid var(--sx-border, #CBD5E1)',
    borderRadius: variant === 'carousel' ? '16px' : '14px',
    overflow: 'hidden',
    boxShadow:
      variant === 'carousel'
        ? 'var(--sx-shadow-lg, 0 12px 28px rgba(15, 23, 42, 0.12))'
        : 'var(--sx-shadow-sm, 0 1px 3px rgba(15, 23, 42, 0.06))',
    display: 'flex',
    flexDirection: variant === 'grid' ? 'column' : 'row',
    transition: 'border-color 150ms ease, box-shadow 150ms ease',
    minWidth: 0,
  };

  const titleLinkStyle: CSSProperties = {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    margin: '4px 0 0',
    fontSize: '15px',
    fontWeight: 600,
    lineHeight: 1.35,
    color: 'var(--sx-ink, #0F172A)',
    textDecoration: 'none',
  };

  const metaStyle: CSSProperties = {
    marginTop: '6px',
    fontSize: '12px',
    color: 'var(--sx-ink-muted, #64748B)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  if (variant === 'grid') {
    return (
      <article className="sx-home-card" data-selected={isSelected} style={cardStyle}>
        <Link
          href={detailHref}
          aria-label={listing.title}
          style={{ display: 'block', textDecoration: 'none' }}
        >
          <ListingThumbnail
            src={imageUrl}
            alt={listing.title}
            blurHash={listing.thumbnail?.blurHash}
            aspectRatio="4/3"
            mediaCount={listing.mediaCount}
            status={listing.status}
            isPromoted={listing.isPromoted}
            modeBadge={modeBadge}
            verdictBadge={verdictBadge}
            accentColor={theme.accent}
          >
            {renderWatchButton(true)}
          </ListingThumbnail>
        </Link>

        <div
          className="sx-home-card-body"
          style={{
            padding: '12px 14px 14px',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            justifyContent: 'space-between',
            minWidth: 0,
          }}
        >
          <div>
            {renderPriceBlock(false)}
            <h3 style={{ margin: 0 }}>
              <Link href={detailHref} className="sx-home-card-title" style={titleLinkStyle}>
                {listing.title}
              </Link>
            </h3>
            {renderSpecs()}
            {renderMeta()}
          </div>

          {renderSellerFooter()}
        </div>
      </article>
    );
  }

  // Horizontal layout (`list` = 112x112 square, `carousel` = 104x104 square)
  const thumbSize = variant === 'carousel' ? 104 : 112;

  return (
    <article
      className="sx-home-card"
      data-selected={isSelected}
      style={{
        ...cardStyle,
        padding: '12px',
        gap: '12px',
        alignItems: 'flex-start',
      }}
    >
      <Link
        href={detailHref}
        aria-label={listing.title}
        style={{ display: 'block', flexShrink: 0, textDecoration: 'none' }}
      >
        <ListingThumbnail
          src={imageUrl}
          alt={listing.title}
          blurHash={listing.thumbnail?.blurHash}
          aspectRatio="1/1"
          width={thumbSize}
          height={thumbSize}
          borderRadius="10px"
          mediaCount={listing.mediaCount}
          status={listing.status}
          isPromoted={listing.isPromoted}
          modeBadge={modeBadge}
          accentColor={theme.accent}
        />
      </Link>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          {renderPriceBlock(true)}
          {renderWatchButton(false)}
        </div>

        <h3 style={{ margin: 0 }}>
          <Link href={detailHref} className="sx-home-card-title" style={titleLinkStyle}>
            {listing.title}
          </Link>
        </h3>

        {renderSpecs()}
        {renderMeta()}
        {renderSellerFooter()}
      </div>
    </article>
  );
}
