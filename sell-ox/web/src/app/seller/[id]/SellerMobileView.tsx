'use client';

import type {
  DealReviewDto,
  ListingCardDto,
  PublicUserListingsStatus,
  PublicUserProfileDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useWebLocale } from '../../../components/LocaleProvider';
import { MobileBarActions } from '../../../components/MobileBarSlot';
import { SxIcon } from '../../../components/SxIcon';
import { useMobileBarTitle } from '../../../lib/mobileBar';
import { formatListDay, formatListingCardPrice } from '../../me/saved/mobileListHelpers';

const REVIEW_EDIT_WINDOW_MS = 48 * 60 * 60 * 1000;

type SellerTab = PublicUserListingsStatus | 'REVIEWS';

function responseTimeKey(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return 'sellerRepliesWhenAvailable';
  if (minutes <= 30) return 'sellerRepliesIn30Min';
  if (minutes <= 120) return 'sellerRepliesWithin2Hrs';
  return 'sellerRepliesWithinDay';
}

function reviewWindowKey(review: DealReviewDto): string {
  if (review.editCount > 0) return 'sellerReviewEditedBadge';
  return Date.now() - Date.parse(review.createdAt) <= REVIEW_EDIT_WINDOW_MS
    ? 'sellerReviewEditOpenBadge'
    : 'sellerReviewVerifiedWindowBadge';
}

export interface SellerMobileViewProps {
  readonly profile: PublicUserProfileDto;
  readonly listings: readonly ListingCardDto[];
  readonly listingsLoading: boolean;
  readonly reviews: readonly DealReviewDto[];
  readonly statusTab: PublicUserListingsStatus;
  readonly onChangeStatusTab?: (status: PublicUserListingsStatus) => void;
  readonly isOwnProfile: boolean;
  readonly isSignedIn: boolean;
  readonly isBlocked: boolean;
  readonly blockBusy: boolean;
  readonly notice: string | null;
  readonly onShare: () => void;
  readonly onReport: () => void;
  readonly onBlock: () => Promise<void>;
  readonly formatVerification: (code: string) => string;
  readonly formatReviewTag: (tag: string) => string;
}

/** The app's public seller screen (`PublicSellerScreen`), shown at <=900px. */
export function SellerMobileView({
  profile,
  listings,
  listingsLoading,
  reviews,
  statusTab,
  onChangeStatusTab,
  isOwnProfile,
  isSignedIn,
  isBlocked,
  blockBusy,
  notice,
  onShare,
  onReport,
  onBlock,
  formatVerification,
  formatReviewTag,
}: SellerMobileViewProps) {
  const { locale, tArb: t } = useWebLocale();
  useMobileBarTitle(profile.displayName);
  const [showReviews, setShowReviews] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const activeTab: SellerTab = showReviews ? 'REVIEWS' : statusTab;
  const tabs: readonly { readonly key: SellerTab; readonly label: string }[] = [
    { key: 'ACTIVE', label: `${t('sellerActiveTab')} (${profile.activeListingCount})` },
    { key: 'SOLD', label: `${t('sellerSoldTab')} (${profile.soldCount})` },
    { key: 'REVIEWS', label: `${t('sellerReviewsTab')} (${profile.ratingCount})` },
  ];

  const selectTab = (tab: SellerTab) => {
    setShowReviews(tab === 'REVIEWS');
    if (tab !== 'REVIEWS') onChangeStatusTab?.(tab);
  };

  const runMenuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <div className="sx-lists-m">
      <MobileBarActions>
        {isOwnProfile ? (
          <button
            type="button"
            className="sx-mobile-bar-btn"
            aria-label={t('actionShare')}
            onClick={onShare}
          >
            <SxIcon name="share" size={22} />
          </button>
        ) : (
          <button
            type="button"
            className="sx-mobile-bar-btn"
            aria-label={t('exploreMoreFilters')}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <SxIcon name="more_vert" size={22} />
          </button>
        )}
      </MobileBarActions>

      {menuOpen ? (
        <>
          <div className="sx-lists-menu-backdrop" onClick={() => setMenuOpen(false)} />
          <div
            className="sx-lists-menu"
            role="menu"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setMenuOpen(false);
            }}
          >
            <button type="button" role="menuitem" autoFocus onClick={() => runMenuAction(onReport)}>
              {t('sellerReportSeller')}
            </button>
            {!isBlocked ? (
              <button
                type="button"
                role="menuitem"
                disabled={blockBusy}
                onClick={() =>
                  runMenuAction(() => (isSignedIn ? setConfirmBlock(true) : void onBlock()))
                }
              >
                {t('sellerBlockSeller')}
              </button>
            ) : null}
            <button type="button" role="menuitem" onClick={() => runMenuAction(onShare)}>
              {t('actionShare')}
            </button>
          </div>
        </>
      ) : null}

      <div className="sx-lists-seller-head">
        {profile.avatarUrl && !avatarFailed ? (
          <img
            className="sx-lists-avatar"
            src={profile.avatarUrl}
            alt=""
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <span className="sx-lists-avatar" aria-hidden="true">
            {Array.from(profile.displayName)[0]?.toUpperCase() ?? 'S'}
          </span>
        )}
        <div style={{ minWidth: 0 }}>
          <h2 className="sx-lists-seller-name">{profile.displayName}</h2>
          {profile.localityName ? (
            <div className="sx-lists-seller-place">{profile.localityName}</div>
          ) : null}
          <div className="sx-lists-seller-since">
            {t('sellerMemberSince', { dateLabel: formatListDay(profile.memberSince, locale) })}
          </div>
        </div>
      </div>

      {profile.isProSeller || profile.verifications.length > 0 ? (
        <div className="sx-lists-badges">
          {profile.isProSeller ? (
            <span className="sx-lists-badge" data-kind="pro">
              <SxIcon name="star" size={16} />
              Pro
            </span>
          ) : null}
          {profile.verifications.map((code) => (
            <span key={code} className="sx-lists-badge">
              <SxIcon name="verified" size={16} />
              {formatVerification(code)}
            </span>
          ))}
        </div>
      ) : null}

      <div className="sx-lists-seller-stats">
        <span>
          {t('sellerSoldCountLabel')}: {profile.soldCount}
        </span>
        {profile.ratingAvg !== null ? (
          <span>
            ★ {profile.ratingAvg.toFixed(1)} ({profile.ratingCount})
          </span>
        ) : null}
        <span>{t(responseTimeKey(profile.responseTimeMinutes))}</span>
      </div>

      {isBlocked ? (
        <div className="sx-lists-blocked" role="status">
          {t('sellerBlockedBanner')}
        </div>
      ) : null}

      <div className="sx-lists-tabs" role="tablist" aria-label={profile.displayName}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            className="sx-lists-tab"
            aria-selected={activeTab === tab.key}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
              selectTab(tab.key);
            }}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'REVIEWS' ? (
        reviews.length === 0 ? (
          <div className="sx-lists-state" data-size="tab">
            <p className="sx-lists-state-text">{t('sellerNoVerifiedDealReviews')}</p>
          </div>
        ) : (
          <ul className="sx-lists-rows">
            {reviews.map((review) => (
              <li key={review.id} className="sx-lists-card sx-lists-review">
                <div className="sx-lists-review-head">
                  <span>{review.reviewer?.displayName ?? t('sellerReviewVerifiedDealBadge')}</span>
                  <span
                    className="sx-lists-stars"
                    role="img"
                    aria-label={`${review.rating} / 5`}
                  >
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(Math.max(0, 5 - review.rating))}
                  </span>
                </div>
                <div className="sx-lists-tags">
                  <span className="sx-lists-tag" data-kind="good">
                    {t('sellerReviewVerifiedDealBadge')}
                  </span>
                  <span className="sx-lists-tag">{t(reviewWindowKey(review))}</span>
                </div>
                {review.tags.length > 0 ? (
                  <div className="sx-lists-tags">
                    {review.tags.map((tag) => (
                      <span key={tag} className="sx-lists-tag" data-kind="mode">
                        {formatReviewTag(tag)}
                      </span>
                    ))}
                  </div>
                ) : null}
                {review.comment?.trim() ? (
                  <p className="sx-lists-review-text">{review.comment.trim()}</p>
                ) : null}
                <div className="sx-lists-review-meta">
                  {review.listingTitle ? (
                    <>
                      {review.listingId ? (
                        <Link href={`/listing/${encodeURIComponent(review.listingId)}`}>
                          {review.listingTitle}
                        </Link>
                      ) : (
                        review.listingTitle
                      )}
                      {' · '}
                    </>
                  ) : null}
                  {formatListDay(review.createdAt, locale)}
                </div>
              </li>
            ))}
          </ul>
        )
      ) : listingsLoading ? (
        <div className="sx-lists-state" data-size="tab">
          <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
        </div>
      ) : listings.length === 0 ? (
        <div className="sx-lists-state" data-size="tab">
          <p className="sx-lists-state-text">
            {t(activeTab === 'SOLD' ? 'sellerNoSoldListings' : 'sellerNoActiveListings')}
          </p>
        </div>
      ) : (
        <ul className="sx-lists-rows">
          {listings.map((item) => (
            <li key={item.id}>
              <Link
                className="sx-lists-card sx-lists-row"
                href={`/listing/${encodeURIComponent(item.id)}`}
              >
                <div className="sx-lists-row-main">
                  <div className="sx-lists-row-title">{item.title}</div>
                  <div className="sx-lists-row-place">{item.localityName}</div>
                </div>
                <span className="sx-lists-row-price">{formatListingCardPrice(item.price, t)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {confirmBlock ? (
        <div
          className="sx-lists-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="seller-block-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmBlock(false);
          }}
        >
          <div className="sx-lists-dialog-panel">
            <h2 id="seller-block-title" className="sx-lists-dialog-title">
              {t('sellerBlockSeller')}
            </h2>
            <p className="sx-lists-dialog-text">{t('sellerBlockConfirmBody')}</p>
            <div className="sx-lists-dialog-actions">
              <button
                type="button"
                className="sx-lists-btn"
                data-kind="text"
                onClick={() => setConfirmBlock(false)}
              >
                {t('sellerCancel')}
              </button>
              <button
                type="button"
                className="sx-lists-btn"
                disabled={blockBusy}
                onClick={() => void onBlock().finally(() => setConfirmBlock(false))}
              >
                {t('sellerConfirm')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="sx-lists-snack" role="status">
          <span>{notice}</span>
        </div>
      ) : null}
    </div>
  );
}
