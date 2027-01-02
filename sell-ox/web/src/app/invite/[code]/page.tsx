import {
  REFERRAL_CODE_REGEX,
  type PublicReferralCodeLookupDto,
} from '@sellox/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { InviteReferralPersister } from '../../../components/InviteReferralPersister';
import { resolveConsumerApiBaseUrl } from '../../../lib/consumerApi';
import { SELLOX_CANONICAL_ORIGIN } from '../../../lib/seoMetadata';
import { ssrHeaders } from '../../../lib/ssrHeaders';

export function normalizeReferralCodeParam(rawCode: string): string {
  const cleaned = decodeURIComponent(rawCode ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) {
    return 'SX-INVITE';
  }
  if (cleaned.startsWith('SX-')) {
    return cleaned.slice(0, 24);
  }
  return `SX-${cleaned}`.slice(0, 24);
}

export function buildFallbackReferralLookup(
  normalizedCode: string,
): PublicReferralCodeLookupDto {
  const valid = REFERRAL_CODE_REGEX.test(normalizedCode);
  return {
    referralCode: normalizedCode,
    valid,
    inviterFirstName: 'A Sell-Ox Member',
    headline: {
      en: "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!",
      ml: 'Sell-Ox-ലേക്ക് നിങ്ങളെ സ്വാഗതം — ഇന്ത്യയിലെ മാപ്പ്-ഫസ്റ്റ് & AI-കണക്റ്റഡ് മാർക്കറ്റ്പ്ലേസ്!',
    },
  };
}

export async function lookupPublicReferralCode(
  rawCode: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PublicReferralCodeLookupDto> {
  const normalizedCode = normalizeReferralCodeParam(rawCode);
  const fallback = buildFallbackReferralLookup(normalizedCode);

  if (!REFERRAL_CODE_REGEX.test(normalizedCode)) {
    return fallback;
  }

  const base = resolveConsumerApiBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetchImpl(
      `${base}/v1/referrals/code/${encodeURIComponent(normalizedCode)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...ssrHeaders(),
        },
        cache: 'no-store',
        signal: controller.signal,
      },
    );

    if (!res.ok) {
      return fallback;
    }

    const json = (await res.json()) as {
      data?: Partial<PublicReferralCodeLookupDto>;
    };
    const payload = json?.data ?? (json as Partial<PublicReferralCodeLookupDto>);
    if (
      payload &&
      typeof payload.referralCode === 'string' &&
      typeof payload.valid === 'boolean' &&
      typeof payload.inviterFirstName === 'string'
    ) {
      return {
        referralCode: payload.referralCode,
        valid: payload.valid,
        inviterFirstName: payload.inviterFirstName,
        headline:
          payload.headline && typeof payload.headline.en === 'string'
            ? {
                en: payload.headline.en,
                ml:
                  typeof payload.headline.ml === 'string'
                    ? payload.headline.ml
                    : fallback.headline.ml,
              }
            : fallback.headline,
      };
    }

    return fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateMetadata({
  params,
}: {
  readonly params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const normalizedCode = normalizeReferralCodeParam(code);
  const lookup = await lookupPublicReferralCode(normalizedCode);

  const canonicalUrl = `${SELLOX_CANONICAL_ORIGIN}/invite/${encodeURIComponent(lookup.referralCode)}`;
  const ogTitle =
    "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!";
  const ogDescription =
    lookup.valid && lookup.inviterFirstName !== 'A Sell-Ox Member'
      ? `${lookup.inviterFirstName} invited you to Sell-Ox (code ${lookup.referralCode}). Join with private fuzzed neighbourhood pins, zero spam calls, 5 ads/month plus 5 more for every friend you invite, and free 5-day ad boosts!`
      : `Join Sell-Ox with invite code ${lookup.referralCode} — discover verified local deals on an interactive map, get 5 ads/month plus 5 more for every friend you invite, and free 5-day ad boosts!`;

  return {
    title: `${ogTitle} (${lookup.referralCode})`,
    description: ogDescription,
    metadataBase: new URL(SELLOX_CANONICAL_ORIGIN),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: 'Sell-Ox',
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
    },
  };
}

export interface InviteLandingViewProps {
  readonly lookup: PublicReferralCodeLookupDto;
}

const REFERRAL_TIERS = [
  {
    tier: 'Milestone 1',
    friendsLabel: 'Every friend (up to 50)',
    rewardTitle: '+5 Ads / Month per friend',
    description:
      'Start with 5 free ads a month; every friend who verifies their phone adds 5 more for a full year.',
    accentBg: 'var(--sx-fp-fair-price-soft)',
    accentBorder: '#93C5FD',
    badgeBg: '#7459D9',
  },
  {
    tier: 'Milestone 2',
    friendsLabel: 'Every 3rd friend',
    rewardTitle: '3 Free 5-Day Ad Boosts',
    description:
      'Get 3 zero-cost 5-day spotlight boosts at friends 3, 6, 9 and onward (₹0 Free) to pin your listings at the top of neighbourhood map & search feeds.',
    accentBg: 'var(--sx-fp-slightly-high-soft)',
    accentBorder: '#F59E0B',
    badgeBg: '#B45309',
  },
  {
    tier: 'Milestone 3',
    friendsLabel: 'Level 50',
    rewardTitle: '255 Ads / Month at the top',
    description:
      'Reach 50 referrals for the maximum 255 monthly ads — 100% earned through community referrals.',
    accentBg: 'var(--sx-fp-great-deal-soft)',
    accentBorder: '#6EE7B7',
    badgeBg: '#047857',
  },
] as const;

export function InviteLandingView({ lookup }: InviteLandingViewProps) {
  const code = normalizeReferralCodeParam(lookup.referralCode);
  const loginHref = `/login?ref=${encodeURIComponent(code)}`;
  const inviterBanner =
    lookup.inviterFirstName && lookup.inviterFirstName !== 'A Sell-Ox Member'
      ? `${lookup.inviterFirstName} invited you to join Sell-Ox`
      : 'Community Invite · Sell-Ox Referral & Free Boost Program';

  return (
    <div
      className="sx-info-page sx-info-invite"
      style={{
        maxWidth: '920px',
        margin: '12px auto 44px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
    >
      <InviteReferralPersister code={code} />

      {/* Hero Invite Card */}
      <section
        aria-labelledby="invite-hero-heading"
        className="sx-info-invite-hero"
        style={{
          background:
            'linear-gradient(135deg, #0F172A 0%, #1E3A8A 62%, #065F46 100%)',
          color: '#F8FAFC',
          borderRadius: '20px',
          padding: '32px 28px',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 13px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              color: '#F8FAFC',
              fontSize: '12.5px',
              fontWeight: 800,
            }}
          >
            🎁 {inviterBanner}
          </span>

          <span
            className="sx-desktop-only"
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: '#FEF3C7',
              color: '#92400E',
              fontSize: '12px',
              fontWeight: 800,
            }}
          >
            Code: {code}
          </span>
        </div>

        <div>
          <h1
            id="invite-hero-heading"
            style={{
              margin: '0 0 10px',
              fontSize: '30px',
              fontWeight: 900,
              lineHeight: 1.22,
              letterSpacing: '-0.02em',
            }}
          >
            {lookup.headline.en ||
              "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!"}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '15.5px',
              color: '#E2E8F0',
              lineHeight: 1.55,
              maxWidth: '720px',
            }}
          >
            Buy and sell across India with 250–600m privacy-fuzzed
            neighbourhood pins, live IQR fair-price verdicts, zero public phone number
            leaks, and built-in MCP AI agent support.
          </p>
        </div>

        {/* Invite Code Pill + Primary CTAs */}
        <div
          className="sx-info-invite-cta"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            borderRadius: '14px',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div className="sx-info-invite-code">
            <div
              style={{
                fontSize: '11.5px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#93C5FD',
                fontWeight: 800,
              }}
            >
              Active Invite Code Applied Automatically
            </div>
            <div
              style={{
                marginTop: '3px',
                fontSize: '22px',
                fontWeight: 900,
                letterSpacing: '0.06em',
                color: '#FFFFFF',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              {code}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link
              href={loginHref}
              className="sx-info-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px 22px',
                borderRadius: '11px',
                backgroundColor: '#10B981',
                color: '#052E16',
                fontSize: '14.5px',
                fontWeight: 900,
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              }}
            >
              Continue &amp; Sign In to Join →
            </Link>

            <Link
              href="/explore"
              className="sx-info-pill-outlined"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px 18px',
                borderRadius: '11px',
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Explore Map Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* 3-Tier Referral & Free Boost Program */}
      <section
        aria-labelledby="referral-tiers-heading"
        className="sx-info-invite-tiers"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '18px',
          padding: '26px',
        }}
      >
        <div style={{ marginBottom: '18px' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '3px 10px',
              borderRadius: '999px',
              backgroundColor: 'var(--sx-fp-great-deal-soft)',
              border: '1px solid var(--sx-info-green-border)',
              color: 'var(--sx-info-green)',
              fontSize: '12px',
              fontWeight: 800,
              marginBottom: '8px',
            }}
          >
            100% Free Community Growth Rewards · ₹0 Paid Boosts
          </div>
          <h2
            id="referral-tiers-heading"
            style={{
              margin: '0 0 6px',
              fontSize: '22px',
              fontWeight: 900,
              color: 'var(--sx-ink)',
            }}
          >
            Unlock Free 5-Day Ad Boosts &amp; Up to 60 Ads / Month
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--sx-info-note)' }}>
            Once you sign in with phone verification, you immediately get your own{' '}
            <code>SX-XXXXXX</code> invite link to unlock 3 milestone tiers:
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px',
          }}
        >
          {REFERRAL_TIERS.map((item) => (
            <article
              key={item.tier}
              style={{
                backgroundColor: item.accentBg,
                border: `1.5px solid ${item.accentBorder}`,
                borderRadius: '14px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: item.badgeBg,
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 800,
                  }}
                >
                  {item.tier}
                </span>
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 800,
                    color: 'var(--sx-info-body)',
                  }}
                >
                  {item.friendsLabel}
                </span>
              </div>

              <h3
                style={{
                  margin: '4px 0 0',
                  fontSize: '18px',
                  fontWeight: 900,
                  color: 'var(--sx-ink)',
                }}
              >
                {item.rewardTitle}
              </h3>

              <p
                style={{
                  margin: 0,
                  fontSize: '13.5px',
                  color: 'var(--sx-ink-secondary)',
                  lineHeight: 1.5,
                }}
              >
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Why Sell-Ox Trust Strip */}
      <section
        aria-label="Why buyers and sellers choose Sell-Ox"
        style={{
          backgroundColor: 'var(--sx-surface-subtle)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ flex: 1, minWidth: '260px' }}>
          <strong style={{ display: 'block', fontSize: '15px', color: 'var(--sx-ink)' }}>
            Private by Default · Zero Spam Calls · Map-First Discovery
          </strong>
          <span style={{ fontSize: '13.5px', color: 'var(--sx-info-note)' }}>
            Your phone number stays 100% private. Connect through structured in-app
            offers, Scam Shield chat protection, and verified SafeMeetSpots.
          </span>
        </div>

        <div className="sx-desktop-only" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href={loginHref}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            Continue &amp; Sign In to Join
          </Link>
          <Link
            href="/explore"
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface)',
              color: 'var(--sx-ink)',
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Explore Map Marketplace
          </Link>
        </div>
      </section>
    </div>
  );
}

export default async function InviteLandingPage({
  params,
}: {
  readonly params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const lookup = await lookupPublicReferralCode(code);
  return <InviteLandingView lookup={lookup} />;
}
