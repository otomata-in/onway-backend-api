'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from './LocaleProvider';
import { SxIcon } from './SxIcon';

export interface GalleryMediaItem {
  readonly id: string;
  readonly type?: 'IMAGE' | 'VIDEO' | string;
  readonly durationSec?: number | null;
  readonly blurHash?: string | null;
  readonly takenInApp?: boolean;
  readonly variants: {
    readonly thumb320?: string | null;
    readonly card720?: string | null;
    readonly full1440?: string | null;
    readonly poster720?: string | null;
    readonly video720p?: string | null;
  };
}

export interface ListingPhotoGalleryProps {
  readonly media?: readonly GalleryMediaItem[];
  readonly thumbnail?: GalleryMediaItem | null;
  readonly title: string;
  readonly status?: string;
}

const ZOOM_LEVELS = [1, 2, 3] as const;
type ZoomLevel = (typeof ZOOM_LEVELS)[number];

const VIDEO_URL_RE = /\.(mp4|webm|mov)(\?.*)?$/i;

function isVideoMediaItem(item: GalleryMediaItem): boolean {
  if (typeof item.type === 'string' && item.type.toUpperCase() === 'VIDEO') {
    return true;
  }
  if (item.variants.video720p) {
    return true;
  }
  const candidates = [
    item.variants.full1440,
    item.variants.card720,
    item.variants.thumb320,
  ];
  return candidates.some((u) => typeof u === 'string' && VIDEO_URL_RE.test(u));
}

function resolveVideoUrl(item: GalleryMediaItem): string | null {
  if (item.variants.video720p) {
    return item.variants.video720p;
  }
  const candidates = [
    item.variants.full1440,
    item.variants.card720,
    item.variants.thumb320,
  ];
  const explicitVideo = candidates.find(
    (u) => typeof u === 'string' && VIDEO_URL_RE.test(u),
  );
  return (
    explicitVideo ||
    item.variants.full1440 ||
    item.variants.card720 ||
    item.variants.thumb320 ||
    null
  );
}

function resolvePosterUrl(item: GalleryMediaItem): string | null {
  if (item.variants.poster720 && !VIDEO_URL_RE.test(item.variants.poster720)) {
    return item.variants.poster720;
  }
  const candidates = [
    item.variants.card720,
    item.variants.thumb320,
    item.variants.full1440,
  ];
  return (
    candidates.find((u) => typeof u === 'string' && !VIDEO_URL_RE.test(u)) ||
    null
  );
}

function resolveHeroUrl(item: GalleryMediaItem): string | null {
  return (
    item.variants.card720 ||
    item.variants.full1440 ||
    item.variants.thumb320 ||
    item.variants.video720p ||
    null
  );
}

function resolveFullUrl(item: GalleryMediaItem): string | null {
  return (
    item.variants.full1440 ||
    item.variants.card720 ||
    item.variants.thumb320 ||
    item.variants.video720p ||
    null
  );
}

function resolveThumbUrl(item: GalleryMediaItem): string | null {
  if (isVideoMediaItem(item)) {
    return resolvePosterUrl(item);
  }
  return (
    item.variants.thumb320 ||
    item.variants.card720 ||
    item.variants.full1440 ||
    null
  );
}

export function ListingPhotoGallery({
  media,
  thumbnail,
  title,
  status,
}: ListingPhotoGalleryProps) {
  const photos = useMemo<readonly GalleryMediaItem[]>(() => {
    if (media && media.length > 0) {
      return media;
    }
    if (thumbnail) {
      return [thumbnail];
    }
    return [];
  }, [media, thumbnail]);

  const t = useT();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(1);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const safeIndex =
    photos.length > 0 ? Math.min(activeIndex, photos.length - 1) : 0;
  const currentPhoto = photos[safeIndex] ?? null;

  const markFailed = useCallback((id: string) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const goPrev = useCallback(() => {
    if (photos.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
    setZoomLevel(1);
  }, [photos.length]);

  const goNext = useCallback(() => {
    if (photos.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % photos.length);
    setZoomLevel(1);
  }, [photos.length]);

  const cycleZoom = useCallback(() => {
    setZoomLevel((prev) => {
      const idx = ZOOM_LEVELS.indexOf(prev);
      return ZOOM_LEVELS[(idx + 1) % ZOOM_LEVELS.length] ?? 1;
    });
  }, []);

  // Keyboard navigation in fullscreen lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLightboxOpen(false);
        setZoomLevel(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoomLevel((prev) => (prev < 3 ? ((prev + 1) as ZoomLevel) : 3));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoomLevel((prev) => (prev > 1 ? ((prev - 1) as ZoomLevel) : 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxOpen]);

  // Show the photo last viewed fullscreen once the lightbox closes.
  useEffect(() => {
    const track = trackRef.current;
    if (lightboxOpen || !track) return;
    const slide = track.children[safeIndex] as HTMLElement | undefined;
    if (slide) {
      track.scrollLeft = slide.offsetLeft;
    }
    // safeIndex is left out: it follows the finger while the track scrolls.
  }, [lightboxOpen]);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    // scrollLeft is negative in right-to-left languages.
    setActiveIndex(
      Math.round(Math.abs(track.scrollLeft) / track.clientWidth),
    );
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    if (
      !touch ||
      touchStartXRef.current === null ||
      touchStartYRef.current === null
    ) {
      return;
    }
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    // While zoomed in, a drag pans the photo.
    if (zoomLevel > 1) return;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const currentIsVideo = currentPhoto ? isVideoMediaItem(currentPhoto) : false;
  const currentVideoUrl = currentPhoto && currentIsVideo ? resolveVideoUrl(currentPhoto) : null;
  const currentPosterUrl = currentPhoto && currentIsVideo ? resolvePosterUrl(currentPhoto) : null;
  const currentHeroUrl = currentPhoto ? resolveHeroUrl(currentPhoto) : null;
  const currentFullUrl = currentPhoto ? resolveFullUrl(currentPhoto) : null;
  const currentFailed = currentPhoto
    ? failedIds.has(currentPhoto.id) || (currentIsVideo ? !currentVideoUrl : !currentHeroUrl)
    : true;

  const isStatusOverlay = status === 'SOLD' || status === 'RESERVED';

  return (
    <div
      data-testid="listing-photo-gallery"
      className="sx-listing-gallery"
      style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
    >
      {/* Mobile: swipeable full-bleed pages, like the app's PageView */}
      <div className="sx-listing-m sx-listing-carousel">
        <div
          ref={trackRef}
          className="sx-listing-track"
          onScroll={handleTrackScroll}
        >
          {photos.length === 0 ? (
            <div className="sx-listing-slide">
              <SxIcon name="photo_library" size={44} strokeWidth={1.5} />
            </div>
          ) : (
            photos.map((item, idx) => {
              const isItemVideo = isVideoMediaItem(item);
              const src = isItemVideo
                ? resolvePosterUrl(item)
                : resolveHeroUrl(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  className="sx-listing-slide"
                  aria-label={`Open fullscreen photo ${idx + 1} of ${photos.length} for ${title}`}
                  onClick={() => {
                    setActiveIndex(idx);
                    setZoomLevel(1);
                    setLightboxOpen(true);
                  }}
                >
                  {src && !failedIds.has(item.id) ? (
                    <img
                      src={src}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      onError={() => markFailed(item.id)}
                    />
                  ) : (
                    <SxIcon
                      name={isItemVideo ? 'videocam' : 'photo_library'}
                      size={44}
                      strokeWidth={1.5}
                    />
                  )}
                  {isItemVideo ? (
                    <span className="sx-listing-play" aria-hidden="true">
                      ▶
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
        {currentPhoto?.takenInApp ? (
          <span className="sx-listing-taken">
            <SxIcon name="verified" size={14} strokeWidth={2.2} />
            {t('listingTakenInAppBadge')}
          </span>
        ) : null}
        {photos.length > 0 ? (
          <span className="sx-listing-counter">
            {safeIndex + 1} / {photos.length}
          </span>
        ) : null}
      </div>

      {/* Hero Carousel Frame (16:10) */}
      <div
        className="sx-desktop-only"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 10',
          borderRadius: '16px',
          overflow: 'hidden',
          backgroundColor: currentIsVideo ? '#020617' : 'var(--sx-surface-elevated)',
          border: '1px solid var(--sx-border)',
          userSelect: 'none',
        }}
      >
        {currentPhoto && !currentFailed && currentIsVideo && currentVideoUrl ? (
          <div
            data-testid="gallery-video-slide"
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#020617',
            }}
          >
            <video
              key={currentPhoto.id}
              src={currentVideoUrl}
              poster={currentPosterUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
              onError={() => markFailed(currentPhoto.id)}
              aria-label={`${title} — video ${safeIndex + 1} of ${photos.length}`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                backgroundColor: '#020617',
              }}
            />
          </div>
        ) : currentPhoto && !currentFailed && currentHeroUrl ? (
          <button
            type="button"
            onClick={() => {
              setZoomLevel(1);
              setLightboxOpen(true);
            }}
            aria-label={`Open fullscreen photo ${safeIndex + 1} of ${photos.length} for ${title}`}
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              padding: 0,
              margin: 0,
              border: 'none',
              background: 'transparent',
              cursor: 'zoom-in',
            }}
          >
            <img
              src={currentHeroUrl}
              alt={`${title} — photo ${safeIndex + 1} of ${photos.length}`}
              onError={() => markFailed(currentPhoto.id)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </button>
        ) : (
          <div
            data-testid="gallery-placeholder"
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '20px',
              textAlign: 'center',
              background:
                'linear-gradient(135deg, var(--sx-surface-elevated) 0%, var(--sx-surface-subtle) 100%)',
              color: 'var(--sx-ink-muted)',
            }}
          >
            <span aria-hidden="true" style={{ fontSize: '40px', lineHeight: 1 }}>
              {currentIsVideo ? '🎬' : '📷'}
            </span>
            <span
              style={{
                fontSize: '14px',
                fontWeight: 700,
                color: 'var(--sx-ink-secondary)',
                maxWidth: '320px',
              }}
            >
              {photos.length === 0
                ? 'No photos uploaded yet'
                : currentIsVideo
                  ? 'Video preview unavailable'
                  : 'Photo preview unavailable'}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
              {title}
            </span>
          </div>
        )}

        {/* Top-Left Badges: Video + Taken in App + Status */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            pointerEvents: 'none',
          }}
        >
          {currentIsVideo ? (
            <span
              data-testid="gallery-video-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                backgroundColor: 'rgba(116, 89, 217, 0.92)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 800,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
              }}
            >
              🎬 Video
              {typeof currentPhoto?.durationSec === 'number' && currentPhoto.durationSec > 0
                ? ` · ${currentPhoto.durationSec}s`
                : ''}
            </span>
          ) : null}

          {currentPhoto?.takenInApp ? (
            <span
              data-testid="taken-in-app-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                backgroundColor: 'rgba(5, 150, 105, 0.92)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 800,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
              }}
            >
              ✓ Taken in App
            </span>
          ) : null}

          {isStatusOverlay ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '5px 11px',
                borderRadius: '999px',
                backgroundColor:
                  status === 'SOLD'
                    ? 'rgba(180, 83, 9, 0.92)'
                    : 'rgba(217, 119, 6, 0.92)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.03em',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
              }}
            >
              {status}
            </span>
          ) : null}
        </div>

        {/* Top-Right Counter Pill (1 / N) */}
        {photos.length > 0 ? (
          <div
            data-testid="gallery-counter-pill"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              padding: '5px 11px',
              borderRadius: '999px',
              backgroundColor: 'rgba(15, 23, 42, 0.74)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              pointerEvents: 'none',
            }}
          >
            {safeIndex + 1} / {photos.length}
          </div>
        ) : null}

        {/* Prev / Next Navigation Arrows */}
        {photos.length > 1 ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Previous photo"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '38px',
                height: '38px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                color: '#FFFFFF',
                fontSize: '20px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Next photo"
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '38px',
                height: '38px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                color: '#FFFFFF',
                fontSize: '20px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              ›
            </button>
          </>
        ) : null}

        {/* Bottom Dot Indicators + Tap to Zoom / Expand Video hint */}
        {photos.length > 0 && !currentFailed ? (
          <div
            style={{
              position: 'absolute',
              left: '12px',
              right: '12px',
              bottom: currentIsVideo ? '46px' : '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: '6px',
                alignItems: 'center',
                pointerEvents: 'auto',
              }}
            >
              {photos.length > 1
                ? photos.slice(0, 12).map((item, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={`View media ${idx + 1}`}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => setActiveIndex(idx)}
                        style={{
                          width: active ? '18px' : '8px',
                          height: '8px',
                          borderRadius: '999px',
                          border: 'none',
                          padding: 0,
                          backgroundColor: active
                            ? '#FFFFFF'
                            : 'rgba(255, 255, 255, 0.5)',
                          cursor: 'pointer',
                          transition: 'width 140ms ease',
                        }}
                      />
                    );
                  })
                : null}
            </div>

            {currentIsVideo ? (
              <button
                type="button"
                onClick={() => {
                  setZoomLevel(1);
                  setLightboxOpen(true);
                }}
                style={{
                  pointerEvents: 'auto',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                  color: '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ⛶ Expand video
              </button>
            ) : (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(15, 23, 42, 0.68)',
                  color: '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 700,
                }}
              >
                🔍 Tap to zoom
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* Desktop / Touch Thumbnail Strip */}
      {photos.length > 1 ? (
        <div
          role="list"
          aria-label="Listing media thumbnails"
          className="sx-desktop-only"
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '4px',
          }}
        >
          {photos.map((item, idx) => {
            const isItemVideo = isVideoMediaItem(item);
            const thumbUrl = resolveThumbUrl(item);
            const failed = failedIds.has(item.id) || !thumbUrl;
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="listitem"
                aria-label={isItemVideo ? `Select video ${idx + 1}` : `Select photo ${idx + 1}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => setActiveIndex(idx)}
                style={{
                  position: 'relative',
                  width: '76px',
                  height: '56px',
                  flexShrink: 0,
                  padding: 0,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: active
                    ? '2.5px solid var(--sx-brand)'
                    : '1px solid var(--sx-border)',
                  backgroundColor: isItemVideo ? '#0F172A' : 'var(--sx-surface-elevated)',
                  cursor: 'pointer',
                  opacity: active ? 1 : 0.78,
                }}
              >
                {!failed && thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={`${title} thumbnail ${idx + 1}`}
                    onError={() => markFailed(item.id)}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'flex',
                      width: '100%',
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      color: isItemVideo ? '#FFFFFF' : 'var(--sx-ink-muted)',
                    }}
                  >
                    {isItemVideo ? '🎬' : '📷'}
                  </span>
                )}
                {isItemVideo ? (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(2, 6, 23, 0.35)',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 800,
                      pointerEvents: 'none',
                    }}
                  >
                    ▶
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Fullscreen Zoom Lightbox */}
      {lightboxOpen && currentPhoto && (currentIsVideo ? currentVideoUrl : currentFullUrl) ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen photo viewer for ${title}`}
          data-testid="photo-lightbox-dialog"
          className="sx-listing-lightbox"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxOpen(false);
              setZoomLevel(1);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            backgroundColor: 'rgba(2, 6, 23, 0.94)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Lightbox Top Bar */}
          <div
            className="sx-listing-lightbox-bar"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '14px 18px',
              backgroundColor: 'rgba(15, 23, 42, 0.82)',
              borderBottom: '1px solid rgba(148, 163, 184, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {safeIndex + 1} / {photos.length}
              </span>
              {currentPhoto.takenInApp ? (
                <span
                  className="sx-desktop-only"
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(5, 150, 105, 0.9)',
                    color: '#FFFFFF',
                    fontSize: '11.5px',
                    fontWeight: 800,
                  }}
                >
                  ✓ Taken in App
                </span>
              ) : null}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {/* 1x / 2x / 3x Zoom Controls (images only) */}
              {!currentIsVideo ? (
                <div
                  role="group"
                  aria-label="Zoom level"
                  className="sx-desktop-only"
                  style={{ display: 'flex', gap: '4px' }}
                >
                  {ZOOM_LEVELS.map((lvl) => {
                    const selected = zoomLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setZoomLevel(lvl)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: selected
                            ? '1px solid #A78BFA'
                            : '1px solid rgba(148, 163, 184, 0.35)',
                          backgroundColor: selected
                            ? '#7459D9'
                            : 'rgba(30, 41, 59, 0.8)',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {lvl}×
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <button
                type="button"
                aria-label="Close fullscreen photo viewer"
                className="sx-listing-lightbox-close"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomLevel(1);
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(148, 163, 184, 0.4)',
                  backgroundColor: 'rgba(30, 41, 59, 0.85)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <span className="sx-listing-m">
                  <SxIcon name="close" size={24} />
                </span>
                <span className="sx-desktop-only">✕ Close</span>
              </button>
            </div>
          </div>

          {/* Lightbox Image Stage */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{
              position: 'relative',
              flex: 1,
              overflow: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            {photos.length > 1 ? (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo in lightbox"
                className="sx-listing-lightbox-arrow"
                style={{
                  position: 'fixed',
                  left: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 125,
                  width: '44px',
                  height: '44px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                  color: '#FFFFFF',
                  fontSize: '24px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ‹
              </button>
            ) : null}

            {currentIsVideo && currentVideoUrl ? (
              <video
                key={`lightbox-${currentPhoto.id}`}
                src={currentVideoUrl}
                poster={currentPosterUrl ?? undefined}
                controls
                playsInline
                preload="metadata"
                onError={() => markFailed(currentPhoto.id)}
                aria-label={`${title} — fullscreen video ${safeIndex + 1}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: 'calc(100dvh - 130px)',
                  width: 'min(960px, 100%)',
                  borderRadius: '10px',
                  backgroundColor: '#020617',
                }}
              />
            ) : currentFullUrl ? (
              <img
                src={currentFullUrl}
                alt={`${title} — full resolution photo ${safeIndex + 1}`}
                onClick={cycleZoom}
                onError={() => markFailed(currentPhoto.id)}
                style={{
                  maxWidth: zoomLevel === 1 ? '100%' : 'none',
                  maxHeight: zoomLevel === 1 ? 'calc(100dvh - 130px)' : 'none',
                  width: zoomLevel === 1 ? 'auto' : `${zoomLevel * 75}vw`,
                  objectFit: 'contain',
                  borderRadius: '8px',
                  cursor: zoomLevel === 3 ? 'zoom-out' : 'zoom-in',
                  transition: 'width 160ms ease',
                }}
              />
            ) : null}

            {photos.length > 1 ? (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo in lightbox"
                className="sx-listing-lightbox-arrow"
                style={{
                  position: 'fixed',
                  right: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 125,
                  width: '44px',
                  height: '44px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                  color: '#FFFFFF',
                  fontSize: '24px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ›
              </button>
            ) : null}
          </div>

          {currentPhoto.takenInApp ? (
            <span className="sx-listing-m sx-listing-taken" data-lightbox="true">
              <SxIcon name="verified" size={16} strokeWidth={2.2} />
              {t('listingTakenInAppBadge')}
            </span>
          ) : null}

          {/* Lightbox Footer Hint */}
          <div
            className="sx-desktop-only"
            style={{
              padding: '10px 18px',
              textAlign: 'center',
              color: 'rgba(226, 232, 240, 0.85)',
              fontSize: '12px',
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
            }}
          >
            {currentIsVideo
              ? 'Use video controls to play/pause · Use ← / → arrows to browse · Press Esc to close'
              : 'Click photo to cycle 1× / 2× / 3× zoom · Use ← / → arrows to browse · Press Esc to close'}
          </div>
        </div>
      ) : null}
    </div>
  );
}
