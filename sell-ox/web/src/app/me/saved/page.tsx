'use client';

import type { WatchlistItemDto } from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';

export default function WatchlistPage() {
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<WatchlistItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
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
          : 'Failed to load your watchlist. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadWatchlist();
    }
  }, [session, loadWatchlist]);

  const handleRemove = async (listingId: string) => {
    setRemovingId(listingId);
    setErrorMsg(null);
    try {
      await apiFetch(`/v1/watchlist/${listingId}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.listingId !== listingId));
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not remove listing from watchlist.',
      );
    } finally {
      setRemovingId(null);
    }
  };

  if (!hydrated) {
    return (
      <div style={{ padding: '32px', color: '#475569', fontSize: '15px' }}>
        Loading watchlist…
      </div>
    );
  }

  if (!session) {
    return (
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800 }}>
          Sign in to view your Watchlist
        </h1>
        <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '14.5px' }}>
          Track price drops on saved cars, properties, mobiles, and local deals across Kerala &amp; South India.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: '#7459D9',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Sign In
        </Link>
      </section>
    );
  }

  const priceDropsCount = items.filter((i) => i.priceDropInr > 0).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
            <Link href="/me" style={{ color: '#5B3FC0', textDecoration: 'none', fontWeight: 600 }}>
              ← Account &amp; Seller Dashboard
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
            Saved Watchlist ({items.length})
          </h1>
          <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '14px' }}>
            Automatic price-at-watch tracking.{' '}
            {priceDropsCount > 0 ? (
              <strong style={{ color: '#047857' }}>
                {priceDropsCount} {priceDropsCount === 1 ? 'item has' : 'items have'} dropped in price!
              </strong>
            ) : (
              'We highlight instant discounts whenever a seller lowers their asking price.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => void loadWatchlist()}
            disabled={loading}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#0F172A',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <Link
            href="/me/alerts"
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Manage Search Alerts
          </Link>
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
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
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
            color: '#475569',
          }}
        >
          Fetching watched listings…
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700 }}>
            Your Watchlist is empty
          </h2>
          <p style={{ margin: '0 0 18px', color: '#475569', fontSize: '14px' }}>
            Save listings while browsing to monitor price drops in real time.
          </p>
          <Link
            href="/explore"
            style={{
              display: 'inline-flex',
              padding: '10px 18px',
              borderRadius: '9px',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '14px',
              textDecoration: 'none',
            }}
          >
            Explore Listings
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '16px',
          }}
        >
          {items.map((item) => {
            const theme = MODE_THEMES[item.listing.modeKey] ?? MODE_THEMES.all;
            const hasDrop = item.priceDropInr > 0;
            const priceIncreased = item.currentPriceInr > item.priceAtWatchInr;

            return (
              <article
                key={item.listingId}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: hasDrop ? '2px solid #10B981' : '1px solid #CBD5E1',
                  borderRadius: '14px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
                          item.listing.status === 'ACTIVE' ? '#ECFDF5' : '#F1F5F9',
                        color: item.listing.status === 'ACTIVE' ? '#047857' : '#475569',
                      }}
                    >
                      {item.listing.status}
                    </span>
                  </div>

                  <Link
                    href={`/listing/${item.listingId}`}
                    style={{
                      fontSize: '16.5px',
                      fontWeight: 800,
                      color: '#0F172A',
                      textDecoration: 'none',
                      lineHeight: 1.35,
                    }}
                  >
                    {item.listing.title}
                  </Link>

                  <div style={{ fontSize: '13px', color: '#475569' }}>
                    {item.listing.localityName}, {item.listing.district} · Code{' '}
                    <code style={{ fontSize: '12px', color: '#1E293B' }}>
                      {item.listing.publicCode}
                    </code>
                  </div>

                  {/* Price Comparison Box */}
                  <div
                    style={{
                      backgroundColor: hasDrop ? '#ECFDF5' : '#F8FAFC',
                      border: `1px solid ${hasDrop ? '#6EE7B7' : '#E2E8F0'}`,
                      borderRadius: '10px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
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
                        <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>
                          Current Price
                        </span>
                        <strong style={{ fontSize: '20px', color: '#0F172A', fontWeight: 800 }}>
                          {formatInr(item.currentPriceInr)}
                        </strong>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>
                          Price at Watch
                        </span>
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: 600,
                            color: '#475569',
                            textDecoration: hasDrop ? 'line-through' : 'none',
                          }}
                        >
                          {formatInr(item.priceAtWatchInr)}
                        </span>
                      </div>
                    </div>

                    {hasDrop ? (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          alignSelf: 'flex-start',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          backgroundColor: '#047857',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 800,
                        }}
                      >
                        ▼ Price Drop: Save {formatInr(item.priceDropInr)} ({item.priceDropPct}%)
                      </div>
                    ) : priceIncreased ? (
                      <div style={{ fontSize: '12px', color: '#B45309', fontWeight: 600 }}>
                        ▲ Increased by {formatInr(item.currentPriceInr - item.priceAtWatchInr)} since watched
                      </div>
                    ) : (
                      <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 500 }}>
                        No price change since {new Date(item.watchedAt).toLocaleDateString('en-IN')}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    paddingTop: '8px',
                    borderTop: '1px solid #E2E8F0',
                  }}
                >
                  <Link
                    href={`/listing/${item.listingId}`}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      backgroundColor: '#7459D9',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    View Listing
                  </Link>

                  <button
                    type="button"
                    disabled={removingId === item.listingId}
                    onClick={() => void handleRemove(item.listingId)}
                    style={{
                      padding: '8px 13px',
                      borderRadius: '8px',
                      border: '1px solid #FCA5A5',
                      backgroundColor: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: removingId === item.listingId ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {removingId === item.listingId ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
