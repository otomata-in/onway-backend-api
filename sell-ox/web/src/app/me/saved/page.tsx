'use client';

import type { WatchlistItemDto } from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '../../../components/LocaleProvider';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import { MobileLoadingState } from './MobileLoadingState';
import { MobileSignInState } from './MobileSignInState';
import { SavedMobileView } from './SavedMobileView';

type ViewMode = 'grid' | 'list';

function resolveThumbnailUrl(item: WatchlistItemDto): string | null {
  return (
    item.listing.thumbnail?.variants?.thumb320 ??
    item.listing.thumbnail?.variants?.card720 ??
    item.listing.thumbnail?.variants?.full1440 ??
    null
  );
}

function WatchlistThumbnail({
  item,
  modeLabel,
  viewMode,
}: {
  readonly item: WatchlistItemDto;
  readonly modeLabel: string;
  readonly viewMode: ViewMode;
}) {
  const [failed, setFailed] = useState(false);
  const url = resolveThumbnailUrl(item);
  const isList = viewMode === 'list';

  const boxStyle = isList
    ? {
        width: '136px',
        minWidth: '136px',
        height: '104px',
        borderRadius: '10px',
      }
    : {
        width: '100%',
        height: '164px',
        borderRadius: '10px',
      };

  if (!url || failed) {
    return (
      <div
        aria-hidden="true"
        style={{
          ...boxStyle,
          backgroundColor: 'var(--sx-surface-elevated)',
          border: '1px solid var(--sx-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--sx-ink-muted)',
          fontSize: '12.5px',
          fontWeight: 700,
        }}
      >
        {modeLabel}
      </div>
    );
  }

  return (
    <div
      style={{
        ...boxStyle,
        overflow: 'hidden',
        backgroundColor: 'var(--sx-surface-elevated)',
        border: '1px solid var(--sx-border-subtle)',
      }}
    >
      <img
        src={url}
        alt={item.listing.title}
        onError={() => setFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );
}

export default function WatchlistPage() {
  const t = useT();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<WatchlistItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [compareMode, setCompareMode] = useState(false);
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);

  // Undo toast state
  const [undoItem, setUndoItem] = useState<WatchlistItemDto | null>(null);
  const [restoringUndo, setRestoringUndo] = useState(false);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const loadWatchlist = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<WatchlistItemDto[]>('/v1/watchlist');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('savedLoadError'),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (session) {
      void loadWatchlist();
    }
  }, [session, loadWatchlist]);

  const handleRemove = async (targetItem: WatchlistItemDto) => {
    setRemovingId(targetItem.listingId);
    setErrorMsg(null);
    try {
      await apiFetch(`/v1/watchlist/${targetItem.listingId}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.listingId !== targetItem.listingId));
      setSelectedCompareIds((prev) => prev.filter((id) => id !== targetItem.listingId));

      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
      setUndoItem(targetItem);
      undoTimerRef.current = window.setTimeout(() => {
        setUndoItem(null);
        undoTimerRef.current = null;
      }, 6500);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('savedUnwatchError'),
      );
    } finally {
      setRemovingId(null);
    }
  };

  const handleUndoRemove = async () => {
    if (!undoItem) return;
    const itemToRestore = undoItem;
    setRestoringUndo(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/v1/watchlist/${itemToRestore.listingId}`, {
        method: 'PUT',
        body: { notifyOnPriceDrop: true },
      });
      setItems((prev) => {
        if (prev.some((i) => i.listingId === itemToRestore.listingId)) {
          return prev;
        }
        return [itemToRestore, ...prev];
      });
      setUndoItem(null);
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('savedUnwatchError'),
      );
    } finally {
      setRestoringUndo(false);
    }
  };

  const toggleCompareSelection = (listingId: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(listingId)) {
        return prev.filter((id) => id !== listingId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), listingId];
      }
      return [...prev, listingId];
    });
  };

  if (!hydrated) {
    return (
      <>
        <MobileLoadingState />
        <div className="sx-desktop-only" style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '15px' }}>
          {t('statusLoading')}
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
      <MobileSignInState icon="favorite" text={t('savedEmptySubtitle')} from="/me/saved" />
      <section
        className="sx-desktop-only"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
          Sign in to view your Watchlist
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--sx-ink-secondary)', fontSize: '14.5px' }}>
          Track price drops on saved cars, properties, mobiles, and local deals across India.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          {t('actionSignIn')}
        </Link>
      </section>
      </>
    );
  }

  const priceDropsCount = items.filter((i) => i.priceDropInr > 0).length;

  const findSimilarHref = (item: WatchlistItemDto) =>
    `/explore?mode=${encodeURIComponent(item.listing.modeKey)}&q=${encodeURIComponent(
      item.listing.title.split(/\s+/).slice(0, 3).join(' '),
    )}`;

  const toggleCompareMode = () => {
    setCompareMode((prev) => {
      if (prev) setSelectedCompareIds([]);
      return !prev;
    });
  };

  return (
    <>
    <SavedMobileView
      items={items}
      loading={loading}
      error={errorMsg}
      viewMode={viewMode}
      compareMode={compareMode}
      selectedIds={selectedCompareIds}
      removingId={removingId}
      undoVisible={undoItem !== null}
      undoBusy={restoringUndo}
      findSimilarHref={findSimilarHref}
      onToggleView={() => setViewMode((mode) => (mode === 'grid' ? 'list' : 'grid'))}
      onToggleCompareMode={toggleCompareMode}
      onToggleCompare={toggleCompareSelection}
      onRemove={(item) => void handleRemove(item)}
      onUndo={() => void handleUndoRemove()}
      onRetry={() => void loadWatchlist()}
    />
    <div className="sx-desktop-only" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: compareMode ? '72px' : '0' }}>
      <header
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', marginBottom: '4px' }}>
            <Link href="/me" style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 700 }}>
              ← Account &amp; Seller Dashboard
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            {t('savedTitle', { count: items.length })}
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
            Automatic price-at-watch tracking.{' '}
            {priceDropsCount > 0 ? (
              <strong style={{ color: 'var(--sx-success)' }}>
                {priceDropsCount} {priceDropsCount === 1 ? 'item has' : 'items have'} dropped in price!
              </strong>
            ) : (
              'We highlight instant discounts whenever a seller lowers their asking price.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Grid / List Toggle */}
          <div
            role="group"
            aria-label={t('savedToggleLayoutTooltip')}
            style={{
              display: 'inline-flex',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              overflow: 'hidden',
            }}
          >
            {(['grid', 'list'] as const).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  style={{
                    padding: '8px 12px',
                    border: 'none',
                    borderRight: mode === 'grid' ? '1px solid var(--sx-border)' : 'none',
                    backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface-subtle)',
                    color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'grid' ? t('browseGridTooltip') : t('browseListTooltip')}
                </button>
              );
            })}
          </div>

          {/* Compare Mode Toggle */}
          {items.length >= 2 && (
            <button
              type="button"
              onClick={toggleCompareMode}
              style={{
                padding: '9px 13px',
                borderRadius: '8px',
                border: compareMode
                  ? '1px solid var(--sx-brand)'
                  : '1px solid var(--sx-border)',
                backgroundColor: compareMode
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface-subtle)',
                color: compareMode ? 'var(--sx-brand)' : 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {compareMode ? t('actionCancel') : t('savedCompareToggle')}
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadWatchlist()}
            disabled={loading}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? t('statusLoading') : t('agentActionsRefresh')}
          </button>

          <Link
            href="/me/alerts"
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: 'var(--sx-brand)',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            {t('alertsTitle')}
          </Link>
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
            color: 'var(--sx-ink-secondary)',
          }}
        >
          {t('statusLoading')}
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            {t('savedEmptyTitle')}
          </h2>
          <p style={{ margin: '0 0 18px', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
            {t('savedEmptySubtitle')}
          </p>
          <Link
            href="/explore"
            style={{
              display: 'inline-flex',
              padding: '10px 18px',
              borderRadius: '9px',
              backgroundColor: 'var(--sx-brand)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '14px',
              textDecoration: 'none',
            }}
          >
            {t('savedExploreNearby')}
          </Link>
        </div>
      ) : (
        <div
          style={
            viewMode === 'grid'
              ? {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
                  gap: '16px',
                }
              : {
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }
          }
        >
          {items.map((item) => {
            const theme = MODE_THEMES[item.listing.modeKey] ?? MODE_THEMES.all;
            const hasDrop = item.priceDropInr > 0;
            const priceIncreased = item.currentPriceInr > item.priceAtWatchInr;
            const isUnavailable =
              item.listing.status === 'SOLD' || item.listing.status === 'EXPIRED';
            const isSelectedForCompare = selectedCompareIds.includes(item.listingId);

            return (
              <article
                key={item.listingId}
                style={{
                  backgroundColor: 'var(--sx-surface)',
                  border: isSelectedForCompare
                    ? '2px solid var(--sx-brand)'
                    : hasDrop
                      ? '2px solid var(--sx-success)'
                      : '1px solid var(--sx-border)',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: viewMode === 'list' ? 'row' : 'column',
                  justifyContent: 'space-between',
                  alignItems: viewMode === 'list' ? 'flex-start' : 'stretch',
                  flexWrap: viewMode === 'list' ? 'wrap' : 'nowrap',
                  gap: '14px',
                  opacity: isUnavailable ? 0.68 : 1,
                }}
              >
                {/* Thumbnail + Compare Checkbox */}
                <div
                  style={{
                    position: 'relative',
                    ...(viewMode === 'list' ? { flexShrink: 0 } : {}),
                  }}
                >
                  {compareMode && (
                    <label
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        zIndex: 2,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(15, 23, 42, 0.82)',
                        color: '#FFFFFF',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelectedForCompare}
                        onChange={() => toggleCompareSelection(item.listingId)}
                        style={{ accentColor: 'var(--sx-brand)' }}
                      />
                      {t('savedCompareToggle')}
                    </label>
                  )}

                  <Link
                    href={`/listing/${item.listingId}`}
                    style={{ display: 'block', textDecoration: 'none' }}
                  >
                    <WatchlistThumbnail
                      item={item}
                      modeLabel={theme.label}
                      viewMode={viewMode}
                    />
                  </Link>
                </div>

                {/* Main Content */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flex: 1,
                    minWidth: '240px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          backgroundColor: theme.softBg,
                          color: theme.accent,
                          border: `1px solid ${theme.border}`,
                        }}
                      >
                        {theme.label}
                      </span>

                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor:
                            item.listing.status === 'ACTIVE'
                              ? 'rgba(16, 185, 129, 0.14)'
                              : isUnavailable
                                ? 'var(--sx-danger-soft)'
                                : 'var(--sx-surface-elevated)',
                          color:
                            item.listing.status === 'ACTIVE'
                              ? 'var(--sx-success)'
                              : isUnavailable
                                ? 'var(--sx-danger)'
                                : 'var(--sx-ink-secondary)',
                        }}
                      >
                        {item.listing.status === 'SOLD'
                          ? t('savedStatusSold')
                          : item.listing.status === 'EXPIRED'
                            ? t('savedStatusExpired')
                            : item.listing.status === 'REMOVED'
                              ? t('savedStatusRemoved')
                              : item.listing.status}
                      </span>
                    </div>

                    <Link
                      href={`/listing/${item.listingId}`}
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: 'var(--sx-ink)',
                        textDecoration: 'none',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.listing.title}
                    </Link>

                    <div style={{ fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                      {item.listing.localityName}, {item.listing.district} · Code{' '}
                      <code style={{ fontSize: '12px', color: 'var(--sx-ink)' }}>
                        {item.listing.publicCode}
                      </code>
                    </div>

                    {/* Price Comparison Box */}
                    <div
                      style={{
                        backgroundColor: hasDrop
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'var(--sx-surface-subtle)',
                        border: `1px solid ${hasDrop ? 'var(--sx-success)' : 'var(--sx-border-subtle)'}`,
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)', display: 'block' }}>
                            Current Price
                          </span>
                          <strong style={{ fontSize: '19px', color: 'var(--sx-ink)', fontWeight: 800 }}>
                            {formatInr(item.currentPriceInr)}
                          </strong>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)', display: 'block' }}>
                            Price at Watch
                          </span>
                          <span
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 600,
                              color: 'var(--sx-ink-secondary)',
                              textDecoration: hasDrop ? 'line-through' : 'none',
                            }}
                          >
                            {t('savedWasPrice', { formatted: formatInr(item.priceAtWatchInr) })}
                          </span>
                        </div>
                      </div>

                      {hasDrop ? (
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            alignSelf: 'flex-start',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            backgroundColor: '#047857',
                            color: '#FFFFFF',
                            fontSize: '11.5px',
                            fontWeight: 800,
                          }}
                        >
                          ▼ {t('savedPriceDropSinceSaved', { formattedDrop: formatInr(item.priceDropInr), pct: item.priceDropPct })}
                        </div>
                      ) : priceIncreased ? (
                        <div style={{ fontSize: '12px', color: 'var(--sx-warning)', fontWeight: 600 }}>
                          ▲ Increased by {formatInr(item.currentPriceInr - item.priceAtWatchInr)} since watched
                        </div>
                      ) : (
                        <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', fontWeight: 500 }}>
                          No price change since {new Date(item.watchedAt).toLocaleDateString('en-IN')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--sx-border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <Link
                        href={`/listing/${item.listingId}`}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        {t('notifActionViewListing')}
                      </Link>

                      {isUnavailable && (
                        <Link
                          href={findSimilarHref(item)}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-brand-border)',
                            backgroundColor: 'var(--sx-brand-soft)',
                            color: 'var(--sx-brand)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          {t('savedFindSimilar')}
                        </Link>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={removingId === item.listingId}
                      onClick={() => void handleRemove(item)}
                      style={{
                        padding: '8px 13px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-danger)',
                        backgroundColor: 'var(--sx-danger-soft)',
                        color: 'var(--sx-danger)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: removingId === item.listingId ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {removingId === item.listingId ? t('statusLoading') : t('savedRemove')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Compare Selected CTA */}
      {compareMode && selectedCompareIds.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 80,
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            border: '1px solid #334155',
            borderRadius: '999px',
            padding: '10px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: 'var(--sx-shadow-lg)',
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: 700 }}>
            {selectedCompareIds.length} / 4 selected
          </span>
          {selectedCompareIds.length >= 2 ? (
            <Link
              href={`/compare?ids=${encodeURIComponent(selectedCompareIds.join(','))}`}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              {t('savedCompareCta', { count: selectedCompareIds.length })} →
            </Link>
          ) : (
            <span style={{ fontSize: '12.5px', color: '#94A3B8' }}>
              {t('savedCompareBanner')}
            </span>
          )}
          <button
            type="button"
            onClick={() => setSelectedCompareIds([])}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#CBD5E1',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('actionClear')}
          </button>
        </div>
      )}

      {/* Undo Remove Toast */}
      {undoItem && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: compareMode && selectedCompareIds.length > 0 ? '80px' : '20px',
            right: '20px',
            zIndex: 85,
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: 'var(--sx-shadow-lg)',
            maxWidth: '400px',
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            {t('savedRemovedToast')}: &ldquo;{undoItem.listing.title.slice(0, 36)}
            {undoItem.listing.title.length > 36 ? '…' : ''}&rdquo;
          </span>
          <button
            type="button"
            disabled={restoringUndo}
            onClick={() => void handleUndoRemove()}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: restoringUndo ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {restoringUndo ? t('statusLoading') : t('savedUndo')}
          </button>
          <button
            type="button"
            aria-label="Dismiss undo notification"
            onClick={() => setUndoItem(null)}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#94A3B8',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>
      )}
    </div>
    </>
  );
}
