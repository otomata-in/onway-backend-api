'use client';

import type {
  DealReviewDto,
  ListingCardDto,
  PublicUserListingsStatus,
  PublicUserProfileDto,
  UserReviewsListResponse,
} from '@sellox/contracts';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useT } from '../../../components/LocaleProvider';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  blockUser,
  readCompareIds,
  readWebSession,
  submitUserReport,
  subscribeCompareIds,
  subscribeWebSession,
  toggleCompareId,
  type ReportReason,
  type SubmitUserReportResponse,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import { FALLBACK_PUBLIC_LISTINGS } from '../../../lib/webApiClient';
import { SellerMobileView } from './SellerMobileView';

const SELLER_REPORT_REASON_KEYS: readonly {
  readonly value: ReportReason;
  readonly labelKey: string;
}[] = [
  { value: 'SCAM', labelKey: 'listingReasonScam' },
  { value: 'MISLEADING', labelKey: 'listingReasonMisleading' },
  { value: 'OFFENSIVE', labelKey: 'listingReasonOffensive' },
  { value: 'PROHIBITED_ITEM', labelKey: 'listingReasonProhibitedItem' },
  { value: 'OTHER', labelKey: 'listingReasonOther' },
];

type TranslateFn = ReturnType<typeof useT>;

function formatSellerVerification(ver: string, t: TranslateFn): string {
  switch (ver.toUpperCase()) {
    case 'PHONE':
      return t('sellerPhoneVerified');
    case 'EMAIL':
      return t('sellerEmailVerified');
    case 'GOVT_ID':
      return t('sellerIdVerified');
    case 'DEALER_GST':
      return t('sellerDealerGstVerified');
    case 'RERA':
      return `RERA ${t('badgeVerified')}`;
    default:
      return `${ver.replace(/_/g, ' ')} ${t('badgeVerified')}`;
  }
}

function formatReviewTagLabel(tag: string, t: TranslateFn): string {
  switch (tag.toUpperCase()) {
    case 'PUNCTUAL':
      return t('sellerReviewTagPunctual');
    case 'FAIR_PRICE':
      return t('sellerReviewTagFairPrice');
    case 'ITEM_AS_DESCRIBED':
      return t('sellerReviewTagItemAsDescribed');
    case 'RESPONSIVE':
      return t('sellerReviewTagResponsive');
    case 'POLITE':
      return t('sellerReviewTagPolite');
    default:
      return tag.replace(/_/g, ' ');
  }
}

function formatCardVerdictLabel(
  verdict: ListingCardDto['fairPriceVerdict'],
  status: ListingCardDto['status'],
  t: TranslateFn,
): string {
  switch (verdict) {
    case 'GOOD':
      return t('verdictGreatDeal');
    case 'FAIR':
      return t('verdictFairPrice');
    case 'HIGH':
      return t('verdictAboveMarket');
    default:
      return status;
  }
}

function SellerCardThumbnail({ item }: { readonly item: ListingCardDto }) {
  const t = useT();
  const [failed, setFailed] = useState<boolean>(false);
  const src =
    item.thumbnail?.variants?.card720 ??
    item.thumbnail?.variants?.thumb320 ??
    null;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 10',
        borderRadius: '10px',
        overflow: 'hidden',
        backgroundColor: 'var(--sx-surface-elevated)',
        border: '1px solid var(--sx-border-subtle)',
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={item.title}
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--sx-ink-muted)',
            fontSize: '28px',
          }}
        >
          📷
        </div>
      )}

      {item.mediaCount > 0 ? (
        <span
          data-testid="seller-card-media-count"
          style={{
            position: 'absolute',
            right: '8px',
            bottom: '8px',
            padding: '3px 8px',
            borderRadius: '999px',
            backgroundColor: 'rgba(15, 23, 42, 0.76)',
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: 800,
          }}
        >
          📷 {item.mediaCount}
        </span>
      ) : null}

      {item.status === 'SOLD' ? (
        <span
          style={{
            position: 'absolute',
            left: '8px',
            top: '8px',
            padding: '3px 9px',
            borderRadius: '999px',
            backgroundColor: 'rgba(180, 83, 9, 0.92)',
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: 800,
          }}
        >
          {t('savedStatusSold')}
        </span>
      ) : null}
    </div>
  );
}

export function buildFallbackSellerBundle(sellerId: string): {
  readonly profile: PublicUserProfileDto;
  readonly listings: readonly ListingCardDto[];
  readonly reviews: UserReviewsListResponse;
} | null {
  const sellerListings = FALLBACK_PUBLIC_LISTINGS.filter(
    (item) => item.seller.id.toLowerCase() === sellerId.trim().toLowerCase(),
  );
  const first = sellerListings[0];
  if (!first) {
    return null;
  }

  const profile: PublicUserProfileDto = {
    id: first.seller.id,
    displayName: first.seller.displayName,
    bio: `Verified Sell-Ox community member in ${first.localityName}, ${first.district}.`,
    avatarUrl: first.seller.avatarUrl,
    localityName: first.localityName,
    district: first.district,
    verifications: first.seller.verifications,
    ratingAvg: first.seller.ratingAvg,
    ratingCount: first.seller.ratingCount,
    soldCount: Math.max(1, Math.floor(first.seller.ratingCount * 0.7)),
    activeListingCount: sellerListings.length,
    responseTimeMinutes: 14,
    responseRatePct: 96,
    memberSince: first.seller.memberSince,
    lastActiveAt: first.publishedAt,
    isProSeller: first.seller.isProSeller,
    isDealer: first.seller.verifications.includes('DEALER_GST'),
  };

  const cards: ListingCardDto[] = sellerListings.map((item) => ({
    id: item.id,
    publicCode: item.publicCode,
    modeKey: item.modeKey,
    categoryKey: item.categoryKey,
    listingType: item.listingType,
    status: item.status,
    title: item.title,
    price: item.price,
    fairPriceVerdict: item.fairPriceVerdict,
    condition: item.condition,
    openToExchange: item.openToExchange,
    thumbnail: item.thumbnail,
    mediaCount: item.mediaCount,
    cardSpecs: item.cardSpecs,
    localityName: item.localityName,
    district: item.district,
    publicPoint: item.publicPoint,
    locationPrecision: item.locationPrecision,
    hasBoundary: item.hasBoundary,
    isPromoted: false,
    seller: {
      id: item.seller.id,
      displayName: item.seller.displayName,
      avatarUrl: item.seller.avatarUrl,
      verifications: item.seller.verifications,
      ratingAvg: item.seller.ratingAvg,
    },
    publishedAt: item.publishedAt,
    expiresAt: item.expiresAt,
  }));

  const reviews: UserReviewsListResponse = {
    items: [],
    ratingAvg: first.seller.ratingAvg,
    ratingCount: first.seller.ratingCount,
    pagination: {
      cursor: null,
      nextCursor: null,
      hasMore: false,
      limit: 20,
    },
  };

  return { profile, listings: cards, reviews };
}

export interface SellerProfileViewProps {
  readonly profile: PublicUserProfileDto;
  readonly listings: readonly ListingCardDto[];
  readonly reviews: readonly DealReviewDto[];
  readonly listingsLoading?: boolean;
  readonly listingStatusTab?: PublicUserListingsStatus;
  readonly onChangeStatusTab?: (status: PublicUserListingsStatus) => void;
  readonly compareIds?: readonly string[];
  readonly onToggleCompare?: (listingId: string) => void;
}

export function SellerProfileView({
  profile,
  listings,
  reviews,
  listingsLoading = false,
  listingStatusTab = 'ACTIVE',
  onChangeStatusTab,
  compareIds = [],
  onToggleCompare,
}: SellerProfileViewProps) {
  const t = useT();
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<ReportReason>('SCAM');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportBusy, setReportBusy] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResult, setReportResult] =
    useState<SubmitUserReportResponse | null>(null);
  const [blockBusy, setBlockBusy] = useState<boolean>(false);
  const [sellerBlocked, setSellerBlocked] = useState<boolean>(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    return subscribeWebSession(() => setSession(readWebSession()));
  }, []);

  const isOwnProfile = Boolean(session?.user.id && session.user.id === profile.id);

  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleShareProfile = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : `https://onwaymarket.in/seller/${encodeURIComponent(profile.id)}`;

    const showToast = (msg: string) => {
      setShareToast(msg);
      window.setTimeout(() => setShareToast(null), 3000);
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${profile.displayName} on Sell-Ox`,
          text: `Check out ${profile.displayName}'s verified listings on Sell-Ox`,
          url: shareUrl,
        });
        showToast('Shared seller profile!');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Profile link copied to clipboard!');
      } else {
        showToast(`Link: ${shareUrl}`);
      }
    } catch {
      showToast('Could not copy link automatically.');
    }
  };

  const handleSubmitSellerReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      if (typeof window !== 'undefined') {
        window.location.assign(
          `/login?from=${encodeURIComponent(`/seller/${profile.id}`)}`,
        );
      }
      return;
    }

    setReportBusy(true);
    try {
      const trimmed = reportDetails.trim();
      const res = await submitUserReport({
        targetType: 'USER',
        targetId: profile.id,
        reason: reportReason,
        ...(trimmed.length > 0 ? { details: trimmed } : {}),
      });
      setReportResult(res);
    } catch (err) {
      setReportError(
        err instanceof ConsumerApiError
          ? err.message
          : t('listingReportSubmitError'),
      );
    } finally {
      setReportBusy(false);
    }
  };

  const handleBlockSeller = async () => {
    setBlockError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      if (typeof window !== 'undefined') {
        window.location.assign(
          `/login?from=${encodeURIComponent(`/seller/${profile.id}`)}`,
        );
      }
      return;
    }
    setBlockBusy(true);
    try {
      await blockUser(profile.id, 'Blocked from seller profile');
      setSellerBlocked(true);
    } catch (err) {
      setBlockError(
        err instanceof ConsumerApiError
          ? err.message
          : t('listingBlockSellerError'),
      );
    } finally {
      setBlockBusy(false);
    }
  };

  const openReportFromMenu = () => {
    if (!readWebSession()) {
      window.location.assign(`/login?from=${encodeURIComponent(`/seller/${profile.id}`)}`);
      return;
    }
    setReportError(null);
    setReportModalOpen(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <SellerMobileView
        profile={profile}
        listings={listings}
        listingsLoading={listingsLoading}
        reviews={reviews}
        statusTab={listingStatusTab}
        onChangeStatusTab={onChangeStatusTab}
        isOwnProfile={isOwnProfile}
        isSignedIn={session !== null}
        isBlocked={sellerBlocked}
        blockBusy={blockBusy}
        notice={blockError ?? shareToast}
        onShare={() => void handleShareProfile()}
        onReport={openReportFromMenu}
        onBlock={handleBlockSeller}
        formatVerification={(code) => formatSellerVerification(code, t)}
        formatReviewTag={(tag) => formatReviewTagLabel(tag, t)}
      />

      {/* Seller Trust & Rating Header (Zero PII) */}
      <section
        className="sx-desktop-only"
        aria-labelledby="public-seller-name"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: '16px',
              alignItems: 'flex-start',
              flex: '1 1 320px',
            }}
          >
            {profile.avatarUrl && !avatarFailed ? (
              <img
                src={profile.avatarUrl}
                alt={`${profile.displayName} avatar`}
                onError={() => setAvatarFailed(true)}
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  objectFit: 'cover',
                  flexShrink: 0,
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-elevated)',
                }}
              />
            ) : (
              <div
                aria-hidden="true"
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--sx-brand)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {initials || 'SX'}
              </div>
            )}

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <h1
                  id="public-seller-name"
                  style={{
                    margin: 0,
                    fontSize: '24px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                  }}
                >
                  {profile.displayName}
                </h1>

                {profile.isProSeller ? (
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--sx-brand-soft)',
                      color: 'var(--sx-brand)',
                      border: '1px solid var(--sx-brand-border)',
                    }}
                  >
                    PRO Seller
                  </span>
                ) : null}

                {profile.isDealer ? (
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(5, 150, 105, 0.14)',
                      color: 'var(--sx-success)',
                      border: '1px solid rgba(5, 150, 105, 0.4)',
                    }}
                  >
                    {t('listingVerifiedDealer')}
                  </span>
                ) : null}
              </div>

              {profile.bio ? (
                <p
                  style={{
                    margin: '6px 0 0',
                    fontSize: '14px',
                    color: 'var(--sx-ink-secondary)',
                    maxWidth: '620px',
                  }}
                >
                  {profile.bio}
                </p>
              ) : null}

              {/* Human-Readable Verification Badges */}
              <div
                aria-label="Seller Trust Verifications"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                  marginTop: '10px',
                }}
              >
                {profile.verifications.length > 0 ? (
                  profile.verifications.map((ver) => (
                    <span
                      key={ver}
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(5, 150, 105, 0.12)',
                        color: 'var(--sx-success)',
                        border: '1px solid rgba(5, 150, 105, 0.4)',
                      }}
                    >
                      ✓ {formatSellerVerification(ver, t)}
                    </span>
                  ))
                ) : (
                  <span
                    style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                  >
                    Community Member
                  </span>
                )}
              </div>

              <div
                style={{
                  marginTop: '10px',
                  fontSize: '12.5px',
                  color: 'var(--sx-ink-muted)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                {profile.localityName || profile.district ? (
                  <span>
                    📍{' '}
                    {[profile.localityName, profile.district]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                ) : null}
                <span>
                  {t('sellerMemberSince', {
                    dateLabel: new Date(profile.memberSince).toLocaleDateString(
                      'en-IN',
                      {
                        month: 'short',
                        year: 'numeric',
                      },
                    ),
                  })}
                </span>
                {profile.responseTimeMinutes !== null ? (
                  <span>⚡ Replies in ~{profile.responseTimeMinutes}m</span>
                ) : null}
                {profile.responseRatePct != null ? (
                  <span>{profile.responseRatePct}% response rate</span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Rating & Deal Stats Summary Box */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(88px, 1fr))',
              gap: '10px',
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border-subtle)',
              borderRadius: '14px',
              padding: '14px',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                {profile.ratingAvg !== null
                  ? `★ ${profile.ratingAvg.toFixed(1)}`
                  : 'New'}
              </div>
              <div
                style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}
              >
                {profile.ratingCount} {t('sellerReviewsTab')}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: 'var(--sx-success)',
                }}
              >
                {profile.activeListingCount}
              </div>
              <div
                style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}
              >
                {t('meStatActive')}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: 'var(--sx-brand)',
                }}
              >
                {profile.soldCount}
              </div>
              <div
                style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}
              >
                {t('sellerSoldCountLabel')}
              </div>
            </div>
          </div>
        </div>

        {/* Share / Report Seller / Block Seller Action Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid var(--sx-border-subtle)',
          }}
        >
          <button
            type="button"
            data-testid="share-seller-button"
            onClick={() => void handleShareProfile()}
            style={{
              padding: '7px 13px',
              borderRadius: '9px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ↗ {t('actionShare')}
          </button>

          {!isOwnProfile ? (
            <>
              <button
                type="button"
                data-testid="report-seller-button"
                onClick={() => {
                  setReportError(null);
                  setReportModalOpen(true);
                }}
                style={{
                  padding: '7px 13px',
                  borderRadius: '9px',
                  border: reportResult
                    ? '1px solid var(--sx-danger)'
                    : '1px solid var(--sx-border)',
                  backgroundColor: reportResult
                    ? 'var(--sx-danger-soft)'
                    : 'var(--sx-surface-subtle)',
                  color: reportResult
                    ? 'var(--sx-danger)'
                    : 'var(--sx-ink-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {reportResult
                  ? `✓ ${t('sellerReportSubmitted')}`
                  : `🚩 ${t('sellerReportSeller')}`}
              </button>

              {sellerBlocked ? (
                <span
                  role="status"
                  style={{
                    padding: '7px 13px',
                    borderRadius: '9px',
                    backgroundColor: 'var(--sx-danger-soft)',
                    border: '1px solid var(--sx-danger)',
                    color: 'var(--sx-danger)',
                    fontSize: '12.5px',
                    fontWeight: 800,
                  }}
                >
                  ✓ {t('sellerBlockedBanner')}
                </span>
              ) : (
                <button
                  type="button"
                  data-testid="block-seller-profile-button"
                  disabled={blockBusy}
                  onClick={() => void handleBlockSeller()}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '9px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-danger)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: blockBusy ? 'wait' : 'pointer',
                  }}
                >
                  {blockBusy ? t('statusLoading') : `🚫 ${t('sellerBlockSeller')}`}
                </button>
              )}
            </>
          ) : null}

          {shareToast ? (
            <span
              role="status"
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--sx-success)',
              }}
            >
              ✓ {shareToast}
            </span>
          ) : null}
          {blockError ? (
            <span
              role="alert"
              style={{
                fontSize: '12.5px',
                fontWeight: 600,
                color: 'var(--sx-danger)',
              }}
            >
              {blockError}
            </span>
          ) : null}
        </div>
      </section>

      {/* Report Seller Modal */}
      {reportModalOpen && !isOwnProfile ? (
        <div
          className="sx-lists-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-seller-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
              backgroundColor: 'var(--sx-surface)',
              borderRadius: '16px',
              border: '1px solid var(--sx-border)',
              padding: '20px 22px',
              boxShadow: 'var(--sx-shadow-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3
                id="report-seller-modal-title"
                style={{
                  margin: 0,
                  fontSize: '17px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                🚩 {t('actionReport')} {profile.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  color: 'var(--sx-ink-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t('actionClose')}
              </button>
            </div>

            {reportResult ? (
              <div
                role="status"
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-success)',
                  color: 'var(--sx-ink)',
                  fontSize: '13.5px',
                }}
              >
                <strong>{t('sellerReportSubmitted')}</strong>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmitSellerReport(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                {SELLER_REPORT_REASON_KEYS.map((opt) => (
                  <label
                    key={opt.value}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      borderRadius: '9px',
                      border:
                        reportReason === opt.value
                          ? '1.5px solid var(--sx-danger)'
                          : '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="sellerReportReason"
                      value={opt.value}
                      checked={reportReason === opt.value}
                      onChange={() => setReportReason(opt.value)}
                    />
                    <span>{t(opt.labelKey)}</span>
                  </label>
                ))}
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={t('listingDetailsOptional')}
                  style={{
                    padding: '9px 11px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '13px',
                  }}
                />
                {reportError ? (
                  <div
                    role="alert"
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--sx-danger)',
                      fontWeight: 600,
                    }}
                  >
                    {reportError}
                  </div>
                ) : null}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      color: 'var(--sx-ink-secondary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t('sellerCancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={reportBusy}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: reportBusy ? 'wait' : 'pointer',
                    }}
                  >
                    {reportBusy ? t('statusLoading') : t('listingSubmit')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      {/* Zero-PII Privacy Banner */}
      <aside
        className="sx-desktop-only"
        aria-label="Zero PII Seller Privacy Guarantee"
        style={{
          padding: '12px 16px',
          borderRadius: '12px',
          backgroundColor: 'var(--sx-brand-soft)',
          border: '1px solid var(--sx-brand-border)',
          color: 'var(--sx-ink)',
          fontSize: '13px',
        }}
      >
        <strong>Privacy Protected:</strong> Seller phone numbers, emails, and
        private street addresses are never exposed publicly. Open any active
        listing below to chat or make a structured offer inside Sell-Ox.
      </aside>

      {/* Active / Sold Listings Grid */}
      <section className="sx-desktop-only" aria-labelledby="seller-listings-heading">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <h2
            id="seller-listings-heading"
            style={{
              margin: 0,
              fontSize: '19px',
              fontWeight: 800,
              color: 'var(--sx-ink)',
            }}
          >
            {listingStatusTab === 'ACTIVE'
              ? `${t('sellerActiveTab')} (${listings.length})`
              : `${t('sellerSoldTab')} (${listings.length})`}
          </h2>

          {onChangeStatusTab ? (
            <div
              role="tablist"
              aria-label="Seller Listings Status Filter"
              style={{ display: 'flex', gap: '6px' }}
            >
              {(['ACTIVE', 'SOLD'] as const).map((st) => {
                const active = listingStatusTab === st;
                return (
                  <button
                    key={st}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeStatusTab(st)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      border: `1px solid ${active ? 'var(--sx-brand)' : 'var(--sx-border)'}`,
                      backgroundColor: active
                        ? 'var(--sx-brand)'
                        : 'var(--sx-surface)',
                      color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {st === 'ACTIVE' ? t('meStatActive') : t('sellerSoldTab')}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {listings.length === 0 ? (
          <div
            style={{
              padding: '26px',
              borderRadius: '14px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              color: 'var(--sx-ink-muted)',
              fontSize: '14px',
              textAlign: 'center',
            }}
          >
            {listingStatusTab === 'ACTIVE'
              ? t('sellerNoActiveListings')
              : t('sellerNoSoldListings')}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '16px',
            }}
          >
            {listings.map((item) => {
              const mTheme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const inCmp = compareIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  style={{
                    backgroundColor: 'var(--sx-surface)',
                    border: '1px solid var(--sx-border)',
                    borderRadius: '14px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <Link
                      href={`/listing/${encodeURIComponent(item.id)}`}
                      style={{ textDecoration: 'none' }}
                    >
                      <SellerCardThumbnail item={item} />
                    </Link>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--sx-brand-soft)',
                          color: mTheme.accent,
                          border: `1px solid ${mTheme.border}`,
                        }}
                      >
                        {mTheme.label} · {item.publicCode}
                      </span>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color:
                            item.fairPriceVerdict === 'GOOD'
                              ? 'var(--sx-success)'
                              : 'var(--sx-ink-muted)',
                        }}
                      >
                        {formatCardVerdictLabel(
                          item.fairPriceVerdict,
                          item.status,
                          t,
                        )}
                      </span>
                    </div>

                    <div>
                      {item.categoryKey === 'real_estate.land' &&
                      item.price.pricePerUnit ? (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'baseline',
                            gap: '8px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '20px',
                              fontWeight: 800,
                              color: 'var(--sx-success)',
                            }}
                          >
                            {item.price.pricePerUnit.formatted}
                          </span>
                          <span
                            style={{
                              fontSize: '12.5px',
                              fontWeight: 700,
                              color: 'var(--sx-ink)',
                            }}
                          >
                            Total: {item.price.formatted}
                          </span>
                        </div>
                      ) : (
                        <div
                          style={{
                            fontSize: '20px',
                            fontWeight: 800,
                            color: 'var(--sx-ink)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'baseline',
                            gap: '6px',
                          }}
                        >
                          <span>{item.price.formatted}</span>
                          {item.price.pricePerUnit ? (
                            <span
                              style={{
                                fontSize: '12.5px',
                                fontWeight: 700,
                                color: 'var(--sx-ink-muted)',
                              }}
                            >
                              ({item.price.pricePerUnit.formatted})
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <h3
                      style={{
                        margin: 0,
                        fontSize: '15px',
                        fontWeight: 700,
                      }}
                    >
                      <Link
                        href={`/listing/${encodeURIComponent(item.id)}`}
                        style={{
                          color: 'var(--sx-ink)',
                          textDecoration: 'none',
                        }}
                      >
                        {item.title}
                      </Link>
                    </h3>

                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--sx-ink-muted)',
                      }}
                    >
                      📍 {item.localityName}, {item.district}
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: '10px',
                      borderTop: '1px solid var(--sx-border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Link
                      href={`/listing/${encodeURIComponent(item.id)}`}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        backgroundColor: mTheme.accent,
                        color: '#FFFFFF',
                        textDecoration: 'none',
                        fontSize: '12.5px',
                        fontWeight: 700,
                      }}
                    >
                      {t('notifActionViewListing')}
                    </Link>

                    {onToggleCompare ? (
                      <button
                        type="button"
                        onClick={() => onToggleCompare(item.id)}
                        style={{
                          padding: '7px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-brand-border)',
                          backgroundColor: inCmp
                            ? 'var(--sx-brand-soft)'
                            : 'var(--sx-surface-subtle)',
                          color: 'var(--sx-brand)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {inCmp
                          ? `✓ ${t('savedCompareToggle')}`
                          : `+ ${t('savedCompareToggle')}`}
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Verified Post-Deal Buyer/Seller Reviews */}
      <section
        className="sx-desktop-only"
        aria-labelledby="seller-verified-reviews-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px',
        }}
      >
        <h2
          id="seller-verified-reviews-heading"
          style={{
            margin: '0 0 12px',
            fontSize: '18px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
          }}
        >
          {t('sellerReviewsTab')} ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p
            style={{
              margin: 0,
              fontSize: '13.5px',
              color: 'var(--sx-ink-muted)',
            }}
          >
            {profile.ratingCount > 0 && profile.ratingAvg !== null
              ? `Rated ★ ${profile.ratingAvg.toFixed(1)} across ${profile.ratingCount} completed community handovers.`
              : t('sellerNoVerifiedDealReviews')}
          </p>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {reviews.map((rev) => (
              <li
                key={rev.id}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--sx-ink)' }}>
                      {rev.reviewer?.displayName ?? 'Verified Deal Counterpart'}
                    </strong>
                    <span
                      style={{
                        marginLeft: '10px',
                        color: 'var(--sx-warning)',
                        fontWeight: 800,
                        fontSize: '13.5px',
                      }}
                    >
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(Math.max(0, 5 - rev.rating))} ({rev.rating}/5)
                    </span>
                  </div>
                  <span
                    style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                  >
                    {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    {rev.editCount > 0 ? ' · Edited' : ''}
                  </span>
                </div>

                {rev.tags.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      marginTop: '8px',
                    }}
                  >
                    {rev.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: 'rgba(5, 150, 105, 0.12)',
                          color: 'var(--sx-success)',
                          border: '1px solid rgba(5, 150, 105, 0.4)',
                        }}
                      >
                        {formatReviewTagLabel(tag, t)}
                      </span>
                    ))}
                  </div>
                ) : null}

                {rev.comment ? (
                  <p
                    style={{
                      margin: '8px 0 0',
                      fontSize: '13.5px',
                      color: 'var(--sx-ink-secondary)',
                    }}
                  >
                    {rev.comment}
                  </p>
                ) : null}

                {rev.listingTitle ? (
                  <div
                    style={{
                      marginTop: '6px',
                      fontSize: '12px',
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    Deal item:{' '}
                    {rev.listingId ? (
                      <Link
                        href={`/listing/${encodeURIComponent(rev.listingId)}`}
                        style={{ color: 'var(--sx-brand)', fontWeight: 600 }}
                      >
                        {rev.listingTitle}
                      </Link>
                    ) : (
                      rev.listingTitle
                    )}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function PublicSellerProfilePage({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useT();
  const [profile, setProfile] = useState<PublicUserProfileDto | null>(null);
  const [listings, setListings] = useState<readonly ListingCardDto[]>([]);
  const [reviews, setReviews] = useState<readonly DealReviewDto[]>([]);
  const [statusTab, setStatusTab] =
    useState<PublicUserListingsStatus>('ACTIVE');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [reloadCount, setReloadCount] = useState<number>(0);

  useEffect(() => {
    setCompareIds(readCompareIds());
    const unsub = subscribeCompareIds(() => setCompareIds(readCompareIds()));
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadProfileAndReviews = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [prof, listRes, revRes] = await Promise.all([
          apiFetch<PublicUserProfileDto>(
            `/v1/users/${encodeURIComponent(id)}`,
            { auth: false },
          ),
          apiFetch<ListingCardDto[]>(
            `/v1/users/${encodeURIComponent(id)}/listings`,
            { auth: false, query: { status: statusTab, limit: 20 } },
          ),
          apiFetch<UserReviewsListResponse>(
            `/v1/users/${encodeURIComponent(id)}/reviews`,
            { auth: false, query: { limit: 20 } },
          ),
        ]);
        if (!cancelled) {
          setProfile(prof);
          setListings(Array.isArray(listRes) ? listRes : []);
          setReviews(revRes.items);
        }
      } catch (err) {
        if (!cancelled) {
          setProfile(null);
          setErrorMsg(
            err instanceof ConsumerApiError && err.status === 404
              ? t('sellerUnavailableTitle')
              : t('errorGeneric'),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadProfileAndReviews();
    return () => {
      cancelled = true;
    };
  }, [id, statusTab, reloadCount]);

  if (loading && !profile) {
    return (
      <>
        <div className="sx-lists-m">
          <div className="sx-lists-state">
            <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
          </div>
        </div>
        <div
          className="sx-desktop-only"
          style={{
            padding: '32px',
            borderRadius: '16px',
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            textAlign: 'center',
            fontSize: '14px',
            color: 'var(--sx-ink-muted)',
          }}
        >
          {t('statusLoading')}
        </div>
      </>
    );
  }

  if (errorMsg || !profile) {
    return (
      <>
      <div className="sx-lists-m">
        <div className="sx-lists-state" role="alert">
          <h1 className="sx-lists-state-title">{errorMsg ?? t('sellerUnavailableTitle')}</h1>
          <button
            type="button"
            className="sx-lists-btn"
            data-kind="outline"
            onClick={() => setReloadCount((count) => count + 1)}
          >
            {t('sellerRetry')}
          </button>
        </div>
      </div>
      <div
        className="sx-desktop-only"
        role="alert"
        style={{
          padding: '28px',
          borderRadius: '16px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            margin: '0 0 8px',
            fontSize: '20px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
          }}
        >
          {errorMsg ?? t('sellerUnavailableTitle')}
        </h1>
        <Link
          href="/"
          style={{ color: 'var(--sx-brand)', fontWeight: 700, fontSize: '14px' }}
        >
          ← {t('actionBack')} · {t('appTitle')}
        </Link>
      </div>
      </>
    );
  }

  return (
    <SellerProfileView
      profile={profile}
      listings={listings}
      reviews={reviews}
      listingsLoading={loading}
      listingStatusTab={statusTab}
      onChangeStatusTab={setStatusTab}
      compareIds={compareIds}
      onToggleCompare={(listingId) => setCompareIds(toggleCompareId(listingId))}
    />
  );
}
