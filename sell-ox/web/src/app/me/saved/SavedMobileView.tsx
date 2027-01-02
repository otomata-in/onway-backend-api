'use client';

import type { WatchlistItemDto } from '@sellox/contracts';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWebLocale } from '../../../components/LocaleProvider';
import { MobileBarActions } from '../../../components/MobileBarSlot';
import { SxIcon } from '../../../components/SxIcon';
import { formatInr } from '../../../lib/consumerApi';
import { useMobileBarTitle } from '../../../lib/mobileBar';
import {
  MODE_BADGES,
  formatListRelative,
  formatListingCardPrice,
} from './mobileListHelpers';

const MAX_COMPARE = 4;

const VERDICT_BADGES: Readonly<
  Record<string, { readonly labelKey: string; readonly icon: string }>
> = {
  GOOD: { labelKey: 'shellFairPriceGreatCompact', icon: 'trending_down' },
  FAIR: { labelKey: 'shellFairPriceFairCompact', icon: 'check_circle' },
  HIGH: { labelKey: 'shellFairPriceHighCompact', icon: 'trending_up' },
};

const STATUS_KEYS: Readonly<Record<string, string>> = {
  SOLD: 'savedStatusSold',
  EXPIRED: 'savedStatusExpired',
  REMOVED: 'savedStatusRemoved',
};

type ViewMode = 'grid' | 'list';

function SavedPhoto({ item }: { readonly item: WatchlistItemDto }) {
  const [failed, setFailed] = useState(false);
  const variants = item.listing.thumbnail?.variants;
  const url = variants?.card720 ?? variants?.thumb320 ?? variants?.full1440 ?? null;
  return (
    <>
      <SxIcon name={(MODE_BADGES[item.listing.modeKey] ?? MODE_BADGES.all).icon} size={32} />
      {url && !failed ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : null}
    </>
  );
}

interface SavedCardProps {
  readonly item: WatchlistItemDto;
  readonly viewMode: ViewMode;
  readonly compareMode: boolean;
  readonly selected: boolean;
  readonly busy: boolean;
  readonly findSimilarHref: string;
  readonly onToggleCompare: () => void;
  readonly onRemove: () => void;
}

function SavedCard({
  item,
  viewMode,
  compareMode,
  selected,
  busy,
  findSimilarHref,
  onToggleCompare,
  onRemove,
}: SavedCardProps) {
  const { locale, tArb: t } = useWebLocale();
  const { listing } = item;
  const mode = MODE_BADGES[listing.modeKey] ?? MODE_BADGES.all;
  const verdict = VERDICT_BADGES[listing.fairPriceVerdict];
  const statusKey = STATUS_KEYS[listing.status];
  const unitPrice = listing.price.pricePerUnit?.formatted ?? null;
  const unitFirst = unitPrice !== null && listing.categoryKey === 'real_estate.land';
  const price = formatListingCardPrice(listing.price, t);
  const dropPct = Math.round(item.priceDropPct);

  const verdictBadge = verdict ? (
    <span
      className="sx-lists-micro"
      data-kind={listing.fairPriceVerdict}
      data-place={viewMode === 'grid' ? 'bottom' : undefined}
    >
      <SxIcon name={verdict.icon} size={13} />
      {t(verdict.labelKey)}
    </span>
  ) : null;

  return (
    <li>
      <article
        className="sx-lists-card sx-lists-item"
        data-selected={selected}
        data-off={statusKey !== undefined}
      >
        <div className="sx-lists-photo">
          <SavedPhoto item={item} />
          {compareMode ? null : statusKey || listing.status === 'RESERVED' ? (
            <span className="sx-lists-micro" data-kind="status">
              {t(statusKey ?? 'shellListingReserved')}
            </span>
          ) : (
            <span className="sx-lists-micro">
              <SxIcon name={mode.icon} size={12} />
              <span>{t(mode.labelKey)}</span>
            </span>
          )}
          {viewMode === 'grid' ? verdictBadge : null}
        </div>

        {compareMode ? (
          <label className="sx-lists-check">
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleCompare}
              aria-label={`${t('savedCompareToggle')}: ${listing.title}`}
            />
          </label>
        ) : (
          <button
            type="button"
            className="sx-lists-heart"
            disabled={busy}
            aria-label={`${t('shellWatchlistRemove')}: ${listing.title}`}
            onClick={onRemove}
          >
            <span>
              <SxIcon name="favorite" size={19} />
            </span>
          </button>
        )}

        <div className="sx-lists-item-body">
          <div className="sx-lists-item-price">
            {unitFirst ? unitPrice : price}
            {viewMode === 'list' ? verdictBadge : null}
          </div>
          {unitPrice ? (
            <div className="sx-lists-item-unit">
              {unitFirst ? t('shellListingTotalPrice', { price }) : unitPrice}
            </div>
          ) : null}
          <h2 className="sx-lists-item-title">
            <Link className="sx-lists-item-link" href={`/listing/${item.listingId}`}>
              {listing.title}
            </Link>
          </h2>
          {listing.cardSpecs.length > 0 ? (
            <div className="sx-lists-specs">
              {listing.cardSpecs.slice(0, 3).map((spec) => (
                <span key={spec.key}>{spec.valueText}</span>
              ))}
            </div>
          ) : null}
          <div className="sx-lists-item-meta">
            {listing.localityName}
            {listing.publishedAt
              ? ` · ${formatListRelative(listing.publishedAt, locale, t)}`
              : ''}
          </div>
          <div className="sx-lists-item-seller">
            {listing.seller.verifications.length > 0 ? (
              <SxIcon name="verified" size={14} color="var(--sx-success)" />
            ) : null}
            <span>{listing.seller.displayName}</span>
            {listing.seller.ratingAvg !== null ? (
              <b>
                <SxIcon name="star" size={13} />
                {listing.seller.ratingAvg.toFixed(1)}
              </b>
            ) : null}
          </div>
        </div>
      </article>

      {item.priceDropInr > 0 ? (
        <div className="sx-lists-drop">
          <b aria-hidden="true">
            <SxIcon name="trending_down" size={14} />▼ {formatInr(item.priceDropInr)} (-{dropPct}%)
          </b>
          <span>
            {t('savedPriceDropSinceSaved', {
              formattedDrop: formatInr(item.priceDropInr),
              pct: dropPct,
            })}
          </span>
          <s>{t('savedWasPrice', { formatted: formatInr(item.priceAtWatchInr) })}</s>
        </div>
      ) : null}

      {statusKey ? (
        <div className="sx-lists-off-row">
          <span className="sx-lists-micro" data-kind="status">
            {t(statusKey)}
          </span>
          <Link className="sx-lists-btn" data-kind="text" href={findSimilarHref}>
            <SxIcon name="search" size={16} />
            {t('savedFindSimilar')}
          </Link>
          <button
            type="button"
            className="sx-lists-btn"
            data-kind="text"
            style={{ color: 'var(--sx-danger)' }}
            disabled={busy}
            onClick={onRemove}
          >
            {t('savedRemove')}
          </button>
        </div>
      ) : null}
    </li>
  );
}

export interface SavedMobileViewProps {
  readonly items: readonly WatchlistItemDto[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly viewMode: ViewMode;
  readonly compareMode: boolean;
  readonly selectedIds: readonly string[];
  readonly removingId: string | null;
  readonly undoVisible: boolean;
  readonly undoBusy: boolean;
  readonly findSimilarHref: (item: WatchlistItemDto) => string;
  readonly onToggleView: () => void;
  readonly onToggleCompareMode: () => void;
  readonly onToggleCompare: (listingId: string) => void;
  readonly onRemove: (item: WatchlistItemDto) => void;
  readonly onUndo: () => void;
  readonly onRetry: () => void;
}

/** The app's saved items screen (`SavedItemsScreen`), shown at <=900px. */
export function SavedMobileView({
  items,
  loading,
  error,
  viewMode,
  compareMode,
  selectedIds,
  removingId,
  undoVisible,
  undoBusy,
  findSimilarHref,
  onToggleView,
  onToggleCompareMode,
  onToggleCompare,
  onRemove,
  onUndo,
  onRetry,
}: SavedMobileViewProps) {
  const { tArb: t } = useWebLocale();
  useMobileBarTitle(t('savedTitle', { count: items.length }));
  const [maxNotice, setMaxNotice] = useState(false);

  useEffect(() => {
    if (!maxNotice) return;
    const timer = window.setTimeout(() => setMaxNotice(false), 3000);
    return () => window.clearTimeout(timer);
  }, [maxNotice]);

  const handleToggleCompare = (listingId: string) => {
    if (selectedIds.length >= MAX_COMPARE && !selectedIds.includes(listingId)) {
      setMaxNotice(true);
      return;
    }
    onToggleCompare(listingId);
  };

  const showCompareCta = compareMode && selectedIds.length >= 2;

  return (
    <div className="sx-lists-m">
      <MobileBarActions>
        <button
          type="button"
          className="sx-mobile-bar-btn"
          aria-label={t('savedToggleLayoutTooltip')}
          onClick={onToggleView}
        >
          <SxIcon name={viewMode === 'grid' ? 'view_list' : 'grid_view'} size={22} />
        </button>
        <button
          type="button"
          className="sx-mobile-bar-btn"
          aria-label={t('savedCompareToggle')}
          aria-pressed={compareMode}
          onClick={onToggleCompareMode}
        >
          <SxIcon
            name={compareMode ? 'close' : 'compare_arrows'}
            size={22}
            color={compareMode ? 'var(--sx-mode-primary)' : undefined}
          />
        </button>
        <Link
          className="sx-mobile-bar-btn"
          aria-label={t('savedAlertsTooltip')}
          href="/me/alerts"
        >
          <SxIcon name="notifications" size={22} />
        </Link>
      </MobileBarActions>

      {compareMode ? (
        <div className="sx-lists-banner" role="status">
          {t('savedCompareBanner')}
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className="sx-lists-state">
          <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
        </div>
      ) : items.length === 0 && error ? (
        <div className="sx-lists-state" role="alert">
          <SxIcon name="warning" size={40} color="var(--sx-danger)" />
          <h2 className="sx-lists-state-title">{t('savedLoadError')}</h2>
          <button type="button" className="sx-lists-btn" onClick={onRetry}>
            {t('savedRetry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="sx-lists-state">
          <SxIcon name="favorite" size={48} color="var(--sx-ink-muted)" />
          <h2 className="sx-lists-state-title">{t('savedEmptyTitle')}</h2>
          <p className="sx-lists-state-text">{t('savedEmptySubtitle')}</p>
          <Link className="sx-lists-btn" href="/explore">
            {t('savedExploreNearby')}
          </Link>
        </div>
      ) : (
        <>
          {error ? (
            <div className="sx-lists-alert" role="alert">
              {error}
            </div>
          ) : null}
          <ul className="sx-lists-saved" data-view={viewMode} data-compare={showCompareCta}>
            {items.map((item) => (
              <SavedCard
                key={item.listingId}
                item={item}
                viewMode={viewMode}
                compareMode={compareMode}
                selected={selectedIds.includes(item.listingId)}
                busy={removingId === item.listingId}
                findSimilarHref={findSimilarHref(item)}
                onToggleCompare={() => handleToggleCompare(item.listingId)}
                onRemove={() => onRemove(item)}
              />
            ))}
          </ul>
        </>
      )}

      {showCompareCta ? (
        <div className="sx-lists-bottom">
          <Link
            className="sx-lists-btn"
            href={`/compare?ids=${encodeURIComponent(selectedIds.join(','))}`}
          >
            <SxIcon name="compare_arrows" size={20} />
            {t('savedCompareCta', { count: selectedIds.length })}
          </Link>
        </div>
      ) : null}

      {maxNotice ? (
        <div className="sx-lists-snack" role="status" data-raised={showCompareCta}>
          <span>{t('savedCompareMaxToast')}</span>
        </div>
      ) : undoVisible ? (
        <div className="sx-lists-snack" role="status" data-raised={showCompareCta}>
          <span>{t('savedRemovedToast')}</span>
          <button type="button" disabled={undoBusy} onClick={onUndo}>
            {undoBusy ? t('statusLoading') : t('savedUndo')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
