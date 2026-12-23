'use client';

import type {
  BoostCheckoutResponse,
  BoostPlan,
  BoostPlanDto,
  BoostPlansListResponse,
  ClaimReferralCodeResponse,
  EmailVerificationRequestResponse,
  Language,
  ListingCardDto,
  ListingStatus,
  MeReferralsDashboardDto,
  PaymentProvider,
  RedeemReferralBoostResponse,
  ReferralMilestoneDto,
  SellerAnalyticsWindow,
  SellerFunnelAnalyticsDto,
  UserMeDto,
  VerificationRecordDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

interface ExtendedUserMe extends UserMeDto {
  readonly quotas: UserMeDto['quotas'] & {
    readonly mcpDailyCallsLimit?: number;
  };
}

interface MeListingItem extends ListingCardDto {
  readonly sellerStats?: {
    readonly views: number;
    readonly saves: number;
    readonly chats: number;
    readonly pendingOffers: number;
    readonly priceHint?: string | null;
  };
}

type InventoryTab = 'ACTIVE' | 'DRAFT' | 'PAUSED' | 'SOLD' | 'EXPIRED';

const INVENTORY_TABS: readonly InventoryTab[] = [
  'ACTIVE',
  'DRAFT',
  'PAUSED',
  'SOLD',
  'EXPIRED',
];

const ANALYTICS_WINDOWS: readonly SellerAnalyticsWindow[] = ['7d', '30d', '90d'];

export default function AccountDashboardPage() {
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [profile, setProfile] = useState<ExtendedUserMe | null>(null);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [languageInput, setLanguageInput] = useState<Language>('en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [analyticsWindow, setAnalyticsWindow] = useState<SellerAnalyticsWindow>('30d');
  const [analytics, setAnalytics] = useState<SellerFunnelAnalyticsDto | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [inventoryTab, setInventoryTab] = useState<InventoryTab>('ACTIVE');
  const [listings, setListings] = useState<MeListingItem[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);

  const [boostPlans, setBoostPlans] = useState<BoostPlanDto[]>([]);
  const [boostTargetListing, setBoostTargetListing] = useState<MeListingItem | null>(null);
  const [selectedBoostPlan, setSelectedBoostPlan] = useState<BoostPlan>('BOOST_3D');
  const [boostProvider, setBoostProvider] = useState<PaymentProvider>('RAZORPAY');
  const [checkingOutBoost, setCheckingOutBoost] = useState(false);
  const [boostCheckoutResult, setBoostCheckoutResult] = useState<BoostCheckoutResponse | null>(null);

  const [referrals, setReferrals] = useState<MeReferralsDashboardDto | null>(null);
  const [redeemingReferralBoost, setRedeemingReferralBoost] = useState(false);
  const [redeemedBoostResult, setRedeemedBoostResult] =
    useState<RedeemReferralBoostResponse | null>(null);
  const [claimReferralInput, setClaimReferralInput] = useState('');
  const [claimingReferral, setClaimingReferral] = useState(false);
  const [copiedInviteNotice, setCopiedInviteNotice] = useState(false);

  const [verifications, setVerifications] = useState<VerificationRecordDto[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [emailChallenge, setEmailChallenge] = useState<EmailVerificationRequestResponse | null>(null);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const [exportingData, setExportingData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const loadProfileAndVerifications = useCallback(async () => {
    try {
      const [meData, verifData, referralsRes, plansRes] = await Promise.all([
        apiFetch<ExtendedUserMe>('/v1/me'),
        apiFetch<VerificationRecordDto[]>('/v1/me/verifications'),
        apiFetch<MeReferralsDashboardDto>('/v1/me/referrals').catch(() => null),
        apiFetch<BoostPlansListResponse>('/v1/boosts/plans', { auth: false }).catch(() => null),
      ]);
      setProfile(meData);
      setDisplayNameInput(meData.displayName);
      setLanguageInput(meData.language);
      if (meData.email) {
        setEmailInput(meData.email);
      }
      setVerifications(Array.isArray(verifData) ? verifData : []);
      if (referralsRes) {
        setReferrals(referralsRes);
      }
      if (plansRes?.plans && plansRes.plans.length > 0) {
        setBoostPlans(plansRes.plans);
        setSelectedBoostPlan(plansRes.plans[0]!.plan);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to load profile summary.',
      );
    }
  }, []);

  const loadAnalytics = useCallback(async (win: SellerAnalyticsWindow) => {
    setLoadingAnalytics(true);
    try {
      const data = await apiFetch<SellerFunnelAnalyticsDto>('/v1/me/analytics', {
        query: { window: win },
      });
      setAnalytics(data);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to load seller funnel analytics.',
      );
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  const loadInventory = useCallback(async (status: ListingStatus) => {
    setLoadingListings(true);
    try {
      const data = await apiFetch<MeListingItem[]>('/v1/me/listings', {
        query: { status, limit: 25 },
      });
      setListings(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to load your listings inventory.',
      );
    } finally {
      setLoadingListings(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadProfileAndVerifications();
    }
  }, [session, loadProfileAndVerifications]);

  useEffect(() => {
    if (session) {
      void loadAnalytics(analyticsWindow);
    }
  }, [session, analyticsWindow, loadAnalytics]);

  useEffect(() => {
    if (session) {
      void loadInventory(inventoryTab);
    }
  }, [session, inventoryTab, loadInventory]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<ExtendedUserMe>('/v1/me', {
        method: 'PATCH',
        body: {
          displayName: displayNameInput.trim(),
          language: languageInput,
          preferredLang: languageInput,
        },
      });
      setProfile(updated);
      const currentSession = readWebSession();
      if (currentSession) {
        writeWebSession({
          ...currentSession,
          user: {
            ...currentSession.user,
            displayName: updated.displayName,
            preferredLanguage: updated.language,
          },
        });
      }
      setSuccessMsg('Profile preferences updated.');
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError ? err.message : 'Failed to update profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleListingLifecycle = async (
    item: MeListingItem,
    action: 'publish' | 'pause' | 'renew' | 'mark-sold',
  ) => {
    setBusyListingId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const body =
        action === 'publish'
          ? { acceptWarnings: true }
          : action === 'mark-sold'
            ? { channel: 'SELLOX_CHAT' }
            : undefined;
      await apiFetch(`/v1/listings/${item.id}/${action}`, {
        method: 'POST',
        ...(body !== undefined ? { body } : {}),
      });
      setSuccessMsg(
        `Listing "${item.title}" updated (${action.replace('-', ' ')}).`,
      );
      await Promise.all([
        loadInventory(inventoryTab),
        loadProfileAndVerifications(),
        loadAnalytics(analyticsWindow),
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : `Could not ${action} listing.`,
      );
    } finally {
      setBusyListingId(null);
    }
  };

  const handleBoostCheckout = async (e: FormEvent) => {
    e.preventDefault();
    if (!boostTargetListing) return;
    setCheckingOutBoost(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const checkout = await apiFetch<BoostCheckoutResponse>('/v1/boosts/checkout', {
        method: 'POST',
        body: {
          listingId: boostTargetListing.id,
          plan: selectedBoostPlan,
          provider: boostProvider,
        },
      });
      setBoostCheckoutResult(checkout);
      setSuccessMsg(
        `Boost order ${checkout.providerOrderId} created (${formatInr(checkout.amountInr)}).`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not create boost checkout order.',
      );
    } finally {
      setCheckingOutBoost(false);
    }
  };

  const handleRedeemReferralBoost = async () => {
    if (!boostTargetListing) return;
    setRedeemingReferralBoost(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<RedeemReferralBoostResponse>(
        '/v1/boosts/redeem-referral',
        {
          method: 'POST',
          body: {
            listingId: boostTargetListing.id,
          },
        },
      );
      setRedeemedBoostResult(res);
      setSuccessMsg(
        `5-Day Free Ad Boost activated on "${boostTargetListing.title}"! (${res.boostCreditsRemaining} referral boost credit${res.boostCreditsRemaining === 1 ? '' : 's'} remaining)`,
      );
      await Promise.all([
        loadInventory(inventoryTab),
        loadProfileAndVerifications(),
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not redeem free referral boost right now.',
      );
    } finally {
      setRedeemingReferralBoost(false);
    }
  };

  const handleClaimReferralCode = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = claimReferralInput.trim().toUpperCase();
    if (!cleaned) return;
    setClaimingReferral(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<ClaimReferralCodeResponse>(
        '/v1/me/referrals/claim',
        {
          method: 'POST',
          body: {
            referralCode: cleaned,
          },
        },
      );
      setClaimReferralInput('');
      setSuccessMsg(res.message || `Referral code ${res.referralCode} claimed!`);
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not claim referral code.',
      );
    } finally {
      setClaimingReferral(false);
    }
  };

  const handleCopyInviteLink = async (urlToCopy: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(urlToCopy);
        setCopiedInviteNotice(true);
        window.setTimeout(() => setCopiedInviteNotice(false), 2600);
        return;
      } catch {
        // Fallback notice below
      }
    }
    setSuccessMsg(`Invite link ready to copy: ${urlToCopy}`);
  };

  const handleRequestEmailOtp = async (e: FormEvent) => {
    e.preventDefault();
    setVerifyingEmail(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const challenge = await apiFetch<EmailVerificationRequestResponse>(
        '/v1/verification/email/request',
        {
          method: 'POST',
          body: { email: emailInput.trim() },
        },
      );
      setEmailChallenge(challenge);
      setEmailOtpCode('');
      setSuccessMsg(
        `Sent 6-digit verification OTP to ${challenge.maskedEmail}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not request email verification OTP.',
      );
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleVerifyEmailOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailChallenge) return;
    setVerifyingEmail(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch('/v1/verification/email/verify', {
        method: 'POST',
        body: {
          challengeId: emailChallenge.challengeId,
          code: emailOtpCode.trim(),
        },
      });
      setEmailChallenge(null);
      setEmailOtpCode('');
      setSuccessMsg('Email verified! Trust badge added to your seller profile.');
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Invalid or expired email OTP code.',
      );
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleExportMyData = async () => {
    setExportingData(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const bundle = await apiFetch<Record<string, unknown>>('/v1/me/export', {
        method: 'POST',
      });
      const jsonBlob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(jsonBlob);
      const anchor = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `sellox-dpdp-export-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setSuccessMsg('DPDP 2023 personal data bundle downloaded.');
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to export personal data bundle.',
      );
    } finally {
      setExportingData(false);
    }
  };

  if (!hydrated) {
    return (
      <div style={{ padding: '32px', color: '#475569', fontSize: '15px' }}>
        Loading account dashboard…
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
          Sign in to your Sell-Ox Account &amp; Seller Console
        </h1>
        <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '14.5px' }}>
          Manage your active listings, track views-to-deals conversion analytics, verify trust badges, and connect MCP AI agents.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: '#1E3A8A',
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

  const maxFunnelValue = Math.max(
    1,
    analytics?.views ?? 0,
    analytics?.saves ?? 0,
    analytics?.chats ?? 0,
    analytics?.offers ?? 0,
    analytics?.deals ?? 0,
  );

  const funnelStages = [
    {
      key: 'views',
      label: 'Views',
      count: analytics?.views ?? 0,
      color: '#1E3A8A',
      sub: 'Session-deduplicated impressions',
    },
    {
      key: 'saves',
      label: 'Saves',
      count: analytics?.saves ?? 0,
      color: '#4338CA',
      sub: `${analytics?.conversionRates?.viewToSavePct ?? 0}% of views`,
    },
    {
      key: 'chats',
      label: 'Chats',
      count: analytics?.chats ?? 0,
      color: '#0369A1',
      sub: `${analytics?.conversionRates?.viewToChatPct ?? 0}% of views`,
    },
    {
      key: 'offers',
      label: 'Offers',
      count: analytics?.offers ?? 0,
      color: '#B45309',
      sub: `${analytics?.conversionRates?.chatToOfferPct ?? 0}% of chats`,
    },
    {
      key: 'deals',
      label: 'Deals Closed',
      count: analytics?.deals ?? 0,
      color: '#047857',
      sub: `${analytics?.conversionRates?.offerToDealPct ?? 0}% of offers`,
    },
  ];

  const isEmailVerified =
    verifications.some((v) => v.type === 'EMAIL' && v.status === 'VERIFIED') ||
    profile?.verifications.some((v) => v.type === 'EMAIL' && v.status === 'VERIFIED') ||
    false;

  const referralCode = referrals?.referralCode ?? 'SX-INVITE';
  const referralShareUrl =
    referrals?.shareUrl ?? `https://onwaymarket.in/invite/${referralCode}`;
  const referralShareText =
    referrals?.shareMessage?.en ??
    `Join me on Sell-Ox — India's Map-First & AI-Connected Marketplace! Use my invite link (${referralShareUrl}) or code ${referralCode} to join.`;
  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(referralShareText)}`;

  const monthlyAdsUsed =
    referrals?.monthlyAdsUsed ?? profile?.quotas.activeListingsUsed ?? 0;
  const monthlyAdsLimit =
    referrals?.monthlyAdsLimit ?? profile?.quotas.activeListingsLimit ?? 15;
  const boostCreditsAvailable = referrals?.boostCreditsAvailable ?? 0;
  const boostCreditsTotal = referrals?.boostCreditsTotal ?? 0;
  const boostDurationDays = referrals?.boostDurationDays ?? 5;
  const paidBoostsEnabled = referrals?.paidBoostsEnabled === true;

  const defaultMilestones: readonly ReferralMilestoneDto[] = [
    {
      tier: 1,
      key: 'M1_50_ADS',
      requiredReferrals: 1,
      currentProgress: referrals?.qualifiedReferralsCount ?? 0,
      status:
        (referrals?.qualifiedReferralsCount ?? 0) >= 1
          ? 'UNLOCKED'
          : 'IN_PROGRESS',
      title: {
        en: '1 Friend → 50 Ads / Month',
        ml: '1 സുഹൃത്ത് → മാസം 50 പരസ്യങ്ങൾ',
      },
      description: {
        en: 'Refer 1 phone-verified friend to unlock 50 monthly ad posts.',
        ml: 'ഫോൺ സ്ഥിരീകരിച്ച 1 സുഹൃത്തിനെ ക്ഷണിച്ച് മാസം 50 പരസ്യങ്ങൾ അൺലോക്ക് ചെയ്യൂ.',
      },
      expiresAt: null,
    },
    {
      tier: 2,
      key: 'M2_5_BOOSTS_5D',
      requiredReferrals: 3,
      currentProgress: referrals?.qualifiedReferralsCount ?? 0,
      status:
        (referrals?.qualifiedReferralsCount ?? 0) >= 3
          ? 'UNLOCKED'
          : (referrals?.qualifiedReferralsCount ?? 0) >= 1
            ? 'IN_PROGRESS'
            : 'LOCKED',
      title: {
        en: '3 Friends → 5 × 5-Day Boosts',
        ml: '3 സുഹൃത്തുക്കൾ → 5 സൗജന്യ 5-ദിവസ ബൂസ്റ്റുകൾ',
      },
      description: {
        en: 'Refer next 2 friends (3 total) to unlock 5 Free 5-Day Ad Boosts.',
        ml: 'ആകെ 3 സുഹൃത്തുക്കളെ ക്ഷണിച്ച് 5 സൗജന്യ 5-ദിവസ പരസ്യ ബൂസ്റ്റുകൾ നേടൂ.',
      },
      expiresAt: null,
    },
    {
      tier: 3,
      key: 'M3_PLUS_10_ADS_3M',
      requiredReferrals: 5,
      currentProgress: referrals?.qualifiedReferralsCount ?? 0,
      status:
        (referrals?.qualifiedReferralsCount ?? 0) >= 5
          ? 'UNLOCKED'
          : (referrals?.qualifiedReferralsCount ?? 0) >= 3
            ? 'IN_PROGRESS'
            : 'LOCKED',
      title: {
        en: '5 Friends → +10 Ads / Month for 3 Months',
        ml: '5 സുഹൃത്തുക്കൾ → 3 മാസത്തേക്ക് മാസം +10 അധിക പരസ്യങ്ങൾ',
      },
      description: {
        en: 'Refer 4th & 5th friends (5 total) to reach 60 ads/month for 90 days.',
        ml: 'ആകെ 5 സുഹൃത്തുക്കളെ ക്ഷണിച്ച് 90 ദിവസത്തേക്ക് മാസം 60 പരസ്യങ്ങൾ നേടൂ.',
      },
      expiresAt: referrals?.monthlyAdsBonusExpiresAt ?? null,
    },
  ];
  const milestoneCards =
    referrals?.milestones && referrals.milestones.length === 3
      ? referrals.milestones
      : defaultMilestones;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Hero & Quick Links */}
      <section
        style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '24px 28px',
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
            gap: '16px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: profile?.isProSeller ? '#047857' : '#1E3A8A',
                  color: '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 800,
                }}
              >
                {profile?.quotaTier ?? 'FREE'} TIER
              </span>
              <span style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                Role: {profile?.role ?? session.user.role}
              </span>
              {profile?.phoneMasked && (
                <span style={{ fontSize: '12.5px', color: '#CBD5E1' }}>
                  · {profile.phoneMasked}
                </span>
              )}
            </div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800 }}>
              {profile?.displayName ?? session.user.displayName ?? 'My Account'}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#CBD5E1' }}>
              Monthly Ad Quota: <strong>{monthlyAdsUsed}</strong> / {monthlyAdsLimit} ads/month ·{' '}
              5-Day Boost Credits: <strong>{boostCreditsAvailable}</strong> available · Saved Searches:{' '}
              <strong>{profile?.quotas.savedSearchesUsed ?? 0}</strong> /{' '}
              {profile?.quotas.savedSearchesLimit ?? 25} · MCP Daily Cap:{' '}
              <strong>{(profile?.quotas.mcpDailyCallsLimit ?? 600).toLocaleString('en-IN')}</strong> calls/day
            </p>
          </div>

          <Link
            href="/sell"
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: '#047857',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            + Post New Listing
          </Link>
        </div>

        {/* Quick Links Bar */}
        <nav aria-label="Account Quick Links">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {[
              { href: '/me/saved', label: 'Saved Watchlist', bg: '#1E293B', border: '#334155' },
              { href: '/me/alerts', label: 'Saved Searches & Alerts', bg: '#1E293B', border: '#334155' },
              { href: '/me/ai', label: 'Connect Your AI (MCP & Keys)', bg: '#1E3A8A', border: '#3B82F6' },
              { href: '/inbox/agent-actions', label: 'HITL Agent Action Inbox', bg: '#7C2D12', border: '#F97316' },
              { href: '/assistant', label: 'In-App AI Assistant', bg: '#312E81', border: '#6366F1' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9px',
                  backgroundColor: item.bg,
                  border: `1px solid ${item.border}`,
                  color: '#F8FAFC',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {item.label} →
              </Link>
            ))}
          </div>
        </nav>
      </section>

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

      {successMsg && (
        <div
          role="status"
          style={{
            backgroundColor: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {successMsg}
        </div>
      )}

      {/* Prominent Viral Referral & Free Ad Boosts Dashboard Section */}
      <section
        aria-labelledby="referrals-free-boosts-heading"
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 65%, #065F46 100%)',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '24px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ maxWidth: '620px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                border: '1px solid rgba(110, 231, 183, 0.5)',
                color: '#A7F3D0',
                fontSize: '11.5px',
                fontWeight: 800,
                marginBottom: '8px',
              }}
            >
              🚀 100% Free Community Growth · Zero Paid Boost Fees
            </div>
            <h2
              id="referrals-free-boosts-heading"
              style={{ margin: '0 0 6px', fontSize: '22px', fontWeight: 900 }}
            >
              Refer Friends &amp; Unlock Free Ad Boosts
            </h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#E2E8F0', lineHeight: 1.5 }}>
              Invite friends to Sell-Ox. Every phone-verified friend counts toward{' '}
              <strong>50 ads/month</strong>, <strong>5 Free 5-Day Ad Boosts</strong>, and{' '}
              <strong>+10 bonus ads/month (60/mo) for 3 months</strong>!
            </p>
          </div>

          {/* Live Quota & Boost Credits Pill Cards */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                minWidth: '150px',
              }}
            >
              <div style={{ fontSize: '11px', color: '#93C5FD', fontWeight: 700 }}>
                MONTHLY AD QUOTA
              </div>
              <div style={{ fontSize: '18px', fontWeight: 900, marginTop: '2px' }}>
                {monthlyAdsUsed} / {monthlyAdsLimit}{' '}
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#CBD5E1' }}>
                  ads/month
                </span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                minWidth: '150px',
              }}
            >
              <div style={{ fontSize: '11px', color: '#FDE68A', fontWeight: 700 }}>
                {boostDurationDays}-DAY BOOST CREDITS
              </div>
              <div style={{ fontSize: '18px', fontWeight: 900, marginTop: '2px', color: '#FEF3C7' }}>
                {boostCreditsAvailable} available
              </div>
            </div>
          </div>
        </div>

        {/* Invite Code + Share URL + Copy & WhatsApp Buttons */}
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            borderRadius: '12px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12px', color: '#CBD5E1', fontWeight: 700 }}>
                Your Code:
              </span>
              <code
                style={{
                  padding: '3px 9px',
                  borderRadius: '6px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #475569',
                  color: '#F8FAFC',
                  fontSize: '14px',
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                }}
              >
                {referralCode}
              </code>
              {referrals && (
                <span style={{ fontSize: '12px', color: '#A7F3D0', fontWeight: 700 }}>
                  · {referrals.qualifiedReferralsCount} verified
                  {referrals.pendingReferralsCount > 0
                    ? ` (${referrals.pendingReferralsCount} pending)`
                    : ''}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                color: '#93C5FD',
                wordBreak: 'break-all',
              }}
            >
              {referralShareUrl}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => void handleCopyInviteLink(referralShareUrl)}
              style={{
                padding: '9px 15px',
                borderRadius: '9px',
                border: '1px solid #93C5FD',
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {copiedInviteNotice ? '✓ Invite Link Copied!' : 'Copy Link'}
            </button>

            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '9px 16px',
                borderRadius: '9px',
                backgroundColor: '#10B981',
                color: '#052E16',
                fontSize: '13px',
                fontWeight: 900,
                textDecoration: 'none',
              }}
            >
              Share on WhatsApp
            </a>
          </div>
        </div>

        {/* 3 Milestone Progress Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
          }}
        >
          {milestoneCards.map((m) => {
            const isUnlocked = m.status === 'UNLOCKED';
            const isInProgress = m.status === 'IN_PROGRESS';
            const statusLabel = isUnlocked
              ? 'UNLOCKED'
              : isInProgress
                ? 'IN PROGRESS'
                : 'LOCKED';
            const badgeBg = isUnlocked
              ? '#10B981'
              : isInProgress
                ? '#F59E0B'
                : '#475569';
            const badgeFg = isUnlocked
              ? '#052E16'
              : isInProgress
                ? '#451A03'
                : '#F8FAFC';

            return (
              <div
                key={m.key}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  borderRadius: '12px',
                  padding: '15px 16px',
                  border: isUnlocked
                    ? '2px solid #10B981'
                    : isInProgress
                      ? '2px solid #F59E0B'
                      : '1px solid #CBD5E1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: badgeBg,
                      color: badgeFg,
                      fontSize: '10.5px',
                      fontWeight: 900,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {statusLabel}
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: '#475569' }}>
                    {Math.min(m.currentProgress, m.requiredReferrals)} / {m.requiredReferrals}{' '}
                    {m.requiredReferrals === 1 ? 'Friend' : 'Friends'}
                  </span>
                </div>

                <strong style={{ fontSize: '15px', fontWeight: 900, color: '#0F172A' }}>
                  {m.title.en}
                </strong>
                <span style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.45 }}>
                  {m.description.en}
                </span>
              </div>
            );
          })}
        </div>

        {/* Optional Claim Code Bar when canClaimCode === true */}
        {referrals?.canClaimCode && referrals.referredByCode === null && (
          <form
            onSubmit={(e) => void handleClaimReferralCode(e)}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              borderRadius: '12px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <label
              htmlFor="claim-referral-code-input"
              style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}
            >
              Were you invited by a friend? Enter their code:
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                id="claim-referral-code-input"
                type="text"
                maxLength={24}
                placeholder="SX-XXXXXX"
                value={claimReferralInput}
                onChange={(e) => setClaimReferralInput(e.target.value.toUpperCase())}
                disabled={claimingReferral}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  width: '150px',
                }}
              />
              <button
                type="submit"
                disabled={claimingReferral || claimReferralInput.trim().length < 4}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor:
                    claimingReferral || claimReferralInput.trim().length < 4
                      ? '#64748B'
                      : '#F59E0B',
                  color: '#0F172A',
                  fontSize: '13px',
                  fontWeight: 900,
                  cursor:
                    claimingReferral || claimReferralInput.trim().length < 4
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {claimingReferral ? 'Claiming…' : 'Claim Invite Code'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Profile Edit + Verification & DPDP Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
        }}
      >
        {/* Profile Summary & Edit */}
        <section
          aria-labelledby="profile-edit-heading"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <h2
            id="profile-edit-heading"
            style={{ margin: '0 0 14px', fontSize: '18px', fontWeight: 800 }}
          >
            Profile Summary &amp; Preferences
          </h2>
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
              Display Name
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                style={{
                  padding: '9px 11px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '14px',
                }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
              Preferred Language
              <select
                value={languageInput}
                onChange={(e) => setLanguageInput(e.target.value as Language)}
                style={{
                  padding: '9px 11px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '14px',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <option value="en">English (en)</option>
                <option value="ml">മലയാളം / Malayalam (ml)</option>
              </select>
            </label>

            <div style={{ fontSize: '12.5px', color: '#64748B' }}>
              Default Privacy Precision:{' '}
              <strong>{profile?.preferences.defaultLocationPrecision ?? 'APPROXIMATE'}</strong> (250–600m fuzzed neighbourhood pin)
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
              <button
                type="submit"
                disabled={savingProfile}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#1E3A8A',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: savingProfile ? 'not-allowed' : 'pointer',
                }}
              >
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>

              <button
                type="button"
                disabled={exportingData}
                onClick={() => void handleExportMyData()}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#F8FAFC',
                  color: '#0F172A',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: exportingData ? 'not-allowed' : 'pointer',
                }}
              >
                {exportingData ? 'Preparing JSON…' : 'Export My Data (DPDP JSON)'}
              </button>
            </div>
          </form>
        </section>

        {/* Verification Centre */}
        <section
          aria-labelledby="verification-centre-heading"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <h2
            id="verification-centre-heading"
            style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}
          >
            Verification Centre
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(['PHONE', 'EMAIL', 'GOVT_ID'] as const).map((vType) => {
              const record =
                verifications.find((v) => v.type === vType) ??
                profile?.verifications.find((v) => v.type === vType);
              const verified = record?.status === 'VERIFIED';
              return (
                <div
                  key={vType}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: `1px solid ${verified ? '#6EE7B7' : '#CBD5E1'}`,
                    backgroundColor: verified ? '#ECFDF5' : '#F8FAFC',
                    fontSize: '12.5px',
                  }}
                >
                  <strong style={{ color: verified ? '#047857' : '#334155', display: 'block' }}>
                    {vType.replace('_', ' ')}: {record?.status ?? 'UNVERIFIED'}
                  </strong>
                  {'maskedTarget' in (record ?? {}) &&
                    (record as VerificationRecordDto).maskedTarget && (
                      <span style={{ color: '#64748B', fontSize: '11.5px' }}>
                        {(record as VerificationRecordDto).maskedTarget}
                      </span>
                    )}
                </div>
              );
            })}
          </div>

          {!isEmailVerified ? (
            !emailChallenge ? (
              <form
                onSubmit={(e) => void handleRequestEmailOtp(e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: '#F8FAFC',
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
                  Verify Email via 6-Digit OTP
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    style={{
                      flex: 1,
                      minWidth: '180px',
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '13.5px',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={verifyingEmail}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#047857',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: verifyingEmail ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {verifyingEmail ? 'Sending…' : 'Send Email OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => void handleVerifyEmailOtp(e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: '#EFF6FF',
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #93C5FD',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#1E3A8A' }}>
                  Enter 6-digit code sent to {emailChallenge.maskedEmail}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={emailOtpCode}
                    onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    style={{
                      width: '130px',
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid #93C5FD',
                      fontSize: '15px',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={verifyingEmail || emailOtpCode.length !== 6}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#1E3A8A',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: verifyingEmail ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {verifyingEmail ? 'Verifying…' : 'Verify Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailChallenge(null)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Change Email
                  </button>
                </div>
              </form>
            )
          ) : (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#ECFDF5',
                border: '1px solid #6EE7B7',
                color: '#065F46',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Your email badge is verified and displayed on your public seller cards.
            </div>
          )}
        </section>
      </div>

      {/* Seller Funnel Analytics */}
      <section
        aria-labelledby="funnel-analytics-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px 24px',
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
              id="funnel-analytics-heading"
              style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}
            >
              Seller Conversion Funnel Analytics
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748B' }}>
              Views → Saves → Chats → Offers → Completed Deals over the selected window.
            </p>
          </div>

          <div
            role="group"
            aria-label="Analytics time window"
            style={{
              display: 'inline-flex',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              overflow: 'hidden',
            }}
          >
            {ANALYTICS_WINDOWS.map((win) => {
              const active = analyticsWindow === win;
              return (
                <button
                  key={win}
                  type="button"
                  disabled={loadingAnalytics}
                  onClick={() => setAnalyticsWindow(win)}
                  style={{
                    padding: '7px 14px',
                    border: 'none',
                    borderRight: win !== '90d' ? '1px solid #CBD5E1' : 'none',
                    backgroundColor: active ? '#1E3A8A' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: loadingAnalytics ? 'not-allowed' : 'pointer',
                  }}
                >
                  Last {win}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {funnelStages.map((stage) => {
            const widthPct =
              stage.count === 0
                ? 2
                : Math.max(4, Math.round((stage.count / maxFunnelValue) * 100));
            return (
              <div
                key={stage.key}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '150px 1fr 90px',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div>
                  <strong style={{ fontSize: '14px', color: '#0F172A', display: 'block' }}>
                    {stage.label}
                  </strong>
                  <span style={{ fontSize: '11.5px', color: '#64748B' }}>{stage.sub}</span>
                </div>

                <div
                  style={{
                    height: '22px',
                    backgroundColor: '#F1F5F9',
                    borderRadius: '999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${widthPct}%`,
                      height: '100%',
                      backgroundColor: stage.color,
                      borderRadius: '999px',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>

                <div style={{ textAlign: 'right', fontWeight: 800, fontSize: '16px', color: '#0F172A' }}>
                  {stage.count.toLocaleString('en-IN')}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Boost Drawer / Modal (Free 5-Day Referral Boost by default; Paid Boost behind referrals?.paidBoostsEnabled === true) */}
      {boostTargetListing && (
        <section
          aria-labelledby="boost-checkout-heading"
          style={{
            backgroundColor: paidBoostsEnabled ? '#FFFBEB' : '#ECFDF5',
            border: paidBoostsEnabled ? '2px solid #F59E0B' : '2px solid #10B981',
            borderRadius: '16px',
            padding: '22px 24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <h2
              id="boost-checkout-heading"
              style={{
                margin: 0,
                fontSize: '18px',
                fontWeight: 800,
                color: paidBoostsEnabled ? '#78350F' : '#065F46',
              }}
            >
              {paidBoostsEnabled
                ? `Promote Listing: ${boostTargetListing.title}`
                : `Free ${boostDurationDays}-Day Referral Ad Boost: ${boostTargetListing.title}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setBoostTargetListing(null);
                setBoostCheckoutResult(null);
                setRedeemedBoostResult(null);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: paidBoostsEnabled ? '1px solid #FCD34D' : '1px solid #6EE7B7',
                backgroundColor: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>

          {paidBoostsEnabled ? (
            <>
              <form
                onSubmit={(e) => void handleBoostCheckout(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {(boostPlans.length > 0
                    ? boostPlans
                    : ([
                        {
                          plan: 'BOOST_3D',
                          name: { en: '3-Day Neighbourhood Boost' },
                          description: { en: 'Priority placement in local search for 3 days' },
                          durationDays: 3,
                          priceInr: 149,
                          currency: 'INR',
                          features: ['3x local visibility', 'Promoted badge'],
                          recommended: false,
                        },
                        {
                          plan: 'BOOST_7D',
                          name: { en: '7-Day Spotlight Boost' },
                          description: { en: 'Featured across city & mode feeds for 7 days' },
                          durationDays: 7,
                          priceInr: 299,
                          currency: 'INR',
                          features: ['7-day top feed boost', 'Map pin highlight'],
                          recommended: true,
                        },
                        {
                          plan: 'TOP_7D',
                          name: { en: '7-Day Top Slot Pro' },
                          description: { en: 'Maximum corridor-wide priority for 7 days' },
                          durationDays: 7,
                          priceInr: 499,
                          currency: 'INR',
                          features: ['Top slot priority', 'Instant price-drop highlight'],
                          recommended: false,
                        },
                      ] as BoostPlanDto[])
                  ).map((p) => {
                    const selected = selectedBoostPlan === p.plan;
                    return (
                      <label
                        key={p.plan}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          padding: '14px',
                          borderRadius: '12px',
                          border: selected ? '2px solid #B45309' : '1px solid #FCD34D',
                          backgroundColor: '#FFFFFF',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontWeight: 800, fontSize: '14.5px', color: '#0F172A' }}>
                            <input
                              type="radio"
                              name="boostPlan"
                              value={p.plan}
                              checked={selected}
                              onChange={() => setSelectedBoostPlan(p.plan)}
                              style={{ marginRight: '8px' }}
                            />
                            {p.name.en}
                          </span>
                          <strong style={{ color: '#B45309', fontSize: '16px' }}>
                            {formatInr(p.priceInr)}
                          </strong>
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#475569' }}>
                          {p.description.en} ({p.durationDays} days)
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '13px', fontWeight: 700 }}>
                    Payment Gateway:{' '}
                    <select
                      value={boostProvider}
                      onChange={(e) => setBoostProvider(e.target.value as PaymentProvider)}
                      style={{
                        marginLeft: '6px',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        fontSize: '13px',
                      }}
                    >
                      <option value="RAZORPAY">Razorpay (UPI / Cards)</option>
                      <option value="STRIPE">Stripe</option>
                      <option value="MANUAL_TEST">Sandbox Manual Test</option>
                    </select>
                  </label>

                  <button
                    type="submit"
                    disabled={checkingOutBoost}
                    style={{
                      padding: '9px 18px',
                      borderRadius: '9px',
                      border: 'none',
                      backgroundColor: '#B45309',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 800,
                      cursor: checkingOutBoost ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {checkingOutBoost ? 'Creating Order…' : 'Proceed to Boost Checkout'}
                  </button>
                </div>
              </form>

              {boostCheckoutResult && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #6EE7B7',
                    fontSize: '13px',
                    color: '#065F46',
                  }}
                >
                  <strong>Order Created:</strong> {boostCheckoutResult.providerOrderId} · Plan:{' '}
                  {boostCheckoutResult.plan} · Amount: {formatInr(boostCheckoutResult.amountInr)} ·
                  Status: {boostCheckoutResult.status}
                  {boostCheckoutResult.checkoutUrl && (
                    <>
                      {' '}
                      ·{' '}
                      <a
                        href={boostCheckoutResult.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#047857', fontWeight: 800 }}
                      >
                        Complete Payment →
                      </a>
                    </>
                  )}
                </div>
              )}
            </>
          ) : boostCreditsAvailable > 0 ? (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #6EE7B7',
                borderRadius: '14px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <strong style={{ fontSize: '16px', fontWeight: 900, color: '#0F172A' }}>
                    {boostDurationDays}-Day Neighbourhood &amp; Map Spotlight Boost
                  </strong>
                  <div style={{ fontSize: '13px', color: '#047857', fontWeight: 700, marginTop: '3px' }}>
                    Uses 1 referral boost credit · {boostCreditsAvailable} of{' '}
                    {Math.max(boostCreditsTotal, boostCreditsAvailable)} remaining · ₹0 Free
                  </div>
                </div>

                <span
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #10B981',
                    color: '#065F46',
                    fontSize: '13px',
                    fontWeight: 900,
                  }}
                >
                  ₹0 Free
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={redeemingReferralBoost}
                  onClick={() => void handleRedeemReferralBoost()}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: redeemingReferralBoost ? '#94A3B8' : '#047857',
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: redeemingReferralBoost ? 'not-allowed' : 'pointer',
                  }}
                >
                  {redeemingReferralBoost
                    ? 'Activating Free Boost…'
                    : 'Activate 5-Day Free Ad Boost'}
                </button>
              </div>

              {redeemedBoostResult && (
                <div
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #6EE7B7',
                    fontSize: '13px',
                    color: '#065F46',
                    fontWeight: 700,
                  }}
                >
                  ✓ Boost active until{' '}
                  {new Date(redeemedBoostResult.endsAt).toLocaleDateString('en-IN')} ·{' '}
                  {redeemedBoostResult.boostCreditsRemaining} referral boost credit
                  {redeemedBoostResult.boostCreditsRemaining === 1 ? '' : 's'} remaining.
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #6EE7B7',
                borderRadius: '14px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div>
                <strong style={{ fontSize: '16px', fontWeight: 900, color: '#0F172A', display: 'block' }}>
                  Refer 3 friends to unlock 5 Free 5-Day Ad Boosts!
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                  Paid boosting is currently <strong>100% free via community referrals</strong> (₹0
                  fees). Share your personal invite link below — once 3 friends verify their phone on
                  Sell-Ox, 5 free 5-day spotlight boosts unlock automatically on your account!
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                }}
              >
                <div style={{ fontSize: '13px', color: '#0F172A', wordBreak: 'break-all' }}>
                  <strong>{referralCode}</strong> · {referralShareUrl}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => void handleCopyInviteLink(referralShareUrl)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #1E3A8A',
                      backgroundColor: '#EFF6FF',
                      color: '#1E3A8A',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedInviteNotice ? '✓ Invite Link Copied!' : 'Copy Invite Link'}
                  </button>

                  <a
                    href={whatsappShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      backgroundColor: '#047857',
                      color: '#FFFFFF',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      textDecoration: 'none',
                    }}
                  >
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* My Listings Inventory */}
      <section
        aria-labelledby="inventory-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px 24px',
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
          <h2 id="inventory-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}>
            My Listings Inventory
          </h2>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {INVENTORY_TABS.map((tab) => {
              const active = inventoryTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInventoryTab(tab)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: active ? '1px solid #1E3A8A' : '1px solid #CBD5E1',
                    backgroundColor: active ? '#1E3A8A' : '#F8FAFC',
                    color: active ? '#FFFFFF' : '#334155',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {loadingListings ? (
          <div style={{ padding: '28px', textAlign: 'center', color: '#475569' }}>
            Loading {inventoryTab.toLowerCase()} listings…
          </div>
        ) : listings.length === 0 ? (
          <div
            style={{
              padding: '28px',
              textAlign: 'center',
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              color: '#475569',
              fontSize: '14px',
            }}
          >
            No listings with status <strong>{inventoryTab}</strong>.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {listings.map((item) => {
              const theme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const isBusy = busyListingId === item.id;
              return (
                <article
                  key={item.id}
                  style={{
                    border: '1px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minWidth: '250px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '2px 9px',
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
                      <code style={{ fontSize: '12px', color: '#475569' }}>{item.publicCode}</code>
                      {item.isPromoted && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            fontSize: '11px',
                            fontWeight: 800,
                          }}
                        >
                          BOOSTED ({item.boostPlan ?? 'ACTIVE'})
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/listing/${item.id}`}
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: '#0F172A',
                        textDecoration: 'none',
                      }}
                    >
                      {item.title}
                    </Link>

                    <div style={{ fontSize: '13.5px', color: '#334155' }}>
                      <strong>{item.price.formatted}</strong> · {item.localityName}, {item.district}
                    </div>

                    {item.sellerStats && (
                      <div style={{ fontSize: '12px', color: '#64748B' }}>
                        Views: <strong>{item.sellerStats.views}</strong> · Saves:{' '}
                        <strong>{item.sellerStats.saves}</strong> · Chats:{' '}
                        <strong>{item.sellerStats.chats}</strong> · Pending Offers:{' '}
                        <strong>{item.sellerStats.pendingOffers}</strong>
                        {item.sellerStats.priceHint && ` · ${item.sellerStats.priceHint}`}
                      </div>
                    )}
                  </div>

                  {/* 1-Click Lifecycle & Boost Actions */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {item.status === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleListingLifecycle(item, 'publish')}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#047857',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Publish
                      </button>
                    )}

                    {item.status === 'ACTIVE' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setBoostTargetListing(item);
                            setBoostCheckoutResult(null);
                            setRedeemedBoostResult(null);
                          }}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: paidBoostsEnabled
                              ? '1px solid #F59E0B'
                              : '1px solid #10B981',
                            backgroundColor: paidBoostsEnabled ? '#FFFBEB' : '#ECFDF5',
                            color: paidBoostsEnabled ? '#92400E' : '#065F46',
                            fontSize: '12.5px',
                            fontWeight: 800,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          Boost
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleListingLifecycle(item, 'pause')}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#F8FAFC',
                            color: '#334155',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          Pause
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleListingLifecycle(item, 'renew')}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid #93C5FD',
                            backgroundColor: '#EFF6FF',
                            color: '#1E3A8A',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          Renew
                        </button>
                      </>
                    )}

                    {(item.status === 'PAUSED' || item.status === 'EXPIRED') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleListingLifecycle(item, 'renew')}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#1E3A8A',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {item.status === 'PAUSED' ? 'Resume' : 'Renew'}
                      </button>
                    )}

                    {(item.status === 'ACTIVE' || item.status === 'PAUSED') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleListingLifecycle(item, 'mark-sold')}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: '1px solid #10B981',
                          backgroundColor: '#ECFDF5',
                          color: '#065F46',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Mark Sold
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
