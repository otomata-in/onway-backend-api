import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  InviteLandingView,
  buildFallbackReferralLookup,
  generateMetadata as generateInviteMetadata,
  lookupPublicReferralCode,
  normalizeReferralCodeParam,
} from '../src/app/invite/[code]/page';
import { PENDING_REFERRAL_STORAGE_KEY } from '../src/components/InviteReferralPersister';

describe('@sellox/web — Viral Referral Invite Landing Page & Free Boost Program', () => {
  it('normalizes referral codes consistently and uses sellox.pending_referral_code storage key', () => {
    expect(PENDING_REFERRAL_STORAGE_KEY).toBe('sellox.pending_referral_code');
    expect(normalizeReferralCodeParam('sx-ab12cd')).toBe('SX-AB12CD');
    expect(normalizeReferralCodeParam('  kerala99 ')).toBe('SX-KERALA99');
    expect(normalizeReferralCodeParam('')).toBe('SX-INVITE');
  });

  it('gracefully falls back when GET /v1/referrals/code/:code is offline during SSR/build', async () => {
    const fallback = await lookupPublicReferralCode('sx-tvm888', async () => {
      throw new Error('ECONNREFUSED');
    });

    expect(fallback.referralCode).toBe('SX-TVM888');
    expect(fallback.valid).toBe(true);
    expect(fallback.headline.en).toContain(
      "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!",
    );

    const live = await lookupPublicReferralCode('sx-kochi7', async () => {
      return new Response(
        JSON.stringify({
          data: {
            referralCode: 'SX-KOCHI7',
            valid: true,
            inviterFirstName: 'Arjun',
            headline: {
              en: "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!",
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    expect(live.referralCode).toBe('SX-KOCHI7');
    expect(live.inviterFirstName).toBe('Arjun');
    expect(live.valid).toBe(true);
  });

  it('exports OpenGraph metadata and renders all 3 referral & free boost milestones + CTAs', async () => {
    const meta = await generateInviteMetadata({
      params: Promise.resolve({ code: 'sx-ab1234' }),
    });

    expect(meta.openGraph?.title).toBe(
      "You're invited to Sell-Ox — India's Map-First & AI-Connected Marketplace!",
    );
    expect(meta.alternates?.canonical).toBe(
      'https://onwaymarket.in/invite/SX-AB1234',
    );

    const html = renderToStaticMarkup(
      createElement(InviteLandingView, {
        lookup: {
          ...buildFallbackReferralLookup('SX-AB1234'),
          inviterFirstName: 'Meera',
        },
      }),
    );

    expect(html).toContain('Meera invited you to join Sell-Ox');
    expect(html).toContain('SX-AB1234');
    expect(html).toContain('50 Ads / Month');
    expect(html).toContain('5 Free 5-Day Ad Boosts');
    expect(html).toContain('+10 Extra Ads / Month (60/mo) for 3 Months');
    expect(html).toContain('href="/login?ref=SX-AB1234"');
    expect(html).toContain('Continue &amp; Sign In to Join');
    expect(html).toContain('href="/explore"');
    expect(html).toContain('Explore Map Marketplace');
  });
});
