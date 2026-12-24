'use client';

import type {
  CompareAttributeRowDto,
  CompareListingsResponse,
  ListingDetailDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  clearCompareIds,
  formatInr,
  readCompareIds,
  subscribeCompareIds,
  toggleCompareId,
} from '../../lib/consumerApi';
import { FALLBACK_PUBLIC_LISTINGS } from '../../lib/webApiClient';

const INTERNAL_COMPARE_HIDDEN_KEYS = new Set([
  'area_sqft_normalized',
  'pricing_basis',
  'price_unit',
  'price_per_unit_inr',
]);

function humanizeAttributeKey(rawKey: string): string {
  return rawKey
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

function formatAttributeCell(value: unknown, unit?: string | null): string {
  if (value === undefined || value === null || value === '') {
    return '—';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  const text =
    typeof value === 'number' ? value.toLocaleString('en-IN') : String(value);
  return unit ? `${text} ${unit}` : text;
}

/**
 * Deterministic offline comparison builder for fixture listings when the API
 * server is unreachable during offline previews or unit tests.
 */
export function buildFallbackCompareResponse(
  ids: readonly string[],
): CompareListingsResponse | null {
  const matched = ids
    .map((rawId) => {
      const norm = rawId.trim().toLowerCase();
      return FALLBACK_PUBLIC_LISTINGS.find(
        (item) =>
          item.id.toLowerCase() === norm ||
          item.publicCode.toLowerCase() === norm,
      );
    })
    .filter((x): x is (typeof FALLBACK_PUBLIC_LISTINGS)[number] => Boolean(x))
    .slice(0, 4);

  if (matched.length < 2) {
    return null;
  }

  const listings: ListingDetailDto[] = matched.map((item) => ({
    id: item.id,
    publicCode: item.publicCode,
    modeKey: item.modeKey,
    categoryKey: item.categoryKey,
    listingType: item.listingType,
    status: item.status,
    title: item.title,
    description: item.description ?? item.title,
    schemaVersion: 1,
    attributes: item.attributes,
    price: item.price,
    fairPriceVerdict: item.fairPriceVerdict,
    fairPriceBand: item.fairPriceBand ?? null,
    condition: item.condition,
    openToExchange: item.openToExchange,
    thumbnail: item.thumbnail,
    media: item.media ?? (item.thumbnail ? [item.thumbnail] : []),
    mediaCount: item.mediaCount,
    cardSpecs: item.cardSpecs,
    localityName: item.localityName,
    district: item.district,
    publicPoint: item.publicPoint,
    locationPrecision: item.locationPrecision,
    hasBoundary: item.hasBoundary,
    boundary: item.locationPrecision === 'EXACT' ? item.boundary : null,
    approxRadiusMeters: item.approxRadiusMeters ?? 400,
    priceChangeCount: 0,
    relistCount: 0,
    riskNotice: item.riskNotice ?? null,
    isPromoted: false,
    seller: {
      id: item.seller.id,
      displayName: item.seller.displayName,
      avatarUrl: item.seller.avatarUrl,
      verifications: item.seller.verifications,
      ratingAvg: item.seller.ratingAvg,
      ratingCount: item.seller.ratingCount,
      soldCount: 4,
      activeListingCount: 1,
      responseTimeMinutes: 15,
      memberSince: item.seller.memberSince,
      lastActiveAt: item.publishedAt,
      isProSeller: item.seller.isProSeller,
    },
    stats: { views: 48, saves: 7 },
    publishedAt: item.publishedAt,
    expiresAt: item.expiresAt,
    createdAt: item.publishedAt ?? '2026-12-20T00:00:00.000Z',
    updatedAt: item.publishedAt ?? '2026-12-20T00:00:00.000Z',
  }));

  const attrKeySet = new Set<string>();
  for (const l of listings) {
    for (const k of Object.keys(l.attributes)) {
      if (!INTERNAL_COMPARE_HIDDEN_KEYS.has(k)) {
        attrKeySet.add(k);
      }
    }
  }

  const attributeRows: CompareAttributeRowDto[] = Array.from(attrKeySet).map(
    (key) => {
      const values: Record<string, unknown> = {};
      for (const l of listings) {
        values[l.id] = l.attributes[key] ?? null;
      }
      return {
        key,
        label: humanizeAttributeKey(key),
        unit: null,
        bestListingId: null,
        values,
      };
    },
  );

  const positivePriced = listings.filter((l) => l.price.amountInr >= 0);
  const lowest = [...positivePriced].sort(
    (a, b) => a.price.amountInr - b.price.amountInr,
  )[0];
  const bestVal =
    listings.find((l) => l.fairPriceVerdict === 'GOOD') ?? lowest ?? null;

  return {
    listings,
    attributeRows,
    priceComparison: {
      lowestPriceId: lowest?.id ?? null,
      bestValueId: bestVal?.id ?? null,
    },
  };
}

export interface CompareMatrixViewProps {
  readonly data: CompareListingsResponse;
  readonly onRemoveListing?: (listingId: string) => void;
  readonly onClearAll?: () => void;
}

export function CompareMatrixView({
  data,
  onRemoveListing,
  onClearAll,
}: CompareMatrixViewProps) {
  const { listings, attributeRows, priceComparison } = data;

  return (
    <section
      aria-labelledby="compare-matrix-heading"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #CBD5E1',
        borderRadius: '16px',
        padding: '20px',
        overflowX: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2
            id="compare-matrix-heading"
            style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}
          >
            Side-by-Side Comparison ({listings.length} Listings)
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#475569' }}>
            Zero seller PII or private addresses — comparing verified attributes,
            fair-price bands, and neighbourhood proximity.
          </p>
        </div>

        {onClearAll ? (
          <button
            type="button"
            onClick={onClearAll}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #FCA5A5',
              backgroundColor: '#FEF2F2',
              color: '#B91C1C',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Clear All
          </button>
        ) : null}
      </div>

      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          minWidth: '640px',
          fontSize: '13.5px',
        }}
      >
        <thead>
          <tr>
            <th
              scope="col"
              style={{
                width: '190px',
                textAlign: 'left',
                padding: '12px',
                borderBottom: '2px solid #CBD5E1',
                color: '#475569',
                fontSize: '12px',
                textTransform: 'uppercase',
              }}
            >
              Specification
            </th>
            {listings.map((item) => {
              const mTheme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const isLowest = priceComparison.lowestPriceId === item.id;
              const isBestValue = priceComparison.bestValueId === item.id;
              return (
                <th
                  key={item.id}
                  scope="col"
                  style={{
                    textAlign: 'left',
                    verticalAlign: 'top',
                    padding: '12px',
                    borderBottom: '2px solid #CBD5E1',
                    minWidth: '210px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: mTheme.softBg,
                        color: mTheme.accent,
                        border: `1px solid ${mTheme.border}`,
                      }}
                    >
                      {mTheme.label} · {item.publicCode}
                    </span>

                    {onRemoveListing ? (
                      <button
                        type="button"
                        aria-label={`Remove ${item.title} from comparison`}
                        onClick={() => onRemoveListing(item.id)}
                        style={{
                          padding: '2px 8px',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          color: '#475569',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Remove ×
                      </button>
                    ) : null}
                  </div>

                  <Link
                    href={`/listing/${encodeURIComponent(item.id)}`}
                    style={{
                      display: 'block',
                      fontSize: '14.5px',
                      fontWeight: 800,
                      color: '#0F172A',
                      textDecoration: 'none',
                      lineHeight: 1.35,
                    }}
                  >
                    {item.title}
                  </Link>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      marginTop: '8px',
                    }}
                  >
                    {isBestValue ? (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#ECFDF5',
                          color: '#065F46',
                          border: '1px solid #6EE7B7',
                        }}
                      >
                        ★ Best Value
                      </span>
                    ) : null}
                    {isLowest ? (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#EFF6FF',
                          color: '#1E40AF',
                          border: '1px solid #93C5FD',
                        }}
                      >
                        Lowest Price
                      </span>
                    ) : null}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {/* Price Row */}
          <tr style={{ backgroundColor: '#F8FAFC' }}>
            <th scope="row" style={rowHeaderStyle}>
              Asking Price
            </th>
            {listings.map((item) => (
              <td key={`price-${item.id}`} style={cellStyle}>
                {item.categoryKey === 'real_estate.land' &&
                item.price.pricePerUnit ? (
                  <>
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 800,
                        color: '#047857',
                      }}
                    >
                      {item.price.pricePerUnit.formatted}
                    </div>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#0F172A',
                        marginTop: '2px',
                      }}
                    >
                      Total:{' '}
                      {item.price.formatted || formatInr(item.price.amountInr)}
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569' }}>
                      {item.price.negotiable ? 'Negotiable' : 'Fixed Price'}
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 800,
                        color: '#0F172A',
                      }}
                    >
                      {item.price.formatted || formatInr(item.price.amountInr)}
                    </div>
                    {item.price.pricePerUnit ? (
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: '#065F46',
                          marginTop: '2px',
                        }}
                      >
                        {item.price.pricePerUnit.formatted}
                      </div>
                    ) : null}
                    <div style={{ fontSize: '12px', color: '#475569' }}>
                      {item.price.negotiable ? 'Negotiable' : 'Fixed Price'}
                    </div>
                  </>
                )}
              </td>
            ))}
          </tr>

          {/* Fair-Price Verdict Row */}
          <tr>
            <th scope="row" style={rowHeaderStyle}>
              Fair-Price Verdict
            </th>
            {listings.map((item) => {
              const badgeColor =
                item.fairPriceVerdict === 'GOOD'
                  ? { bg: '#ECFDF5', fg: '#065F46', label: 'GOOD (Great Deal)' }
                  : item.fairPriceVerdict === 'FAIR'
                    ? { bg: '#EFF6FF', fg: '#1E40AF', label: 'FAIR Market Price' }
                    : item.fairPriceVerdict === 'HIGH'
                      ? { bg: '#FFFBEB', fg: '#92400E', label: 'HIGH (Above Median)' }
                      : { bg: '#F1F5F9', fg: '#475569', label: 'Unrated / Giveaway' };
              return (
                <td key={`verdict-${item.id}`} style={cellStyle}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      backgroundColor: badgeColor.bg,
                      color: badgeColor.fg,
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    {badgeColor.label}
                  </span>
                  {item.fairPriceBand?.medianInr != null ? (
                    <div style={{ marginTop: '4px', fontSize: '12px', color: '#64748B' }}>
                      Local median: {formatInr(item.fairPriceBand.medianInr)}
                    </div>
                  ) : null}
                </td>
              );
            })}
          </tr>

          {/* Locality Row */}
          <tr style={{ backgroundColor: '#F8FAFC' }}>
            <th scope="row" style={rowHeaderStyle}>
              Neighbourhood
            </th>
            {listings.map((item) => (
              <td key={`loc-${item.id}`} style={cellStyle}>
                <div style={{ fontWeight: 700 }}>{item.localityName}</div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>
                  {item.district} ·{' '}
                  {item.locationPrecision === 'EXACT'
                    ? 'Exact Plot'
                    : `~${item.approxRadiusMeters ?? 400}m approx`}
                </div>
              </td>
            ))}
          </tr>

          {/* Condition & Exchange Row */}
          <tr>
            <th scope="row" style={rowHeaderStyle}>
              Condition &amp; Exchange
            </th>
            {listings.map((item) => (
              <td key={`cond-${item.id}`} style={cellStyle}>
                <div style={{ fontWeight: 600 }}>
                  {item.condition ? item.condition.replace(/_/g, ' ') : 'N/A'}
                </div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>
                  Exchange: {item.openToExchange ? 'Open to Exchange' : 'Sale Only'}
                </div>
              </td>
            ))}
          </tr>

          {/* Seller Row */}
          <tr style={{ backgroundColor: '#F8FAFC' }}>
            <th scope="row" style={rowHeaderStyle}>
              Verified Seller
            </th>
            {listings.map((item) => (
              <td key={`seller-${item.id}`} style={cellStyle}>
                <Link
                  href={`/seller/${encodeURIComponent(item.seller.id)}`}
                  style={{
                    fontWeight: 700,
                    color: '#5B3FC0',
                    textDecoration: 'underline',
                  }}
                >
                  {item.seller.displayName}
                </Link>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                  {item.seller.ratingAvg !== null
                    ? `★ ${item.seller.ratingAvg.toFixed(1)} (${item.seller.ratingCount})`
                    : 'New seller'}{' '}
                  · {item.seller.verifications.join(', ') || 'Community'}
                </div>
              </td>
            ))}
          </tr>

          {/* Dynamic Schema Attribute Rows */}
          {attributeRows
            .filter((row) => !INTERNAL_COMPARE_HIDDEN_KEYS.has(row.key))
            .map((row, idx) => (
            <tr
              key={row.key}
              style={{
                backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF',
              }}
            >
              <th scope="row" style={rowHeaderStyle}>
                {row.label}
                {row.unit ? ` (${row.unit})` : ''}
              </th>
              {listings.map((item) => {
                const isBest = row.bestListingId === item.id;
                const val = row.values[item.id];
                return (
                  <td
                    key={`${row.key}-${item.id}`}
                    style={{
                      ...cellStyle,
                      fontWeight: isBest ? 800 : 500,
                      color: isBest ? '#065F46' : '#0F172A',
                      backgroundColor: isBest ? '#ECFDF5' : undefined,
                    }}
                  >
                    {formatAttributeCell(val, row.unit)}
                    {isBest ? ' ★' : ''}
                  </td>
                );
              })}
            </tr>
          ))}

          {/* Action Row */}
          <tr>
            <th scope="row" style={rowHeaderStyle}>
              Action
            </th>
            {listings.map((item) => (
              <td key={`act-${item.id}`} style={cellStyle}>
                <Link
                  href={`/listing/${encodeURIComponent(item.id)}`}
                  style={{
                    display: 'inline-block',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    backgroundColor: '#7459D9',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    fontSize: '12.5px',
                    fontWeight: 700,
                  }}
                >
                  Inspect &amp; Make Offer →
                </Link>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}

const rowHeaderStyle = {
  textAlign: 'left',
  padding: '12px',
  borderBottom: '1px solid #E2E8F0',
  fontWeight: 700,
  color: '#334155',
  verticalAlign: 'top',
} as const;

const cellStyle = {
  padding: '12px',
  borderBottom: '1px solid #E2E8F0',
  verticalAlign: 'top',
} as const;

export default function CompareListingsPage() {
  const [ids, setIds] = useState<string[]>([]);
  const [addCodeInput, setAddCodeInput] = useState<string>('');
  const [compareData, setCompareData] =
    useState<CompareListingsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncUrlIds = useCallback((nextIds: readonly string[]) => {
    if (typeof window === 'undefined') {
      return;
    }
    const url = new URL(window.location.href);
    if (nextIds.length > 0) {
      url.searchParams.set('ids', nextIds.join(','));
    } else {
      url.searchParams.delete('ids');
    }
    window.history.replaceState({}, '', url.toString());
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const rawParam = sp.get('ids');
      if (rawParam) {
        const parsedFromUrl = rawParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4);
        if (parsedFromUrl.length > 0) {
          setIds(parsedFromUrl);
          return;
        }
      }
    }
    setIds(readCompareIds());
    const unsub = subscribeCompareIds(() => setIds(readCompareIds()));
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (ids.length < 2) {
      setCompareData(null);
      setErrorMsg(null);
      return () => {
        cancelled = true;
      };
    }

    const loadCompare = async () => {
      setLoading(true);
      setErrorMsg(null);
      const joined = ids.slice(0, 4).join(',');
      try {
        const res = await apiFetch<CompareListingsResponse>(
          '/v1/listings/compare',
          {
            auth: false,
            query: { ids: joined },
          },
        );
        if (!cancelled) {
          setCompareData(res);
        }
      } catch (err) {
        if (!cancelled) {
          setCompareData(null);
          setErrorMsg(
            err instanceof ConsumerApiError
              ? err.message
              : 'Unable to load comparison right now.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadCompare();
    return () => {
      cancelled = true;
    };
  }, [ids]);

  const handleRemove = (targetId: string) => {
    const currentStored = readCompareIds();
    if (currentStored.includes(targetId)) {
      toggleCompareId(targetId);
    }
    const next = ids.filter(
      (id) => id.toLowerCase() !== targetId.toLowerCase(),
    );
    setIds(next);
    syncUrlIds(next);
  };

  const handleClear = () => {
    clearCompareIds();
    setIds([]);
    setCompareData(null);
    syncUrlIds([]);
  };

  const handleAddByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addCodeInput.trim();
    if (!trimmed) {
      return;
    }
    if (ids.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      setAddCodeInput('');
      return;
    }
    const next = [...ids, trimmed].slice(-4);
    if (!readCompareIds().includes(trimmed)) {
      toggleCompareId(trimmed);
    }
    setIds(next);
    syncUrlIds(next);
    setAddCodeInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: 800,
              color: '#0F172A',
            }}
          >
            Compare Marketplace Listings
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#475569' }}>
            Select 2 to 4 listings from the Explore Map or Listing Detail pages
            to compare prices, fair-price verdicts, and category specifications.
          </p>
        </div>

        <form
          onSubmit={handleAddByCode}
          style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            value={addCodeInput}
            onChange={(e) => setAddCodeInput(e.target.value)}
            placeholder="Add listing ID or SX-* code"
            aria-label="Add listing ID or public code to compare"
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '13px',
              minWidth: '200px',
            }}
          />
          <button
            type="submit"
            disabled={ids.length >= 4}
            style={{
              padding: '9px 15px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#4338CA',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: ids.length >= 4 ? 'not-allowed' : 'pointer',
            }}
          >
            + Add ({ids.length}/4)
          </button>
        </form>
      </section>

      {loading ? (
        <div
          style={{
            padding: '28px',
            borderRadius: '16px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            textAlign: 'center',
            fontSize: '14px',
            color: '#475569',
          }}
        >
          Loading side-by-side specification matrix…
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          style={{
            padding: '16px 20px',
            borderRadius: '14px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#B91C1C',
            fontSize: '13.5px',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      ) : null}

      {compareData ? (
        <CompareMatrixView
          data={compareData}
          onRemoveListing={handleRemove}
          onClearAll={handleClear}
        />
      ) : !loading ? (
        <section
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '28px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800 }}>
            {ids.length === 1
              ? '1 listing selected — add at least 1 more to compare'
              : 'Your Compare Tray has fewer than 2 listings'}
          </h2>
          {ids.length === 1 ? (
            <p style={{ margin: '0 0 14px', fontSize: '13.5px', color: '#475569' }}>
              Currently selected: <code>{ids[0]}</code>{' '}
              <button
                type="button"
                onClick={() => handleRemove(ids[0]!)}
                style={{
                  marginLeft: '6px',
                  border: 'none',
                  background: 'transparent',
                  color: '#B91C1C',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Remove
              </button>
            </p>
          ) : null}

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '14px',
            }}
          >
            <Link
              href="/explore"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '13.5px',
                fontWeight: 700,
              }}
            >
              Pick Listings on Explore Map →
            </Link>
            <Link
              href="/"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                backgroundColor: '#F1F5F9',
                color: '#0F172A',
                border: '1px solid #CBD5E1',
                textDecoration: 'none',
                fontSize: '13.5px',
                fontWeight: 700,
              }}
            >
              Browse Marketplace
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
