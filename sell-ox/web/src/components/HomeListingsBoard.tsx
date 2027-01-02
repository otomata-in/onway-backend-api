'use client';

import type { ModeKey, PublicListingDto, WatchlistItemDto } from '@sellox/contracts';
import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { apiFetch, readWebSession } from '../lib/consumerApi';
import { getLocalizedModeLabel, type SupportedWebLocale } from '../lib/seoMetadata';
import { ListingCard, VerdictTag, formatCardPrice } from './ListingCard';
import { useT } from './LocaleProvider';
import { SxIcon } from './SxIcon';

export type ListingViewMode = 'large' | 'grid' | 'compact' | 'list';

const VIEW_STORAGE_KEY = 'sellox_listing_view_v1';
const VIEW_EVENT = 'sellox:listing-view-changed';

function readListingView(): ListingViewMode {
  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (saved === 'large' || saved === 'compact' || saved === 'list') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'grid';
}

function subscribeListingView(listener: () => void): () => void {
  window.addEventListener(VIEW_EVENT, listener);
  return () => window.removeEventListener(VIEW_EVENT, listener);
}

/** Saved card layout, shared by the board and the mobile filter rail. */
export function useListingView(): ListingViewMode {
  return useSyncExternalStore(subscribeListingView, readListingView, () => 'grid');
}

export function saveListingView(next: ListingViewMode): void {
  try {
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(VIEW_EVENT));
}

export interface HomeListingsBoardProps {
  readonly listings: readonly PublicListingDto[];
  readonly locale: SupportedWebLocale;
  readonly activeMode: ModeKey;
  readonly inspectedLabel: string;
}

function ViewLargeIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="11" rx="2" />
      <line x1="3" y1="18" x2="15" y2="18" />
      <line x1="3" y1="21" x2="11" y2="21" />
    </svg>
  );
}

function ViewGridIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
    </svg>
  );
}

function ViewCompactIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1" />
    </svg>
  );
}

function ViewListIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="5" height="5" rx="1" />
      <line x1="11" y1="6.5" x2="21" y2="6.5" />
      <rect x="3" y="14" width="5" height="5" rx="1" />
      <line x1="11" y1="16.5" x2="21" y2="16.5" />
    </svg>
  );
}

export function HomeListingsBoard({
  listings,
  locale,
  activeMode,
  inspectedLabel,
}: HomeListingsBoardProps) {
  const viewMode = useListingView();

  const cardVariant = viewMode === 'list' ? 'list' : 'grid';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <SavedSuggestionsRail listings={listings} />
      <div
        className="sx-home-view-row"
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span
          className="sx-desktop-only"
          style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--sx-ink-muted, #64748B)',
          }}
        >
          View:
        </span>
        <div
          role="group"
          aria-label="Change listing view layout"
          data-testid="home-listing-view-switcher"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '3px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
            border: '1px solid var(--sx-border, #CBD5E1)',
          }}
        >
          {(
            [
              { id: 'large', label: 'Large', icon: (a: boolean) => <ViewLargeIcon active={a} /> },
              { id: 'grid', label: 'Grid', icon: (a: boolean) => <ViewGridIcon active={a} /> },
              {
                id: 'compact',
                label: 'Compact',
                icon: (a: boolean) => <ViewCompactIcon active={a} />,
              },
              { id: 'list', label: 'List', icon: (a: boolean) => <ViewListIcon active={a} /> },
            ] as const
          ).map((opt) => {
            const active = viewMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                aria-label={opt.label}
                onClick={() => saveListingView(opt.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 600,
                  backgroundColor: active
                    ? 'var(--sx-surface, #FFFFFF)'
                    : 'transparent',
                  color: active
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-ink-secondary, #475569)',
                  boxShadow: active ? '0 1px 3px rgba(15, 23, 42, 0.1)' : 'none',
                }}
              >
                {opt.icon(active)}
                <span className="sx-desktop-only">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="sx-home-grid"
        data-view-mode={viewMode}
      >
        {listings.map((item) => (
          <ListingCard
            key={item.id}
            listing={item}
            variant={cardVariant}
            locale={locale}
            showModeBadge={activeMode === 'all'}
            modeLabel={getLocalizedModeLabel(item.modeKey, locale)}
            inspectedLabel={inspectedLabel}
          />
        ))}
      </div>
    </div>
  );
}


/** Feed listings in the categories the visitor has saved, as on the app's Browse screen. */
function SavedSuggestionsRail({
  listings,
}: {
  readonly listings: readonly PublicListingDto[];
}) {
  const t = useT();
  const [saved, setSaved] = useState<readonly WatchlistItemDto[]>([]);

  useEffect(() => {
    // Only the mobile layout shows the rail, so desktop skips the request.
    if (!window.matchMedia('(max-width: 900px)').matches || !readWebSession()) {
      return;
    }
    let cancelled = false;
    apiFetch<WatchlistItemDto[]>('/v1/watchlist')
      .then((items) => {
        if (!cancelled && Array.isArray(items)) setSaved(items);
      })
      .catch(() => {
        // Optional rail: hide it rather than disturb the feed.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestions = useMemo(() => {
    const savedIds = new Set(saved.map((item) => item.listingId));
    const categories = new Set(saved.map((item) => item.listing.categoryKey));
    return listings
      .filter((item) => categories.has(item.categoryKey) && !savedIds.has(item.id))
      .slice(0, 4);
  }, [listings, saved]);

  if (suggestions.length < 2) {
    return null;
  }

  return (
    <section className="sx-home-mobile-only sx-home-saved" aria-labelledby="home-saved-heading">
      <h2 id="home-saved-heading">{t('browseRailBecauseYouSaved')}</h2>
      <div className="sx-home-saved-rail">
        {suggestions.map((item) => (
          <Link
            key={item.id}
            href={`/listing/${encodeURIComponent(item.id)}`}
            className="sx-home-saved-card"
          >
            <span className="sx-home-saved-title">{item.title}</span>
            <span className="sx-home-saved-price">
              <strong className="sx-tabular">{formatCardPrice(item, t)}</strong>
              <VerdictTag verdict={item.fairPriceVerdict} />
            </span>
            <span className="sx-home-saved-place">{item.localityName}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Mobile empty and error states of the feed (app Browse screen). */
export function HomeFeedNotice({
  failed,
  areaLabel,
  widenHref,
  clearHref,
}: {
  readonly failed: boolean;
  readonly areaLabel: string | null;
  readonly widenHref: string | null;
  readonly clearHref: string;
}) {
  const t = useT();
  return (
    <div className="sx-home-mobile-only sx-home-notice" role="status">
      <SxIcon name={failed ? 'error' : 'search_off'} size={failed ? 40 : 48} />
      <p className="sx-home-notice-title">
        {t(failed ? 'browseErrorLoading' : 'browseEmptyTitle')}
      </p>
      {failed ? (
        <button
          type="button"
          className="sx-home-btn"
          onClick={() => window.location.reload()}
        >
          {t('browseRetry')}
        </button>
      ) : (
        <>
          <p className="sx-home-notice-text">
            {t('browseEmptySubtitleForArea', {
              areaLabel: areaLabel ?? t('browseAllIndiaLabel'),
            })}
          </p>
          <div className="sx-home-notice-actions">
            {widenHref ? (
              <a href={widenHref} className="sx-home-btn">
                {t('browseWidenRadius')}
              </a>
            ) : null}
            <a href={clearHref} className="sx-home-btn sx-home-btn-outline">
              {t('browseClearFilters')}
            </a>
          </div>
        </>
      )}
    </div>
  );
}
