'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export interface ListingImageVariantSet {
  readonly card720?: string | null;
  readonly thumb320?: string | null;
  readonly full1440?: string | null;
}

export interface ListingImageMediaItem {
  readonly variants?: ListingImageVariantSet | null;
  readonly blurHash?: string | null;
}

export interface ListingImageSource {
  readonly thumbnail?: ListingImageMediaItem | null;
  readonly media?: readonly ListingImageMediaItem[] | null;
  readonly thumbnailUrl?: string | null;
}

/**
 * Resolves the best available image URL from a listing's thumbnail, media array,
 * or legacy `thumbnailUrl` field.
 */
export function resolveListingImageUrl(
  item: ListingImageSource | null | undefined,
): string | null {
  if (!item) {
    return null;
  }
  const candidate =
    item.thumbnail?.variants?.card720 ??
    item.thumbnail?.variants?.thumb320 ??
    item.thumbnail?.variants?.full1440 ??
    item.media?.[0]?.variants?.card720 ??
    item.media?.[0]?.variants?.thumb320 ??
    item.thumbnailUrl ??
    null;

  return typeof candidate === 'string' && candidate.trim().length > 0
    ? candidate.trim()
    : null;
}

export interface ListingThumbnailBadge {
  readonly label: string;
  readonly color: string;
  readonly bg: string;
  readonly border?: string;
  /** Replaces the badge in the mobile layout. */
  readonly mobile?: ReactNode;
}

export interface ListingThumbnailProps {
  readonly src?: string | null;
  readonly alt: string;
  readonly blurHash?: string | null;
  readonly aspectRatio?: '4/3' | '1/1' | string;
  readonly width?: number | string;
  readonly height?: number | string;
  readonly borderRadius?: string;
  readonly mediaCount?: number;
  readonly status?: string;
  readonly isPromoted?: boolean;
  readonly modeBadge?: ListingThumbnailBadge | null;
  readonly verdictBadge?: ListingThumbnailBadge | null;
  readonly accentColor?: string;
  readonly children?: ReactNode;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildBlurHashGradient(seed: string): string {
  const h = hashSeed(seed || 'sellox');
  const hueA = h % 360;
  const hueB = (hueA + 28 + ((h >>> 8) % 36)) % 360;
  return `linear-gradient(135deg, hsla(${hueA}, 34%, 52%, 0.22) 0%, hsla(${hueB}, 30%, 42%, 0.14) 100%)`;
}

function buildFallbackGradient(accentColor?: string): string {
  if (accentColor && accentColor.startsWith('#')) {
    return `linear-gradient(135deg, ${accentColor}22 0%, ${accentColor}0D 100%)`;
  }
  return 'linear-gradient(135deg, rgba(116, 89, 217, 0.16) 0%, rgba(15, 23, 42, 0.08) 100%)';
}

export function ListingThumbnail({
  src,
  alt,
  blurHash,
  aspectRatio = '4/3',
  width,
  height,
  borderRadius = '0px',
  mediaCount,
  status,
  isPromoted = false,
  modeBadge,
  verdictBadge,
  accentColor,
  children,
}: ListingThumbnailProps) {
  const normalizedSrc =
    typeof src === 'string' && src.trim().length > 0 ? src.trim() : null;
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setHasError(false);
    if (!normalizedSrc) {
      setIsLoaded(false);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setIsLoaded(true);
      } else {
        setHasError(true);
      }
    } else {
      setIsLoaded(false);
    }
  }, [normalizedSrc]);

  const normalizedStatus = status?.toUpperCase() ?? '';
  const isSold = normalizedStatus === 'SOLD';
  const isReserved = normalizedStatus === 'RESERVED';
  const isDimmed = isSold || isReserved;

  const showImage = normalizedSrc !== null && !hasError;
  const placeholderBg = showImage
    ? buildBlurHashGradient(blurHash ?? normalizedSrc ?? alt)
    : buildFallbackGradient(accentColor);

  const containerStyle: CSSProperties = {
    position: 'relative',
    width: width !== undefined ? width : '100%',
    height: height !== undefined ? height : undefined,
    aspectRatio: width !== undefined && height !== undefined ? undefined : aspectRatio,
    borderRadius,
    overflow: 'hidden',
    backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
    backgroundImage: placeholderBg,
    flexShrink: 0,
    userSelect: 'none',
  };

  let topLeftBadge:
    | {
        readonly label: string;
        readonly bg: string;
        readonly color: string;
        readonly border?: string;
        readonly star?: boolean;
        readonly isMode?: boolean;
      }
    | null = null;

  if (isSold) {
    topLeftBadge = {
      label: 'Sold',
      bg: 'rgba(15, 23, 42, 0.84)',
      color: '#FFFFFF',
    };
  } else if (isReserved) {
    topLeftBadge = {
      label: 'Reserved',
      bg: 'rgba(15, 23, 42, 0.84)',
      color: '#FFFFFF',
    };
  } else if (isPromoted) {
    topLeftBadge = {
      label: 'Promoted',
      bg: 'rgba(254, 243, 199, 0.96)',
      color: '#92400E',
      border: '1px solid rgba(245, 158, 11, 0.55)',
      star: true,
    };
  } else if (modeBadge) {
    topLeftBadge = {
      label: modeBadge.label,
      bg: modeBadge.bg,
      color: modeBadge.color,
      isMode: true,
      ...(modeBadge.border ? { border: `1px solid ${modeBadge.border}` } : {}),
    };
  }

  const showVerdict =
    verdictBadge !== null &&
    verdictBadge !== undefined &&
    verdictBadge.label.trim().length > 0 &&
    verdictBadge.label.trim().toUpperCase() !== 'UNKNOWN';

  return (
    <div style={containerStyle}>
      {showImage ? (
        <img
          ref={imgRef}
          src={normalizedSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            setHasError(true);
            setIsLoaded(false);
          }}
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: isDimmed ? 0.55 : isLoaded ? 1 : 0.98,
            transition: 'opacity 180ms ease-out',
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            color: accentColor ?? 'var(--sx-ink-muted, #64748B)',
            opacity: isDimmed ? 0.55 : 0.85,
          }}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        </div>
      )}

      {/* Top-Left Status / Promoted / Mode Badge */}
      {topLeftBadge ? (
        <span
          className={topLeftBadge.isMode ? 'sx-home-thumb-mode' : undefined}
          style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            zIndex: 2,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            maxWidth: 'calc(100% - 52px)',
            padding: '3px 8px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 700,
            lineHeight: 1.25,
            letterSpacing: '0.01em',
            backgroundColor: topLeftBadge.bg,
            color: topLeftBadge.color,
            border: topLeftBadge.border,
            backdropFilter: 'blur(4px)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {topLeftBadge.star ? <span aria-hidden="true">★</span> : null}
          <span
            style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {topLeftBadge.label}
          </span>
        </span>
      ) : null}

      {/* Top-Right Overlay Slot (e.g., Watchlist Heart) */}
      {children ? (
        <div
          className="sx-home-thumb-action"
          style={{
            position: 'absolute',
            top: '6px',
            right: '6px',
            zIndex: 3,
          }}
        >
          {children}
        </div>
      ) : null}

      {/* Bottom-Left Fair-Price Verdict Badge */}
      {showVerdict && verdictBadge.mobile ? (
        <span className="sx-home-mobile-only sx-home-thumb-verdict">
          {verdictBadge.mobile}
        </span>
      ) : null}
      {showVerdict ? (
        <span
          className={verdictBadge.mobile ? 'sx-desktop-only' : undefined}
          style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            zIndex: 2,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            maxWidth: mediaCount && mediaCount > 1 ? 'calc(100% - 64px)' : 'calc(100% - 16px)',
            padding: '3px 8px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 700,
            lineHeight: 1.25,
            backgroundColor: verdictBadge.bg,
            color: verdictBadge.color,
            border: verdictBadge.border ? `1px solid ${verdictBadge.border}` : undefined,
            backdropFilter: 'blur(4px)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {verdictBadge.label}
        </span>
      ) : null}

      {/* Bottom-Right Media Count Pill */}
      {typeof mediaCount === 'number' && mediaCount > 1 ? (
        <span
          className="sx-home-thumb-count"
          aria-label={`${mediaCount} photos`}
          style={{
            position: 'absolute',
            bottom: '8px',
            right: '8px',
            zIndex: 2,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '2px 7px',
            borderRadius: '999px',
            fontSize: '11px',
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            color: '#FFFFFF',
            backdropFilter: 'blur(4px)',
          }}
        >
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="8.5" cy="10.5" r="1.5" />
            <path d="M21 15l-5-5L5 19" />
          </svg>
          <span>{mediaCount}</span>
        </span>
      ) : null}
    </div>
  );
}
