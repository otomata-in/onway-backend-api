import {
  computeMaxReservationHoldInr,
  type PublicListingDto,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ListingInteractiveActions } from '../../../components/ListingInteractiveActions';
import { MODE_THEMES } from '../../../lib/consumerApi';
import {
  buildCanonicalListingUrl,
  buildListingPageMetadata,
  buildLocaleSwitcherModel,
  buildNativeAppDeepLink,
  generateListingJsonLd,
  getLocalizedModeLabel,
  normalizeWebLocale,
  serializeJsonLdForScript,
  type SupportedWebLocale,
} from '../../../lib/seoMetadata';
import { createWebApiClient } from '../../../lib/webApiClient';

export interface ListingDetailViewProps {
  readonly listing: PublicListingDto;
  readonly locale?: SupportedWebLocale;
}

function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function describeFairPriceVerdict(
  verdict: PublicListingDto['fairPriceVerdict'],
): {
  readonly title: string;
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
} {
  switch (verdict) {
    case 'GOOD':
      return {
        title: 'Fair-Price Verdict: Great Deal (Below Local Median)',
        bg: '#ECFDF5',
        fg: '#065F46',
        border: '#6EE7B7',
      };
    case 'FAIR':
      return {
        title: 'Fair-Price Verdict: Fair Market Price',
        bg: '#EFF6FF',
        fg: '#1E40AF',
        border: '#93C5FD',
      };
    case 'HIGH':
      return {
        title: 'Fair-Price Verdict: Above Neighbourhood Median',
        bg: '#FFFBEB',
        fg: '#92400E',
        border: '#FCD34D',
      };
    default:
      return {
        title: 'Fair-Price Verdict: Community Giveaway / Unrated',
        bg: '#F1F5F9',
        fg: '#334155',
        border: '#CBD5E1',
      };
  }
}

const INTERNAL_HIDDEN_ATTRIBUTE_KEYS = new Set([
  'area_sqft_normalized',
  'pricing_basis',
  'price_unit',
  'price_per_unit_inr',
]);

export function ListingDetailView({
  listing,
  locale = 'en',
}: ListingDetailViewProps) {
  const pathname = `/listing/${encodeURIComponent(listing.id)}`;
  const switcher = buildLocaleSwitcherModel({
    locale,
    pathname,
  });
  const { catalog } = switcher;

  const jsonLd = generateListingJsonLd(listing, locale);
  const canonicalUrl = buildCanonicalListingUrl(listing.id);
  const nativeAppDeepLink = buildNativeAppDeepLink(listing.id);
  const verdictMeta = describeFairPriceVerdict(listing.fairPriceVerdict);
  const maxTokenHoldInr = computeMaxReservationHoldInr(listing.price.amountInr);
  const radiusMeters = listing.approxRadiusMeters ?? 400;
  const modeTheme = MODE_THEMES[listing.modeKey] ?? MODE_THEMES.all;
  const attributeEntries = Object.entries(listing.attributes ?? {}).filter(
    ([key, val]) =>
      !INTERNAL_HIDDEN_ATTRIBUTE_KEYS.has(key) &&
      val !== null &&
      val !== undefined &&
      String(val) !== '',
  );

  return (
    <article
      lang={switcher.activeMetadata.bcp47}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLdForScript(jsonLd),
        }}
      />

      {/* Breadcrumb + 5-Language Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <nav aria-label="Breadcrumb">
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              color: '#334155',
            }}
          >
            <li>
              <Link
                href={locale !== 'en' ? `/?lang=${locale}` : '/'}
                style={{ color: '#5B3FC0', fontWeight: 700 }}
              >
                Sell-Ox
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/?mode=${listing.modeKey}${locale !== 'en' ? `&lang=${locale}` : ''}`}
                style={{ color: '#5B3FC0', fontWeight: 600 }}
              >
                {getLocalizedModeLabel(listing.modeKey, locale)}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" style={{ fontWeight: 600 }}>
              {listing.publicCode}
            </li>
          </ol>
        </nav>

        <nav aria-label="Listing Language Switcher">
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap',
            }}
          >
            {switcher.options.map((opt) => (
              <li key={opt.code}>
                <Link
                  href={opt.href}
                  aria-label={opt.ariaLabel}
                  aria-current={opt.active ? 'true' : undefined}
                  lang={opt.bcp47}
                  style={{
                    display: 'inline-block',
                    padding: '5px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    backgroundColor: opt.active ? '#7459D9' : '#FFFFFF',
                    color: opt.active ? '#FFFFFF' : '#0F172A',
                    border: `1px solid ${opt.active ? '#7459D9' : '#CBD5E1'}`,
                  }}
                >
                  {opt.nativeName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Main Listing Card + Actions Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        <section
          aria-labelledby="listing-detail-title"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                backgroundColor: modeTheme.softBg,
                color: modeTheme.accent,
                border: `1px solid ${modeTheme.border}`,
              }}
            >
              {listing.publicCode} · {listing.categoryKey}
            </span>

            {listing.isInspected ? (
              <span
                data-testid="inspected-badge"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '4px 11px',
                  borderRadius: '999px',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  border: '1px solid #6EE7B7',
                }}
              >
                ✓ Inspected · {catalog['chrome.inspectedBadge']}
              </span>
            ) : null}

            {listing.condition ? (
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#EFF6FF',
                  color: '#1E40AF',
                }}
              >
                Condition: {listing.condition.replace('_', ' ')}
              </span>
            ) : null}
          </div>

          <h1
            id="listing-detail-title"
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: 800,
              color: '#0F172A',
              lineHeight: 1.3,
            }}
          >
            {listing.title}
          </h1>

          {listing.categoryKey === 'real_estate.land' &&
          listing.price.pricePerUnit ? (
            <div
              data-testid="detail-land-unit-price"
              style={{
                marginTop: '14px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 800,
                  color: '#047857',
                }}
              >
                {listing.price.pricePerUnit.formatted}
              </span>
              <span
                style={{
                  fontSize: '15.5px',
                  fontWeight: 800,
                  color: '#0F172A',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #6EE7B7',
                }}
              >
                Total: {listing.price.formatted}
              </span>
              {listing.price.negotiable ? (
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#475569',
                  }}
                >
                  Negotiable
                </span>
              ) : null}
            </div>
          ) : (
            <div
              style={{
                marginTop: '14px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 800,
                  color: '#0F172A',
                }}
              >
                {listing.price.formatted}
              </span>
              {listing.price.pricePerUnit ? (
                <span
                  data-testid="detail-secondary-unit-price"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: '#0F172A',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    backgroundColor: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                  }}
                >
                  {listing.price.pricePerUnit.formatted}
                </span>
              ) : null}
              {listing.price.negotiable ? (
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#475569',
                  }}
                >
                  Negotiable
                </span>
              ) : null}
            </div>
          )}

          {/* Fair-Price Badge & Comparable Band */}
          <div
            data-testid="fair-price-badge"
            style={{
              marginTop: '16px',
              padding: '14px 16px',
              borderRadius: '12px',
              backgroundColor: verdictMeta.bg,
              color: verdictMeta.fg,
              border: `1px solid ${verdictMeta.border}`,
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '14px' }}>
              {verdictMeta.title}
            </div>
            {listing.fairPriceBand ? (
              <p style={{ margin: '6px 0 0', fontSize: '13px' }}>
                {listing.fairPriceBand.explanation}{' '}
                {listing.fairPriceBand.bandMinInr !== null &&
                listing.fairPriceBand.bandMaxInr !== null ? (
                  <strong>
                    (Local band: ₹
                    {listing.fairPriceBand.bandMinInr.toLocaleString('en-IN')} –
                    ₹{listing.fairPriceBand.bandMaxInr.toLocaleString('en-IN')})
                  </strong>
                ) : null}
              </p>
            ) : null}
          </div>

          {/* Key Specifications */}
          {listing.cardSpecs.length > 0 ? (
            <section
              aria-labelledby="listing-specs-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-specs-heading"
                style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 700 }}
              >
                Highlights &amp; Verified Attributes
              </h2>
              <dl
                style={{
                  margin: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '10px',
                }}
              >
                {listing.cardSpecs.map((spec) => (
                  <div
                    key={spec.key}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <dt
                      style={{
                        fontSize: '12px',
                        color: '#475569',
                        fontWeight: 600,
                      }}
                    >
                      {spec.label}
                    </dt>
                    <dd
                      style={{
                        margin: '4px 0 0',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      {spec.valueText}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section
            aria-labelledby="listing-description-heading"
            style={{ marginTop: '20px' }}
          >
            <h2
              id="listing-description-heading"
              style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 700 }}
            >
              Description
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: '15px',
                color: '#1E293B',
                lineHeight: 1.6,
              }}
            >
              {listing.description ??
                `${listing.title} available in ${listing.localityName}, ${listing.district}.`}
            </p>
          </section>

          {attributeEntries.length > 0 ? (
            <section
              aria-labelledby="listing-schema-attributes-heading"
              style={{ marginTop: '20px' }}
            >
              <h2
                id="listing-schema-attributes-heading"
                style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 700 }}
              >
                Full Category Specifications
              </h2>
              <dl
                style={{
                  margin: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '8px',
                }}
              >
                {attributeEntries.map(([attrKey, attrVal]) => (
                  <div
                    key={attrKey}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <dt
                      style={{
                        fontSize: '11.5px',
                        color: '#64748B',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {attrKey.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                    </dt>
                    <dd
                      style={{
                        margin: '2px 0 0',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      {Array.isArray(attrVal)
                        ? attrVal.join(', ')
                        : typeof attrVal === 'boolean'
                          ? attrVal
                            ? 'Yes'
                            : 'No'
                          : String(attrVal)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <div style={{ marginTop: '24px' }}>
            <ListingInteractiveActions
              listingId={listing.id}
              publicCode={listing.publicCode}
              modeKey={listing.modeKey}
              title={listing.title}
              askingPriceInr={listing.price.amountInr}
              localityName={listing.localityName}
              district={listing.district}
              state={listing.state}
              sellerId={listing.seller.id}
              sellerDisplayName={listing.seller.displayName}
              initialFairPriceBand={listing.fairPriceBand ?? null}
            />
          </div>
        </section>

        {/* Right Column: Universal Link CTA, Fuzzed Map Summary, Seller & Safety */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <section
            aria-labelledby="app-deeplink-cta-heading"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              padding: '22px',
            }}
          >
            <h2
              id="app-deeplink-cta-heading"
              style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800 }}
            >
              Chat, Make an Offer &amp; Schedule a SafeMeetSpot Visit
            </h2>
            <p
              style={{
                margin: '0 0 16px',
                fontSize: '13px',
                color: '#334155',
              }}
            >
              Seller phone numbers and private chat stay end-to-end protected
              inside Sell-Ox. Launch this exact listing via universal link:
            </p>

            <a
              href={canonicalUrl}
              data-native-deeplink={nativeAppDeepLink}
              style={{
                display: 'block',
                textAlign: 'center',
                padding: '13px 18px',
                borderRadius: '10px',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '15px',
              }}
            >
              Open in Sell-Ox App
            </a>

            <div
              style={{
                marginTop: '10px',
                fontSize: '12px',
                color: '#475569',
                wordBreak: 'break-all',
              }}
            >
              Universal Link: <code>{canonicalUrl}</code>
            </div>

            {maxTokenHoldInr > 0 ? (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                  color: '#1E293B',
                }}
              >
                <strong>{catalog['chrome.reserveWithToken']}:</strong> Up to ₹
                {maxTokenHoldInr.toLocaleString('en-IN')} (capped at 5% / max
                ₹25,000, released only after 6-digit handover PIN verification).
              </div>
            ) : null}

            <div
              style={{
                marginTop: '10px',
                padding: '12px',
                borderRadius: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #CBD5E1',
                fontSize: '12px',
                color: '#1E293B',
              }}
            >
              <strong>{catalog['chrome.getPartnerQuote']}:</strong> Verified
              Movers, 140-point Vehicle Inspection &amp; Legal Title checks
              available in {listing.district}.
            </div>
          </section>

          {/* Fuzzed Neighbourhood Map Summary */}
          <section
            aria-labelledby="fuzzed-neighbourhood-heading"
            style={{
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <h2
              id="fuzzed-neighbourhood-heading"
              style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
            >
              Approximate Neighbourhood Map Summary
            </h2>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '14px',
                fontWeight: 600,
                color: '#93C5FD',
              }}
            >
              {listing.localityName}, {listing.district}, {listing.state}
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '13px',
                color: '#CBD5E1',
              }}
            >
              Location Precision: <strong>{listing.locationPrecision}</strong>{' '}
              (~{radiusMeters}m HMAC-fuzzed privacy circle).{' '}
              {catalog['safety.approximateLocationNotice']}
            </p>
          </section>

          {/* Seller Profile Summary (Zero PII) */}
          <section
            aria-labelledby="seller-trust-heading"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px',
              }}
            >
              <h2
                id="seller-trust-heading"
                style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
              >
                <Link
                  href={`/seller/${encodeURIComponent(listing.seller.id)}`}
                  style={{ color: '#0F172A', textDecoration: 'none' }}
                >
                  {listing.seller.displayName}
                </Link>
              </h2>
              {listing.seller.isProSeller ? (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                    border: '1px solid #A5B4FC',
                  }}
                >
                  PRO Seller
                </span>
              ) : null}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '8px',
              }}
            >
              {listing.seller.verifications.map((v) => (
                <span
                  key={v}
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #6EE7B7',
                  }}
                >
                  ✓ {v}
                </span>
              ))}
            </div>
            <div style={{ fontSize: '13px', color: '#334155', marginBottom: '10px' }}>
              {listing.seller.ratingAvg !== null
                ? `★ ${listing.seller.ratingAvg.toFixed(1)} (${listing.seller.ratingCount} reviews)`
                : 'New community member'}
            </div>
            <Link
              href={`/seller/${encodeURIComponent(listing.seller.id)}`}
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 700,
                color: '#5B3FC0',
                textDecoration: 'underline',
              }}
            >
              View Seller Profile, Active Listings &amp; Verified Reviews →
            </Link>
          </section>

          {/* Localized Safety Checklist */}
          <aside
            aria-label="Buyer Safety Checklist"
            style={{
              backgroundColor: '#FFFBEB',
              border: '1px solid #F59E0B',
              borderRadius: '14px',
              padding: '16px 18px',
              color: '#78350F',
              fontSize: '13px',
            }}
          >
            <strong style={{ display: 'block', marginBottom: '6px' }}>
              Safe Handover Checklist
            </strong>
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              <li>{catalog['safety.meetInPublic']}</li>
              <li>{catalog['safety.noAdvancePayment']}</li>
              <li>{catalog['safety.neverShareOtp']}</li>
            </ul>
          </aside>
        </div>
      </div>
    </article>
  );
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  const client = createWebApiClient();
  const { listing } = await client.loadListingDetail(id, locale);
  if (!listing) {
    return {
      title: 'Listing Not Found | Sell-Ox',
    };
  }
  return buildListingPageMetadata(listing, locale);
}

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const locale = normalizeWebLocale(firstParam(sp['lang']));
  const client = createWebApiClient();
  const { listing } = await client.loadListingDetail(id, locale);

  if (!listing) {
    notFound();
  }

  return <ListingDetailView listing={listing} locale={locale} />;
}
