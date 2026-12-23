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
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  readCompareIds,
  subscribeCompareIds,
  toggleCompareId,
} from '../../../lib/consumerApi';
import { FALLBACK_PUBLIC_LISTINGS } from '../../../lib/webApiClient';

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
  readonly listingStatusTab?: PublicUserListingsStatus;
  readonly onChangeStatusTab?: (status: PublicUserListingsStatus) => void;
  readonly compareIds?: readonly string[];
  readonly onToggleCompare?: (listingId: string) => void;
}

export function SellerProfileView({
  profile,
  listings,
  reviews,
  listingStatusTab = 'ACTIVE',
  onChangeStatusTab,
  compareIds = [],
  onToggleCompare,
}: SellerProfileViewProps) {
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Seller Trust & Rating Header (Zero PII) */}
      <section
        aria-labelledby="public-seller-name"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flex: '1 1 320px' }}>
          <div
            aria-hidden="true"
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              backgroundColor: '#1E3A8A',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '21px',
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {initials || 'SX'}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h1
                id="public-seller-name"
                style={{
                  margin: 0,
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#0F172A',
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
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                    border: '1px solid #A5B4FC',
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
                    backgroundColor: '#F0FDF4',
                    color: '#15803D',
                    border: '1px solid #86EFAC',
                  }}
                >
                  Verified Dealer
                </span>
              ) : null}
            </div>

            {profile.bio ? (
              <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#334155', maxWidth: '620px' }}>
                {profile.bio}
              </p>
            ) : null}

            {/* Verification Badges */}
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
                      backgroundColor: '#ECFDF5',
                      color: '#065F46',
                      border: '1px solid #6EE7B7',
                    }}
                  >
                    ✓ {ver.replace(/_/g, ' ')} Verified
                  </span>
                ))
              ) : (
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Community Member
                </span>
              )}
            </div>

            <div
              style={{
                marginTop: '10px',
                fontSize: '12.5px',
                color: '#475569',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              {profile.localityName || profile.district ? (
                <span>
                  📍 {[profile.localityName, profile.district].filter(Boolean).join(', ')}
                </span>
              ) : null}
              <span>
                Member since{' '}
                {new Date(profile.memberSince).toLocaleDateString('en-IN', {
                  month: 'short',
                  year: 'numeric',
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
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '14px',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A' }}>
              {profile.ratingAvg !== null
                ? `★ ${profile.ratingAvg.toFixed(1)}`
                : 'New'}
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748B' }}>
              {profile.ratingCount} Reviews
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#047857' }}>
              {profile.activeListingCount}
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748B' }}>Active</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#1E3A8A' }}>
              {profile.soldCount}
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748B' }}>Sold</div>
          </div>
        </div>
      </section>

      {/* Zero-PII Privacy Banner */}
      <aside
        aria-label="Zero PII Seller Privacy Guarantee"
        style={{
          padding: '12px 16px',
          borderRadius: '12px',
          backgroundColor: '#EFF6FF',
          border: '1px solid #BFDBFE',
          color: '#1E3A8A',
          fontSize: '13px',
        }}
      >
        <strong>Privacy Protected:</strong> Seller phone numbers, emails, and
        private street addresses are never exposed publicly. Open any active
        listing below to chat or make a structured offer inside Sell-Ox.
      </aside>

      {/* Active / Sold Listings Grid */}
      <section aria-labelledby="seller-listings-heading">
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
            style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}
          >
            {listingStatusTab === 'ACTIVE'
              ? `Active Listings (${listings.length})`
              : `Completed / Sold Listings (${listings.length})`}
          </h2>

          {onChangeStatusTab ? (
            <div role="tablist" aria-label="Seller Listings Status Filter" style={{ display: 'flex', gap: '6px' }}>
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
                      border: `1px solid ${active ? '#1E3A8A' : '#CBD5E1'}`,
                      backgroundColor: active ? '#1E3A8A' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    {st === 'ACTIVE' ? 'Active' : 'Sold History'}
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
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#64748B',
              fontSize: '14px',
              textAlign: 'center',
            }}
          >
            No {listingStatusTab.toLowerCase()} listings published right now.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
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
                    backgroundColor: '#FFFFFF',
                    border: `1px solid ${mTheme.border}`,
                    borderRadius: '14px',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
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
                          backgroundColor: mTheme.softBg,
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
                              ? '#065F46'
                              : '#475569',
                        }}
                      >
                        {item.fairPriceVerdict !== 'UNKNOWN'
                          ? `${item.fairPriceVerdict} PRICE`
                          : item.status}
                      </span>
                    </div>

                    <div style={{ marginTop: '10px' }}>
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
                              fontSize: '21px',
                              fontWeight: 800,
                              color: '#047857',
                            }}
                          >
                            {item.price.pricePerUnit.formatted}
                          </span>
                          <span
                            style={{
                              fontSize: '12.5px',
                              fontWeight: 700,
                              color: '#0F172A',
                            }}
                          >
                            Total: {item.price.formatted}
                          </span>
                        </div>
                      ) : (
                        <div
                          style={{
                            fontSize: '21px',
                            fontWeight: 800,
                            color: '#0F172A',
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
                                color: '#475569',
                              }}
                            >
                              ({item.price.pricePerUnit.formatted})
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <h3 style={{ margin: '4px 0 0', fontSize: '15px', fontWeight: 700 }}>
                      <Link
                        href={`/listing/${encodeURIComponent(item.id)}`}
                        style={{ color: '#0F172A', textDecoration: 'none' }}
                      >
                        {item.title}
                      </Link>
                    </h3>

                    <div style={{ marginTop: '6px', fontSize: '12.5px', color: '#64748B' }}>
                      {item.localityName}, {item.district}
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: '10px',
                      borderTop: '1px solid #E2E8F0',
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
                      View Listing
                    </Link>

                    {onToggleCompare ? (
                      <button
                        type="button"
                        onClick={() => onToggleCompare(item.id)}
                        style={{
                          padding: '7px 11px',
                          borderRadius: '8px',
                          border: '1px solid #A5B4FC',
                          backgroundColor: inCmp ? '#EEF2FF' : '#F8FAFC',
                          color: '#4338CA',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {inCmp ? '✓ In Compare' : '+ Compare'}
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
        aria-labelledby="seller-verified-reviews-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px',
        }}
      >
        <h2
          id="seller-verified-reviews-heading"
          style={{ margin: '0 0 12px', fontSize: '18px', fontWeight: 800 }}
        >
          Verified Post-Deal Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p style={{ margin: 0, fontSize: '13.5px', color: '#64748B' }}>
            {profile.ratingCount > 0 && profile.ratingAvg !== null
              ? `Rated ★ ${profile.ratingAvg.toFixed(1)} across ${profile.ratingCount} completed community handovers.`
              : 'No written post-deal reviews published yet. Only buyers and sellers from completed deals can post verified reviews.'}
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
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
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
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>
                      {rev.reviewer?.displayName ?? 'Verified Deal Counterpart'}
                    </strong>
                    <span
                      style={{
                        marginLeft: '10px',
                        color: '#B45309',
                        fontWeight: 800,
                        fontSize: '13.5px',
                      }}
                    >
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(Math.max(0, 5 - rev.rating))} ({rev.rating}/5)
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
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
                          backgroundColor: '#ECFDF5',
                          color: '#065F46',
                          border: '1px solid #A7F3D0',
                        }}
                      >
                        {tag.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                ) : null}

                {rev.comment ? (
                  <p style={{ margin: '8px 0 0', fontSize: '13.5px', color: '#1E293B' }}>
                    {rev.comment}
                  </p>
                ) : null}

                {rev.listingTitle ? (
                  <div style={{ marginTop: '6px', fontSize: '12px', color: '#64748B' }}>
                    Deal item:{' '}
                    {rev.listingId ? (
                      <Link
                        href={`/listing/${encodeURIComponent(rev.listingId)}`}
                        style={{ color: '#1E3A8A', fontWeight: 600 }}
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
  const [profile, setProfile] = useState<PublicUserProfileDto | null>(null);
  const [listings, setListings] = useState<readonly ListingCardDto[]>([]);
  const [reviews, setReviews] = useState<readonly DealReviewDto[]>([]);
  const [statusTab, setStatusTab] =
    useState<PublicUserListingsStatus>('ACTIVE');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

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
              ? 'Seller profile not found.'
              : 'Unable to load seller profile right now.',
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
  }, [id, statusTab]);

  if (loading && !profile) {
    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          textAlign: 'center',
          fontSize: '14px',
          color: '#475569',
        }}
      >
        Loading verified seller profile…
      </div>
    );
  }

  if (errorMsg || !profile) {
    return (
      <div
        role="alert"
        style={{
          padding: '28px',
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 800 }}>
          {errorMsg ?? 'Seller Not Found'}
        </h1>
        <Link
          href="/"
          style={{ color: '#1E3A8A', fontWeight: 700, fontSize: '14px' }}
        >
          ← Back to Sell-Ox Marketplace
        </Link>
      </div>
    );
  }

  return (
    <SellerProfileView
      profile={profile}
      listings={listings}
      reviews={reviews}
      listingStatusTab={statusTab}
      onChangeStatusTab={setStatusTab}
      compareIds={compareIds}
      onToggleCompare={(listingId) => setCompareIds(toggleCompareId(listingId))}
    />
  );
}
