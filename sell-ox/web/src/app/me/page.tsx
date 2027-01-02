'use client';

import type {
  BoostCheckoutResponse,
  BoostPlan,
  BoostPlanDto,
  BoostPlansListResponse,
  ClaimReferralCodeResponse,
  EmailVerificationRequestResponse,
  GovtIdDocumentType,
  GovtIdVerificationStatusDto,
  Language,
  ListingCardDto,
  ListingStatus,
  MeReferralsDashboardDto,
  ModerationAppealDto,
  PaymentProvider,
  RedeemReferralBoostResponse,
  ReferralMilestoneDto,
  SellerAnalyticsWindow,
  SellerFunnelAnalyticsDto,
  SellerStatsSummaryDto,
  SoldChannel,
  UserMeDto,
  VerificationRecordDto,
  VerificationStatus,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useT, useWebLocale } from '../../components/LocaleProvider';
import { SxIcon } from '../../components/SxIcon';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  fetchMyAppeals,
  formatInr,
  readWebSession,
  submitModerationAppeal,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';
import {
  GovtIdHeader,
  GovtIdPicker,
  LiveRewards,
  MeOverview,
  MilestoneBody,
  MyListingsSummary,
  ReferralHero,
  TrustScoreCard,
  VerificationStep,
} from './_components/MobileMe';

interface ExtendedUserMe extends UserMeDto {
  readonly quotas: UserMeDto['quotas'] & {
    readonly mcpDailyCallsLimit?: number;
  };
}

interface MeListingItem extends ListingCardDto {
  readonly moderationActionId?: string | null;
  readonly sellerStats?: {
    readonly views: number;
    readonly saves: number;
    readonly chats: number;
    readonly pendingOffers: number;
    readonly priceHint?: string | null;
  };
}

interface PhoneVerificationRequestResponse {
  readonly challengeId: string;
  readonly expiresAt: string;
  readonly resendAfterSec: number;
  readonly maskedPhone: string;
}

interface DealerVerificationStatusDto {
  readonly id: string | null;
  readonly type: 'DEALER_GST';
  readonly status: VerificationStatus | null;
  readonly maskedTarget: string | null;
  readonly rejectedReason: string | null;
  readonly verifiedAt: string | null;
  readonly businessName: string | null;
  readonly reraNumber: string | null;
}

const INDIAN_GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function resolveSafeKycReturnUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const origin = window.location.origin;
      const parsed = new URL(origin);
      const host = parsed.hostname.toLowerCase();
      if (
        (parsed.protocol === 'http:' && host === 'localhost') ||
        (parsed.protocol === 'https:' &&
          (host === 'onwaymarket.in' || host === 'www.onwaymarket.in') &&
          parsed.port === '')
      ) {
        return `${origin}/me?kyc=callback`;
      }
    } catch {
      // Fallback below
    }
  }
  return 'https://onwaymarket.in/me?kyc=callback';
}

type InventoryTab = 'ACTIVE' | 'RESERVED' | 'DRAFT' | 'PAUSED' | 'SOLD' | 'EXPIRED';

const INVENTORY_TABS: readonly InventoryTab[] = [
  'ACTIVE',
  'RESERVED',
  'DRAFT',
  'PAUSED',
  'SOLD',
  'EXPIRED',
];

const ANALYTICS_WINDOWS: readonly SellerAnalyticsWindow[] = ['7d', '30d', '90d'];

function resolveListingThumbnailUrl(item: MeListingItem): string | null {
  return (
    item.thumbnail?.variants?.thumb320 ??
    item.thumbnail?.variants?.card720 ??
    item.thumbnail?.variants?.full1440 ??
    null
  );
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function daysUntilExpiry(expiresAt: string | null | undefined): number | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function InventoryListingThumbnail({
  item,
  modeLabel,
}: {
  readonly item: MeListingItem;
  readonly modeLabel: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = resolveListingThumbnailUrl(item);

  if (!url || failed) {
    return (
      <div
        aria-hidden="true"
        className="sx-account-thumb"
        style={{
          width: '88px',
          height: '72px',
          minWidth: '88px',
          borderRadius: '10px',
          backgroundColor: 'var(--sx-surface-elevated)',
          border: '1px solid var(--sx-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--sx-ink-muted)',
          fontSize: '11px',
          fontWeight: 700,
          textAlign: 'center',
          padding: '4px',
        }}
      >
        <span className="sx-desktop-only">{modeLabel}</span>
        <span className="sx-account-only">
          <SxIcon name="image" size={26} />
        </span>
      </div>
    );
  }

  return (
    <div
      className="sx-account-thumb"
      style={{
        width: '88px',
        height: '72px',
        minWidth: '88px',
        borderRadius: '10px',
        overflow: 'hidden',
        backgroundColor: 'var(--sx-surface-elevated)',
        border: '1px solid var(--sx-border-subtle)',
      }}
    >
      <img
        src={url}
        alt={item.title}
        onError={() => setFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );
}

export default function AccountDashboardPage() {
  const t = useT();
  const { locale } = useWebLocale();
  const [mobileSheet, setMobileSheet] = useState<'edit' | 'phone' | 'email' | 'dealer' | null>(
    null,
  );
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [profile, setProfile] = useState<ExtendedUserMe | null>(null);
  const [sellerStats, setSellerStats] = useState<SellerStatsSummaryDto | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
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

  // Mark Sold modal state
  const [markSoldTarget, setMarkSoldTarget] = useState<MeListingItem | null>(null);
  const [markSoldChannel, setMarkSoldChannel] = useState<SoldChannel>('SELLOX_CHAT');
  const [markSoldPriceInput, setMarkSoldPriceInput] = useState('');
  const [submittingMarkSold, setSubmittingMarkSold] = useState(false);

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
  const [copiedCodeNotice, setCopiedCodeNotice] = useState(false);

  const [verifications, setVerifications] = useState<VerificationRecordDto[]>([]);

  // 1. Phone Link / OTP state
  const [phoneInput, setPhoneInput] = useState('+91');
  const [phoneChallenge, setPhoneChallenge] =
    useState<PhoneVerificationRequestResponse | null>(null);
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [verifyingPhone, setVerifyingPhone] = useState(false);

  // 2. Email OTP state
  const [emailInput, setEmailInput] = useState('');
  const [emailChallenge, setEmailChallenge] = useState<EmailVerificationRequestResponse | null>(null);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  // 3. Govt ID / DigiLocker KYC state
  const [govtIdStatus, setGovtIdStatus] = useState<GovtIdVerificationStatusDto | null>(null);
  const [govtIdDocType, setGovtIdDocType] = useState<GovtIdDocumentType>('DIGILOCKER');
  const [initiatingGovtId, setInitiatingGovtId] = useState(false);

  // 4. Dealer GST / RERA state
  const [dealerStatus, setDealerStatus] = useState<DealerVerificationStatusDto | null>(null);
  const [dealerBusinessName, setDealerBusinessName] = useState('');
  const [dealerGstin, setDealerGstin] = useState('');
  const [dealerReraNumber, setDealerReraNumber] = useState('');
  const [submittingDealer, setSubmittingDealer] = useState(false);
  const [showDealerResubmitForm, setShowDealerResubmitForm] = useState(false);

  const [exportingData, setExportingData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Moderation & Appeals state
  const [appeals, setAppeals] = useState<ModerationAppealDto[]>([]);
  const [flaggedListings, setFlaggedListings] = useState<MeListingItem[]>([]);
  const [loadingAppeals, setLoadingAppeals] = useState(false);
  const [openAppealListingId, setOpenAppealListingId] = useState<string | null>(null);
  const [appealReasonByListing, setAppealReasonByListing] = useState<Record<string, string>>({});
  const [appealActionIdByListing, setAppealActionIdByListing] = useState<Record<string, string>>({});
  const [submittingAppealId, setSubmittingAppealId] = useState<string | null>(null);
  const [appealFeedback, setAppealFeedback] = useState<{
    readonly type: 'success' | 'error';
    readonly text: string;
  } | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const loadProfileAndVerifications = useCallback(async () => {
    try {
      const [meData, verifData, referralsRes, plansRes, govtIdRes, dealerRes, statsRes] =
        await Promise.all([
          apiFetch<ExtendedUserMe>('/v1/me'),
          apiFetch<VerificationRecordDto[]>('/v1/me/verifications'),
          apiFetch<MeReferralsDashboardDto>('/v1/me/referrals').catch(() => null),
          apiFetch<BoostPlansListResponse>('/v1/boosts/plans', { auth: false }).catch(
            () => null,
          ),
          apiFetch<GovtIdVerificationStatusDto>('/v1/verification/govt-id/status').catch(
            () => null,
          ),
          apiFetch<DealerVerificationStatusDto>('/v1/verification/dealer/status').catch(
            () => null,
          ),
          apiFetch<SellerStatsSummaryDto>('/v1/me/stats').catch(() => null),
        ]);
      setProfile(meData);
      setAvatarFailed(false);
      if (statsRes) {
        setSellerStats(statsRes);
      }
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
      setGovtIdStatus(govtIdRes);
      if (dealerRes) {
        setDealerStatus(dealerRes);
        if (dealerRes.businessName) {
          setDealerBusinessName(dealerRes.businessName);
        }
        if (dealerRes.reraNumber) {
          setDealerReraNumber(dealerRes.reraNumber);
        }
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

  const loadModerationAndAppeals = useCallback(async () => {
    setLoadingAppeals(true);
    try {
      const [appealsRes, pendingReviewRes, removedRes, rejectedRes] =
        await Promise.all([
          fetchMyAppeals().catch(() => [] as ModerationAppealDto[]),
          apiFetch<MeListingItem[]>('/v1/me/listings', {
            query: { status: 'PENDING_REVIEW', limit: 25 },
          }).catch(() => [] as MeListingItem[]),
          apiFetch<MeListingItem[]>('/v1/me/listings', {
            query: { status: 'REMOVED', limit: 25 },
          }).catch(() => [] as MeListingItem[]),
          apiFetch<MeListingItem[]>('/v1/me/listings', {
            query: { status: 'REJECTED', limit: 25 },
          }).catch(() => [] as MeListingItem[]),
        ]);
      setAppeals(Array.isArray(appealsRes) ? appealsRes : []);
      const combined = [
        ...(Array.isArray(pendingReviewRes) ? pendingReviewRes : []),
        ...(Array.isArray(removedRes) ? removedRes : []),
        ...(Array.isArray(rejectedRes) ? rejectedRes : []),
      ];
      const seen = new Set<string>();
      const uniqueFlagged = combined.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      setFlaggedListings(uniqueFlagged);
    } finally {
      setLoadingAppeals(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadProfileAndVerifications();
      void loadModerationAndAppeals();
    }
  }, [session, loadProfileAndVerifications, loadModerationAndAppeals]);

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
      setMobileSheet(null);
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

  const handleConfirmMarkSold = async (e: FormEvent) => {
    e.preventDefault();
    if (!markSoldTarget) return;
    setSubmittingMarkSold(true);
    setBusyListingId(markSoldTarget.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const rawPrice = markSoldPriceInput.trim();
      const parsedPrice = rawPrice.length > 0 ? Number(rawPrice) : undefined;
      if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
        setErrorMsg('Please enter a valid final sold price in ₹.');
        return;
      }
      await apiFetch(`/v1/listings/${markSoldTarget.id}/mark-sold`, {
        method: 'POST',
        body: {
          channel: markSoldChannel,
          ...(parsedPrice !== undefined ? { soldPriceInr: Math.round(parsedPrice) } : {}),
        },
      });
      setSuccessMsg(`Listing "${markSoldTarget.title}" marked as SOLD.`);
      setMarkSoldTarget(null);
      setMarkSoldPriceInput('');
      await Promise.all([
        loadInventory(inventoryTab),
        loadProfileAndVerifications(),
        loadAnalytics(analyticsWindow),
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not mark listing as sold.',
      );
    } finally {
      setSubmittingMarkSold(false);
      setBusyListingId(null);
    }
  };

  const handleReserveOrRelease = async (item: MeListingItem) => {
    const isReserved = item.status === 'RESERVED';
    const nextStatus = isReserved ? 'ACTIVE' : 'RESERVED';
    setBusyListingId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/listings/${item.id}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setSuccessMsg(
        isReserved
          ? `Released reservation on "${item.title}". Listing is now ACTIVE.`
          : `Reserved "${item.title}" for buyer hold.`,
      );
      await Promise.all([
        loadInventory(inventoryTab),
        loadProfileAndVerifications(),
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : `Could not ${isReserved ? 'release' : 'reserve'} listing.`,
      );
    } finally {
      setBusyListingId(null);
    }
  };

  const handleDeleteListing = async (item: MeListingItem) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Permanently delete "${item.title}"? This action cannot be undone.`)
    ) {
      return;
    }
    setBusyListingId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/listings/${item.id}`, { method: 'DELETE' });
      setListings((prev) => prev.filter((l) => l.id !== item.id));
      setSuccessMsg(`Deleted listing "${item.title}".`);
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not delete listing.',
      );
    } finally {
      setBusyListingId(null);
    }
  };

  const handleCopyReferralCode = async (codeToCopy: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(codeToCopy);
        setCopiedCodeNotice(true);
        window.setTimeout(() => setCopiedCodeNotice(false), 2400);
        return;
      } catch {
        // Fallback below
      }
    }
    setSuccessMsg(`Referral code ready to copy: ${codeToCopy}`);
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

  const handleRequestPhoneOtp = async (e: FormEvent) => {
    e.preventDefault();
    const raw = phoneInput.replace(/[\s-]/g, '');
    const normalized = /^\d{10}$/.test(raw) ? `+91${raw}` : raw;
    if (!/^\+[1-9]\d{9,14}$/.test(normalized)) {
      setErrorMsg('Enter a valid phone number in E.164 format (e.g. +919876543210).');
      return;
    }
    setVerifyingPhone(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const challenge = await apiFetch<PhoneVerificationRequestResponse>(
        '/v1/verification/phone/request',
        {
          method: 'POST',
          body: { phone: normalized },
        },
      );
      setPhoneChallenge(challenge);
      setPhoneOtpCode('');
      setSuccessMsg(`Sent 6-digit SMS OTP to ${challenge.maskedPhone}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not request phone verification OTP.',
      );
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!phoneChallenge) return;
    setVerifyingPhone(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch<VerificationRecordDto>('/v1/verification/phone/verify', {
        method: 'POST',
        body: {
          challengeId: phoneChallenge.challengeId,
          otp: phoneOtpCode.trim(),
        },
      });
      setPhoneChallenge(null);
      setPhoneOtpCode('');
      const currentSession = readWebSession();
      if (currentSession) {
        writeWebSession({
          ...currentSession,
          user: {
            ...currentSession.user,
            phoneVerified: true,
          },
        });
      }
      setMobileSheet(null);
      setSuccessMsg('Phone number verified and linked to your Sell-Ox account!');
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Invalid or expired phone OTP code.',
      );
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handleInitGovtIdKyc = async () => {
    setInitiatingGovtId(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<GovtIdVerificationStatusDto>(
        '/v1/verification/govt-id/init',
        {
          method: 'POST',
          body: {
            documentType: govtIdDocType,
            redirectReturnUrl: resolveSafeKycReturnUrl(),
            consentGranted: true,
          },
        },
      );
      setGovtIdStatus(res);
      if (res.providerSessionUrl) {
        if (typeof window !== 'undefined') {
          window.open(res.providerSessionUrl, '_blank', 'noopener,noreferrer');
        }
        setSuccessMsg(
          'DigiLocker verification session opened in a new tab. Complete KYC there to receive your verified badge.',
        );
      } else {
        setSuccessMsg(
          'Govt ID verification request submitted for manual review. You will be notified once approved.',
        );
      }
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not initiate Govt ID / DigiLocker verification.',
      );
    } finally {
      setInitiatingGovtId(false);
    }
  };

  const handleSubmitDealerVerification = async (e: FormEvent) => {
    e.preventDefault();
    const businessName = dealerBusinessName.trim();
    const gstin = dealerGstin.trim().toUpperCase();
    const reraNumber = dealerReraNumber.trim();

    if (businessName.length < 2) {
      setErrorMsg('Business name must be at least 2 characters.');
      return;
    }
    if (!gstin && !reraNumber) {
      setErrorMsg('Enter at least a 15-character Indian GSTIN or a RERA Registration ID.');
      return;
    }
    if (gstin && !INDIAN_GSTIN_REGEX.test(gstin)) {
      setErrorMsg('Invalid 15-character Indian GSTIN format (e.g. 29ABCDE1234F1Z5).');
      return;
    }
    if (reraNumber && reraNumber.length < 3) {
      setErrorMsg('RERA Registration ID must be at least 3 characters.');
      return;
    }

    setSubmittingDealer(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<DealerVerificationStatusDto>(
        '/v1/verification/dealer/submit',
        {
          method: 'POST',
          body: {
            businessName,
            ...(gstin ? { gstin } : {}),
            ...(reraNumber ? { reraNumber } : {}),
          },
        },
      );
      setDealerStatus(res);
      setShowDealerResubmitForm(false);
      setMobileSheet(null);
      setSuccessMsg(
        res.status === 'VERIFIED'
          ? 'Dealer GST / RERA verification is already verified on your account.'
          : `Dealer verification for "${businessName}" submitted for review!`,
      );
      await loadProfileAndVerifications();
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not submit dealer GST / RERA verification.',
      );
    } finally {
      setSubmittingDealer(false);
    }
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
      setMobileSheet(null);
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

  const handleSubmitListingAppeal = async (
    e: FormEvent,
    listing: MeListingItem,
  ) => {
    e.preventDefault();
    setAppealFeedback(null);
    const reasonText = (appealReasonByListing[listing.id] ?? '').trim();
    const moderationActionId = (
      listing.moderationActionId ??
      appealActionIdByListing[listing.id] ??
      ''
    ).trim();

    if (!moderationActionId) {
      setAppealFeedback({
        type: 'error',
        text: 'A Moderation Action ID is required to submit an appeal directly. If you do not have one, please contact Grievance Support.',
      });
      return;
    }
    if (reasonText.length < 10) {
      setAppealFeedback({
        type: 'error',
        text: 'Please provide at least 10 characters explaining why this moderation decision should be reviewed.',
      });
      return;
    }

    setSubmittingAppealId(listing.id);
    try {
      await submitModerationAppeal({
        moderationActionId,
        reasonText,
      });
      setAppealFeedback({
        type: 'success',
        text: `Appeal submitted for "${listing.title}". Our 4-eyes moderation team will review it.`,
      });
      setOpenAppealListingId(null);
      setAppealReasonByListing((prev) => {
        const next = { ...prev };
        delete next[listing.id];
        return next;
      });
      await loadModerationAndAppeals();
    } catch (err) {
      setAppealFeedback({
        type: 'error',
        text:
          err instanceof ConsumerApiError
            ? err.message
            : 'Could not submit moderation appeal right now.',
      });
    } finally {
      setSubmittingAppealId(null);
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
      <div style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '15px' }}>
        {t('statusLoading')}
      </div>
    );
  }

  if (!session) {
    return (
      <>
      <section
        className="sx-account-guest"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <span className="sx-account-only sx-account-guest-icon">
          <SxIcon name="person" size={30} />
        </span>
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
          {t('meGuestTitle')}
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--sx-ink-secondary)', fontSize: '14.5px' }}>
          {t('meGuestSubtitle')}
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          <span className="sx-account-only">
            <SxIcon name="login" size={20} />
          </span>
          {t('meSignInCta')}
        </Link>
      </section>
      <Link href="/me/settings" className="sx-account-only sx-account-tile sx-account-guest-tile">
        <span className="sx-account-tile-icon">
          <SxIcon name="settings" size={20} />
        </span>
        <span>{t('meTileSettings')}</span>
      </Link>
      </>
    );
  }

  const inventoryTabLabel = (tab: InventoryTab): string => {
    switch (tab) {
      case 'ACTIVE':
        return t('meStatusActive');
      case 'RESERVED':
        return t('meStatusReserved');
      case 'DRAFT':
        return t('meStatusDraft');
      case 'PAUSED':
        return t('meStatusPaused');
      case 'SOLD':
        return t('meStatusSold');
      case 'EXPIRED':
        return t('meStatusExpired');
    }
  };

  const inventoryEmptyLabel = (tab: InventoryTab): string => {
    switch (tab) {
      case 'ACTIVE':
        return t('meEmptyActive');
      case 'RESERVED':
        return t('meEmptyReserved');
      case 'DRAFT':
        return t('meEmptyDraft');
      case 'PAUSED':
        return t('meEmptyPaused');
      case 'SOLD':
        return t('meEmptySold');
      case 'EXPIRED':
        return t('meEmptyExpired');
    }
  };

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
      label: t('meFunnelStageViews'),
      count: analytics?.views ?? 0,
      pct: null,
      color: '#5B3FC0',
      sub: 'Session-deduplicated impressions',
    },
    {
      key: 'saves',
      label: t('meFunnelStageSaves'),
      count: analytics?.saves ?? 0,
      pct: analytics?.conversionRates?.viewToSavePct ?? 0,
      color: '#4338CA',
      sub: `${analytics?.conversionRates?.viewToSavePct ?? 0}% of views`,
    },
    {
      key: 'chats',
      label: t('meFunnelStageChats'),
      count: analytics?.chats ?? 0,
      pct: analytics?.conversionRates?.viewToChatPct ?? 0,
      color: '#0369A1',
      sub: `${analytics?.conversionRates?.viewToChatPct ?? 0}% of views`,
    },
    {
      key: 'offers',
      label: t('meFunnelStageOffers'),
      count: analytics?.offers ?? 0,
      pct: analytics?.conversionRates?.chatToOfferPct ?? 0,
      color: '#B45309',
      sub: `${analytics?.conversionRates?.chatToOfferPct ?? 0}% of chats`,
    },
    {
      key: 'deals',
      label: t('meFunnelStageDeals'),
      count: analytics?.deals ?? 0,
      pct: analytics?.conversionRates?.offerToDealPct ?? 0,
      color: '#047857',
      sub: `${analytics?.conversionRates?.offerToDealPct ?? 0}% of offers`,
    },
  ];

  const phoneRecord =
    verifications.find((v) => v.type === 'PHONE') ??
    profile?.verifications.find((v) => v.type === 'PHONE');
  const isPhoneVerified =
    phoneRecord?.status === 'VERIFIED' || session.user.phoneVerified === true;

  const isEmailVerified =
    verifications.some((v) => v.type === 'EMAIL' && v.status === 'VERIFIED') ||
    profile?.verifications.some((v) => v.type === 'EMAIL' && v.status === 'VERIFIED') ||
    false;

  const govtIdRecord =
    verifications.find((v) => v.type === 'GOVT_ID') ??
    profile?.verifications.find((v) => v.type === 'GOVT_ID');
  const resolvedGovtIdStatus: VerificationStatus | 'UNVERIFIED' =
    govtIdStatus?.status ?? govtIdRecord?.status ?? 'UNVERIFIED';

  const maskedTargetOf = (type: 'PHONE' | 'EMAIL'): string | null =>
    verifications.find((v) => v.type === type)?.maskedTarget ?? null;
  const phoneMaskedTarget = maskedTargetOf('PHONE') ?? profile?.phoneMasked ?? null;
  const emailMaskedTarget = maskedTargetOf('EMAIL');

  const dealerRecord =
    verifications.find((v) => v.type === 'DEALER_GST') ??
    profile?.verifications.find((v) => v.type === 'DEALER_GST');
  const resolvedDealerStatus: VerificationStatus | 'UNVERIFIED' =
    dealerStatus?.status ?? dealerRecord?.status ?? 'UNVERIFIED';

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
        en: 'Every friend → +5 ads / month',
        ml: 'ഓരോ സുഹൃത്തിനും → മാസം +5 പരസ്യങ്ങൾ',
      },
      description: {
        en: 'Start with 5 free ads a month; each phone-verified friend adds 5 more for 1 year (up to 50 friends).',
        ml: 'മാസം 5 സൗജന്യ പരസ്യങ്ങൾ; ഓരോ സുഹൃത്തിനും 5 വീതം കൂടി, 1 വർഷം',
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
        en: 'Every 3rd friend → 3 × 5-day boosts',
        ml: 'ഓരോ 3-ാമത്തെ സുഹൃത്തിനും → 3 ബൂസ്റ്റുകൾ (5 ദിവസം)',
      },
      description: {
        en: 'Friends 3, 6, 9 … 48 each unlock 3 free 5-day ad boosts.',
        ml: '3, 6, 9 … 48 സുഹൃത്തുക്കൾക്ക് 3 വീതം സൗജന്യ ബൂസ്റ്റ്',
      },
      expiresAt: null,
    },
    {
      tier: 3,
      key: 'M3_PLUS_10_ADS_3M',
      requiredReferrals: 50,
      currentProgress: referrals?.qualifiedReferralsCount ?? 0,
      status:
        (referrals?.qualifiedReferralsCount ?? 0) >= 50
          ? 'UNLOCKED'
          : (referrals?.qualifiedReferralsCount ?? 0) >= 3
            ? 'IN_PROGRESS'
            : 'LOCKED',
      title: {
        en: 'Level 50 → 255 ads / month',
        ml: 'ലെവൽ 50 → മാസം 255 പരസ്യങ്ങൾ',
      },
      description: {
        en: 'Refer 50 verified friends for the maximum 255 monthly ads.',
        ml: '50 സുഹൃത്തുക്കളെ ചേർത്താൽ മാസം 255 പരസ്യങ്ങൾ',
      },
      expiresAt: referrals?.monthlyAdsBonusExpiresAt ?? null,
    },
  ];
  const milestoneCards =
    referrals?.milestones && referrals.milestones.length === 3
      ? referrals.milestones
      : defaultMilestones;

  const displayName = profile?.displayName ?? session.user.displayName ?? 'My Account';
  const publicSellerId = profile?.id ?? session.user.id;
  const trustScore = Math.min(
    100,
    20 +
      (isPhoneVerified ? 25 : 0) +
      (isEmailVerified ? 15 : 0) +
      (resolvedGovtIdStatus === 'VERIFIED' ? 20 : 0) +
      (resolvedDealerStatus === 'VERIFIED' ? 15 : 0) +
      ((sellerStats?.ratingAvg ?? 0) >= 4 ? 5 : 0),
  );
  const trustLabel =
    trustScore >= 85
      ? 'High Trust Seller'
      : trustScore >= 60
        ? 'Verified Member'
        : 'Build Your Trust';
  const activeListingsUsed =
    sellerStats?.activeCount || (profile?.quotas.activeListingsUsed ?? 0);
  const activeListingsLimit = profile?.quotas.activeListingsLimit ?? 20;
  const avgReplyLabel =
    sellerStats?.avgResponseTimeMinutes != null
      ? sellerStats.avgResponseTimeMinutes < 60
        ? `${sellerStats.avgResponseTimeMinutes}m`
        : `${Math.round(sellerStats.avgResponseTimeMinutes / 60)}h`
      : '—';

  return (
    <div className="sx-account-page" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <MeOverview
        displayName={displayName}
        avatarUrl={avatarFailed ? null : (profile?.avatarUrl ?? null)}
        onAvatarError={() => setAvatarFailed(true)}
        phoneMasked={profile?.phoneMasked ?? null}
        phoneVerified={isPhoneVerified}
        emailVerified={isEmailVerified}
        govtIdVerified={resolvedGovtIdStatus === 'VERIFIED'}
        isPro={profile?.isProSeller === true}
        sellerId={publicSellerId}
        activeUsed={activeListingsUsed}
        activeLimit={activeListingsLimit}
        monthlyAdsLimit={monthlyAdsLimit}
        boostCredits={boostCreditsAvailable}
        soldCount={sellerStats?.soldCount ?? 0}
        ratingAvg={sellerStats?.ratingAvg ?? null}
        avgReply={avgReplyLabel}
        analyticsWindow={analyticsWindow}
        onAnalyticsWindow={setAnalyticsWindow}
        analyticsBusy={loadingAnalytics}
        funnel={funnelStages}
        onEdit={() => setMobileSheet('edit')}
      />

      {mobileSheet || boostTargetListing ? (
        <div
          className="sx-account-only sx-account-scrim"
          aria-hidden="true"
          onClick={() => {
            setMobileSheet(null);
            setBoostTargetListing(null);
            setBoostCheckoutResult(null);
            setRedeemedBoostResult(null);
          }}
        />
      ) : null}

      {/* Hero & Profile Header */}
      <section
        className="sx-desktop-only"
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
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: 1, minWidth: '260px' }}>
            {/* User Avatar (avatarUrl or initials) */}
            <div
              style={{
                width: '62px',
                height: '62px',
                minWidth: '62px',
                borderRadius: '999px',
                backgroundColor: '#312E81',
                border: '2px solid rgba(196, 181, 253, 0.55)',
                color: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 900,
                overflow: 'hidden',
              }}
            >
              {profile?.avatarUrl && !avatarFailed ? (
                <img
                  src={profile.avatarUrl}
                  alt={displayName}
                  onError={() => setAvatarFailed(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                getUserInitials(displayName)
              )}
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    backgroundColor: profile?.isProSeller ? '#047857' : '#7459D9',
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
                {displayName}
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#CBD5E1' }}>
                Monthly Ad Quota: <strong>{monthlyAdsUsed}</strong> / {monthlyAdsLimit} ads/month ·{' '}
                5-Day Boost Credits: <strong>{boostCreditsAvailable}</strong> available · Saved Searches:{' '}
                <strong>{profile?.quotas.savedSearchesUsed ?? 0}</strong> /{' '}
                {profile?.quotas.savedSearchesLimit ?? 25} · MCP Daily Cap:{' '}
                <strong>{(profile?.quotas.mcpDailyCallsLimit ?? 600).toLocaleString('en-IN')}</strong> calls/day
              </p>

              {/* Trust Score 0-100 Progress Bar */}
              <div style={{ marginTop: '12px', maxWidth: '420px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#CBD5E1',
                    marginBottom: '5px',
                  }}
                >
                  <span>{t('verificationTrustScoreTitle')} · {trustLabel}</span>
                  <span style={{ color: trustScore >= 80 ? '#6EE7B7' : '#FDE68A' }}>
                    {trustScore} / 100
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Seller Trust Score"
                  aria-valuenow={trustScore}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: '#1E293B',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${trustScore}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background:
                        trustScore >= 80
                          ? 'linear-gradient(90deg, #10B981, #34D399)'
                          : trustScore >= 50
                            ? 'linear-gradient(90deg, #7459D9, #A78BFA)'
                            : 'linear-gradient(90deg, #D97706, #FBBF24)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href={`/seller/${encodeURIComponent(publicSellerId)}`}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid #475569',
                backgroundColor: '#1E293B',
                color: '#F8FAFC',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              {t('meViewPublicProfile')}
            </Link>
            <Link
              href="/me/settings"
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid #475569',
                backgroundColor: '#1E293B',
                color: '#F8FAFC',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              {t('meTileSettings')}
            </Link>
            <Link
              href="/sell"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              + {t('meNewListing')}
            </Link>
          </div>
        </div>

        {/* 4-Stat Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '10px',
          }}
        >
          {[
            {
              label: t('meStatActive'),
              value: String(sellerStats?.activeCount ?? profile?.quotas.activeListingsUsed ?? 0),
              sub: 'Live listings',
            },
            {
              label: t('meStatSold'),
              value: String(sellerStats?.soldCount ?? 0),
              sub: 'Completed deals',
            },
            {
              label: `${t('meStatRating')} ★`,
              value:
                sellerStats?.ratingAvg != null
                  ? `${sellerStats.ratingAvg.toFixed(1)} ★`
                  : 'New',
              sub:
                sellerStats?.ratingCount
                  ? `${sellerStats.ratingCount} review${sellerStats.ratingCount === 1 ? '' : 's'}`
                  : 'No reviews yet',
            },
            {
              label: t('meStatAvgReply'),
              value: avgReplyLabel,
              sub: 'Typical response',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: '11px 14px',
                borderRadius: '12px',
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
                {stat.label}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, color: '#F8FAFC', marginTop: '2px' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '11.5px', color: '#CBD5E1' }}>{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Quick Links Bar */}
        <nav aria-label="Account Quick Links">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {[
              { href: '/me/saved', label: t('meTileSaved'), bg: '#1E293B', border: '#334155' },
              { href: '/me/alerts', label: t('meTileAlerts'), bg: '#1E293B', border: '#334155' },
              { href: '/me/settings', label: t('meTileSettings'), bg: '#1E293B', border: '#334155' },
              { href: '/me/ai', label: t('meTileAi'), bg: '#7459D9', border: '#C4B5FD' },
              { href: '/inbox/agent-actions', label: t('meTileAgentApprovals'), bg: '#7C2D12', border: '#F97316' },
              { href: '/assistant', label: t('meTileAssistant'), bg: '#312E81', border: '#6366F1' },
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
          key={errorMsg}
          role="alert"
          className="sx-account-toast"
          style={{
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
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
          key={successMsg}
          role="status"
          className="sx-account-toast"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid var(--sx-success)',
            color: 'var(--sx-success)',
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
        id="referrals"
        className="sx-account-section sx-account-o3"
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
        <h2 className="sx-account-only sx-account-heading">{t('meTileReferrals')}</h2>
        <ReferralHero
          code={referralCode}
          codeCopied={copiedCodeNotice}
          linkCopied={copiedInviteNotice}
          onCopyCode={() => void handleCopyReferralCode(referralCode)}
          onShareLink={() => void handleCopyInviteLink(referralShareUrl)}
          whatsappHref={whatsappShareHref}
        />
        <LiveRewards
          referrals={referrals}
          monthlyAdsLimit={monthlyAdsLimit}
          boostDays={boostDurationDays}
          boostAvailable={boostCreditsAvailable}
          boostTotal={boostCreditsTotal}
        />
        {referrals?.referredByCode ? (
          <span className="sx-account-only sx-account-badge" data-tone="success">
            {t('meReferralReferredWith', { code: referrals.referredByCode })}
          </span>
        ) : null}
        <div
          className="sx-desktop-only"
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
              🚀 100% Free Community Growth · Paid Boosts Coming Soon
            </div>
            <h2
              id="referrals-free-boosts-heading"
              style={{ margin: '0 0 6px', fontSize: '22px', fontWeight: 900 }}
            >
              {t('meReferralHeroTitle')}
            </h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#E2E8F0', lineHeight: 1.5 }}>
              Invite friends to Sell-Ox. Every phone-verified friend counts toward{' '}
              <strong>+5 ads/month per friend</strong>, <strong>3 Free 5-Day Ad Boosts</strong> every 3rd friend, and{' '}
              <strong>up to 255 ads/month at level 50</strong>!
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
                {t('meReferralMonthlyAdLimitLabel')}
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
                {t('meReferralFreeBoostCreditsLabel', { days: boostDurationDays })}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 900, marginTop: '2px', color: '#FEF3C7' }}>
                {t('meReferralBoostCreditsAvailable', { count: boostCreditsAvailable })}
              </div>
            </div>
          </div>
        </div>

        {/* Invite Code + Share URL + Copy & WhatsApp Buttons */}
        <div
          className="sx-desktop-only"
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
                {t('meReferralYourCodeLabel')}:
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
              <button
                type="button"
                onClick={() => void handleCopyReferralCode(referralCode)}
                style={{
                  padding: '3px 9px',
                  borderRadius: '6px',
                  border: '1px solid rgba(147, 197, 253, 0.55)',
                  backgroundColor: 'rgba(30, 41, 59, 0.85)',
                  color: '#E0F2FE',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {copiedCodeNotice ? `✓ ${t('actionCopied')}` : t('meReferralCopyCode')}
              </button>
              {referrals?.referredByCode && (
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(167, 243, 208, 0.16)',
                    border: '1px solid rgba(110, 231, 183, 0.45)',
                    color: '#A7F3D0',
                    fontSize: '11px',
                    fontWeight: 800,
                  }}
                >
                  Invited by {referrals.referredByCode}
                </span>
              )}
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
              {copiedInviteNotice ? `✓ ${t('actionCopied')}` : t('meReferralShareInviteLink')}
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
              {t('meReferralShareWhatsApp')}
            </a>
          </div>
        </div>

        {/* 3 Milestone Progress Cards */}
        <h3 className="sx-account-only sx-account-heading sx-account-milestones-title">
          {t('meReferralMilestonesTitle')}
        </h3>
        <div
          className="sx-account-milestones"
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
                className="sx-account-milestone-card"
                style={{
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink)',
                  borderRadius: '12px',
                  padding: '15px 16px',
                  border: isUnlocked
                    ? '2px solid #10B981'
                    : isInProgress
                      ? '2px solid #F59E0B'
                      : '1px solid var(--sx-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <MilestoneBody
                  tier={m.tier}
                  status={isUnlocked ? 'UNLOCKED' : isInProgress ? 'IN_PROGRESS' : 'LOCKED'}
                  title={locale === 'ml' ? m.title.ml : m.title.en}
                  description={locale === 'ml' ? m.description.ml : m.description.en}
                  current={m.currentProgress}
                  required={m.requiredReferrals}
                  expiresAt={m.expiresAt ?? null}
                />
                <div
                  className="sx-desktop-only"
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
                  <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--sx-ink-secondary)' }}>
                    {Math.min(m.currentProgress, m.requiredReferrals)} / {m.requiredReferrals}{' '}
                    {m.requiredReferrals === 1 ? 'Friend' : 'Friends'}
                  </span>
                </div>

                <strong
                  className="sx-desktop-only"
                  style={{ fontSize: '15px', fontWeight: 900, color: 'var(--sx-ink)' }}
                >
                  {m.title.en}
                </strong>
                <span
                  className="sx-desktop-only"
                  style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', lineHeight: 1.45 }}
                >
                  {m.description.en}
                </span>
              </div>
            );
          })}
        </div>

        {/* Recent Referrals List */}
        {referrals?.recentReferrals && referrals.recentReferrals.length > 0 && (
          <div
            className="sx-account-recent"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.5)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: '12px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#CBD5E1', textTransform: 'uppercase' }}>
              {t('meReferralRecentTitle')} ({referrals.recentReferrals.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {referrals.recentReferrals.map((refItem) => (
                <div
                  key={refItem.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    padding: '7px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(30, 41, 59, 0.72)',
                    fontSize: '12.5px',
                  }}
                >
                  <strong style={{ color: '#F8FAFC' }}>{refItem.inviteeDisplayNameMasked}</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: '999px',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        backgroundColor:
                          refItem.status === 'QUALIFIED'
                            ? 'rgba(16, 185, 129, 0.25)'
                            : 'rgba(245, 158, 11, 0.22)',
                        color: refItem.status === 'QUALIFIED' ? '#6EE7B7' : '#FDE68A',
                      }}
                    >
                      {refItem.status}
                    </span>
                    <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                      {new Date(refItem.qualifiedAt ?? refItem.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Claim Code Bar when canClaimCode === true */}
        {referrals?.canClaimCode && referrals.referredByCode === null && (
          <form
            className="sx-account-claim"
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
              {t('meReferralClaimTitle')}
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
                {claimingReferral ? t('statusLoading') : t('meReferralApplyCode')}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Profile Edit + Verification & DPDP Grid */}
      <div
        className="sx-account-contents"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
        }}
      >
        {/* Profile Summary & Edit */}
        <section
          className="sx-account-sheet"
          data-open={mobileSheet === 'edit'}
          aria-labelledby="profile-edit-heading"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <h2
            id="profile-edit-heading"
            style={{ margin: '0 0 14px', fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            {t('meEditProfileTitle')}
          </h2>
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
              {t('meDisplayNameLabel')}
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
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '14px',
                }}
              />
            </label>

            <label
              className="sx-desktop-only"
              style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}
            >
              Preferred Language
              <select
                value={languageInput}
                onChange={(e) => setLanguageInput(e.target.value as Language)}
                style={{
                  padding: '9px 11px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  fontSize: '14px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                }}
              >
                <option value="en">English (en)</option>
                <option value="ml">മലയാളം / Malayalam (ml)</option>
              </select>
            </label>

            <div
              className="sx-desktop-only"
              style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}
            >
              Default Privacy Precision:{' '}
              <strong>{profile?.preferences.defaultLocationPrecision ?? 'APPROXIMATE'}</strong> (250–600m fuzzed neighbourhood pin)
            </div>

            <div
              className="sx-account-sheet-actions"
              style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}
            >
              <button
                type="button"
                className="sx-account-only sx-account-textbtn"
                onClick={() => setMobileSheet(null)}
              >
                {t('meCancel')}
              </button>
              <button
                type="submit"
                className="sx-account-pill"
                data-kind="primary"
                disabled={savingProfile}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--sx-brand)',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: savingProfile ? 'not-allowed' : 'pointer',
                }}
              >
                {savingProfile ? t('statusLoading') : t('meSave')}
              </button>

              <button
                type="button"
                className="sx-desktop-only"
                disabled={exportingData}
                onClick={() => void handleExportMyData()}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: exportingData ? 'not-allowed' : 'pointer',
                }}
              >
                {exportingData ? t('statusLoading') : t('settingsExportDataTitle')}
              </button>
            </div>
          </form>
        </section>

        {/* Verification Centre (4 Interactive Verifications) */}
        <section
          id="verification"
          className="sx-account-section sx-account-o2"
          aria-labelledby="verification-centre-heading"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '22px',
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
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <h2
              id="verification-centre-heading"
              className="sx-account-heading"
              style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
            >
              {t('verificationAppBarTitle')}
            </h2>
            <span
              className="sx-desktop-only"
              style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-muted)' }}
            >
              {[
                isPhoneVerified,
                isEmailVerified,
                resolvedGovtIdStatus === 'VERIFIED',
                resolvedDealerStatus === 'VERIFIED',
              ].filter(Boolean).length}{' '}
              / 4 verified
            </span>
          </div>

          <TrustScoreCard score={trustScore} phoneVerified={isPhoneVerified} />

          {/* 4-Badge Overview Row */}
          <div
            className="sx-desktop-only"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
              gap: '8px',
            }}
          >
            {(
              [
                {
                  key: 'PHONE',
                  label: 'Phone',
                  status: isPhoneVerified ? 'VERIFIED' : phoneRecord?.status ?? 'UNVERIFIED',
                  sub:
                    profile?.phoneMasked ??
                    (phoneRecord &&
                    'maskedTarget' in phoneRecord &&
                    typeof phoneRecord.maskedTarget === 'string'
                      ? phoneRecord.maskedTarget
                      : null),
                },
                {
                  key: 'EMAIL',
                  label: 'Email',
                  status: isEmailVerified ? 'VERIFIED' : 'UNVERIFIED',
                  sub: profile?.email ?? null,
                },
                {
                  key: 'GOVT_ID',
                  label: 'Govt ID / KYC',
                  status: resolvedGovtIdStatus,
                  sub: govtIdStatus?.maskedTarget ?? null,
                },
                {
                  key: 'DEALER_GST',
                  label: 'Dealer GST/RERA',
                  status: resolvedDealerStatus,
                  sub: dealerStatus?.maskedTarget ?? null,
                },
              ] as const
            ).map((item) => {
              const verified = item.status === 'VERIFIED';
              const pending = item.status === 'PENDING';
              const rejected = item.status === 'REJECTED';
              return (
                <div
                  key={item.key}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: `1px solid ${
                      verified
                        ? '#6EE7B7'
                        : pending
                          ? '#FCD34D'
                          : rejected
                            ? '#FCA5A5'
                            : '#CBD5E1'
                    }`,
                    backgroundColor: verified
                      ? '#ECFDF5'
                      : pending
                        ? '#FFFBEB'
                        : rejected
                          ? '#FEF2F2'
                          : '#F8FAFC',
                    fontSize: '12px',
                  }}
                >
                  <strong
                    style={{
                      color: verified
                        ? '#047857'
                        : pending
                          ? '#B45309'
                          : rejected
                            ? '#B91C1C'
                            : '#334155',
                      display: 'block',
                    }}
                  >
                    {item.label}: {item.status}
                  </strong>
                  {item.sub && (
                    <span
                      style={{
                        color: 'var(--sx-ink-muted)',
                        fontSize: '11px',
                        display: 'block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.sub}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* 1. Phone Verification / Link */}
          <div
            className="sx-account-card sx-account-verify"
            style={{
              backgroundColor: isPhoneVerified ? '#ECFDF5' : '#F8FAFC',
              border: `1px solid ${isPhoneVerified ? '#6EE7B7' : '#E2E8F0'}`,
              borderRadius: '12px',
              padding: '13px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <VerificationStep
              icon="smartphone"
              title={t('verificationPhoneTitle')}
              subtitle={phoneMaskedTarget ?? t('verificationPhoneSubtitle')}
              status={isPhoneVerified ? 'VERIFIED' : (phoneRecord?.status ?? 'UNVERIFIED')}
              actionLabel={isPhoneVerified ? null : t('verificationVerifyPhoneCta')}
              onAction={() => setMobileSheet('phone')}
            />
            <div className="sx-desktop-only" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '13.5px', color: isPhoneVerified ? '#065F46' : '#0F172A' }}>
                1. Phone Verification / Link
              </strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: isPhoneVerified ? '#047857' : '#64748B',
                }}
              >
                {isPhoneVerified ? '✓ VERIFIED' : 'REQUIRED FOR DEALERS & OFFERS'}
              </span>
            </div>

            {isPhoneVerified ? (
              <div
                className="sx-desktop-only"
                style={{ fontSize: '12.5px', color: '#065F46', fontWeight: 600 }}
              >
                Phone verified{profile?.phoneMasked ? ` (${profile.phoneMasked})` : ''}. Your verified phone badge is active.
              </div>
            ) : !phoneChallenge ? (
              <form
                className="sx-account-sheet"
                data-open={mobileSheet === 'phone'}
                onSubmit={(e) => void handleRequestPhoneOtp(e)}
                style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
              >
                <h3 className="sx-account-only sx-account-sheet-title">{t('verificationVerifyPhoneCta')}</h3>
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+919876543210"
                  style={{
                    flex: 1,
                    minWidth: '170px',
                    padding: '8px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '13.5px',
                  }}
                />
                <button
                  type="submit"
                  disabled={verifyingPhone}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#7459D9',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: verifyingPhone ? 'not-allowed' : 'pointer',
                  }}
                >
                  {verifyingPhone ? 'Sending…' : 'Send Phone OTP'}
                </button>
              </form>
            ) : (
              <form
                className="sx-account-sheet"
                data-open={mobileSheet === 'phone'}
                onSubmit={(e) => void handleVerifyPhoneOtp(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <h3 className="sx-account-only sx-account-sheet-title">{t('verificationVerifyPhoneCta')}</h3>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#5B3FC0' }}>
                  Enter 6-digit SMS OTP sent to {phoneChallenge.maskedPhone}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={phoneOtpCode}
                    onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    style={{
                      width: '130px',
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid #C4B5FD',
                      fontSize: '15px',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={verifyingPhone || phoneOtpCode.length !== 6}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#7459D9',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: verifyingPhone ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {verifyingPhone ? 'Verifying…' : 'Verify Phone'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhoneChallenge(null)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Change Number
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 2. Email OTP Verification */}
          <div className="sx-account-only sx-account-card sx-account-verify">
            <VerificationStep
              icon="mail"
              title={t('verificationEmailTitle')}
              subtitle={emailMaskedTarget ?? t('verificationEmailSubtitle')}
              status={isEmailVerified ? 'VERIFIED' : 'UNVERIFIED'}
              actionLabel={isEmailVerified ? null : t('verificationVerifyEmailCta')}
              onAction={() => setMobileSheet('email')}
            />
          </div>
          {!isEmailVerified ? (
            !emailChallenge ? (
              <form
                className="sx-account-sheet"
                data-open={mobileSheet === 'email'}
                onSubmit={(e) => void handleRequestEmailOtp(e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  padding: '13px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <h3 className="sx-account-only sx-account-sheet-title">{t('verificationVerifyEmailCta')}</h3>
                <div
                  className="sx-desktop-only"
                  style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--sx-ink)' }}
                >
                  2. Verify Email via 6-Digit OTP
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
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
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
                      backgroundColor: '#7459D9',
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
                className="sx-account-sheet"
                data-open={mobileSheet === 'email'}
                onSubmit={(e) => void handleVerifyEmailOtp(e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: '#F3EFFF',
                  padding: '13px 14px',
                  borderRadius: '12px',
                  border: '1px solid #C4B5FD',
                }}
              >
                <h3 className="sx-account-only sx-account-sheet-title">{t('verificationVerifyEmailCta')}</h3>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#5B3FC0' }}>
                  2. Enter 6-digit code sent to {emailChallenge.maskedEmail}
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
                      backgroundColor: '#7459D9',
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
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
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
              className="sx-desktop-only"
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: '#ECFDF5',
                border: '1px solid #6EE7B7',
                color: '#065F46',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              <strong>2. Email Verified:</strong> Your email badge is verified and displayed on your public seller cards.
            </div>
          )}

          {/* 3. Govt ID / DigiLocker KYC */}
          <div
            className="sx-account-card sx-account-verify"
            style={{
              backgroundColor:
                resolvedGovtIdStatus === 'VERIFIED'
                  ? '#ECFDF5'
                  : resolvedGovtIdStatus === 'PENDING'
                    ? '#FFFBEB'
                    : resolvedGovtIdStatus === 'REJECTED'
                      ? '#FEF2F2'
                      : '#F8FAFC',
              border: `1px solid ${
                resolvedGovtIdStatus === 'VERIFIED'
                  ? '#6EE7B7'
                  : resolvedGovtIdStatus === 'PENDING'
                    ? '#FCD34D'
                    : resolvedGovtIdStatus === 'REJECTED'
                      ? '#FCA5A5'
                      : '#E2E8F0'
              }`,
              borderRadius: '12px',
              padding: '13px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <GovtIdHeader status={resolvedGovtIdStatus} />
            <div className="sx-desktop-only" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '13.5px', color: 'var(--sx-ink)' }}>
                3. Govt ID / DigiLocker KYC
              </strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color:
                    resolvedGovtIdStatus === 'VERIFIED'
                      ? '#047857'
                      : resolvedGovtIdStatus === 'PENDING'
                        ? '#B45309'
                        : resolvedGovtIdStatus === 'REJECTED'
                          ? '#B91C1C'
                          : '#64748B',
                }}
              >
                {resolvedGovtIdStatus === 'VERIFIED'
                  ? '✓ VERIFIED (+20 TRUST)'
                  : resolvedGovtIdStatus}
              </span>
            </div>

            {resolvedGovtIdStatus === 'VERIFIED' ? (
              <div style={{ fontSize: '12.5px', color: '#065F46', fontWeight: 600 }}>
                Tokenized KYC verified
                {govtIdStatus?.maskedTarget ? ` (${govtIdStatus.maskedTarget})` : ''}. Zero raw Aadhaar or PAN data is ever stored.
              </div>
            ) : (
              <>
                {resolvedGovtIdStatus === 'PENDING' && (
                  <div style={{ fontSize: '12.5px', color: '#92400E', fontWeight: 600 }}>
                    {govtIdStatus?.providerSessionUrl ? (
                      <>
                        DigiLocker KYC session is pending completion.{' '}
                        <a
                          href={govtIdStatus.providerSessionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#B45309', fontWeight: 800 }}
                        >
                          Continue in DigiLocker ↗
                        </a>
                      </>
                    ) : (
                      'Submitted for manual KYC review. We will notify you once verification is complete.'
                    )}
                  </div>
                )}

                {resolvedGovtIdStatus === 'REJECTED' && (
                  <div style={{ fontSize: '12.5px', color: '#991B1B', fontWeight: 600 }}>
                    Verification rejected
                    {govtIdStatus?.rejectedReason
                      ? `: ${govtIdStatus.rejectedReason}`
                      : '. Please retry verification below.'}
                  </div>
                )}

                <GovtIdPicker
                  value={govtIdDocType}
                  busy={initiatingGovtId}
                  onChange={setGovtIdDocType}
                  onVerify={() => void handleInitGovtIdKyc()}
                />
                <div
                  className="sx-desktop-only"
                  style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}
                >
                  <select
                    aria-label="Government ID document type"
                    value={govtIdDocType}
                    onChange={(e) => setGovtIdDocType(e.target.value as GovtIdDocumentType)}
                    disabled={initiatingGovtId}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                    }}
                  >
                    <option value="DIGILOCKER">DigiLocker (Recommended)</option>
                    <option value="DRIVING_LICENSE">Driving License</option>
                    <option value="PASSPORT">Passport</option>
                  </select>
                  <button
                    type="button"
                    disabled={initiatingGovtId}
                    onClick={() => void handleInitGovtIdKyc()}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#0F172A',
                      color: '#FFFFFF',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      cursor: initiatingGovtId ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {initiatingGovtId
                      ? 'Connecting…'
                      : resolvedGovtIdStatus === 'REJECTED'
                        ? 'Retry DigiLocker / Govt ID'
                        : 'Verify with DigiLocker / Govt ID'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* 4. Dealer GST / RERA Verification */}
          <div
            className="sx-account-card sx-account-verify"
            style={{
              backgroundColor:
                resolvedDealerStatus === 'VERIFIED'
                  ? '#ECFDF5'
                  : resolvedDealerStatus === 'PENDING'
                    ? '#FFFBEB'
                    : resolvedDealerStatus === 'REJECTED'
                      ? '#FEF2F2'
                      : '#F8FAFC',
              border: `1px solid ${
                resolvedDealerStatus === 'VERIFIED'
                  ? '#6EE7B7'
                  : resolvedDealerStatus === 'PENDING'
                    ? '#FCD34D'
                    : resolvedDealerStatus === 'REJECTED'
                      ? '#FCA5A5'
                      : '#E2E8F0'
              }`,
              borderRadius: '12px',
              padding: '13px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
            }}
          >
            <VerificationStep
              icon="storefront"
              title={t('verificationDealerGstTitle')}
              subtitle={dealerStatus?.maskedTarget ?? t('verificationDealerGstSubtitle')}
              status={resolvedDealerStatus}
              actionLabel={
                resolvedDealerStatus === 'REJECTED'
                  ? t('verificationDealerResubmit')
                  : resolvedDealerStatus === 'UNVERIFIED'
                    ? t('verificationDealerVerifyCta')
                    : null
              }
              onAction={() => {
                if (resolvedDealerStatus === 'REJECTED') setShowDealerResubmitForm(true);
                setMobileSheet('dealer');
              }}
            />
            <div className="sx-desktop-only" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '13.5px', color: 'var(--sx-ink)' }}>
                4. Dealer GST / RERA Verification
              </strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color:
                    resolvedDealerStatus === 'VERIFIED'
                      ? '#047857'
                      : resolvedDealerStatus === 'PENDING'
                        ? '#B45309'
                        : resolvedDealerStatus === 'REJECTED'
                          ? '#B91C1C'
                          : '#64748B',
                }}
              >
                {resolvedDealerStatus === 'VERIFIED'
                  ? '✓ VERIFIED BROKER / DEALER'
                  : resolvedDealerStatus}
              </span>
            </div>

            {resolvedDealerStatus === 'VERIFIED' ? (
              <div style={{ fontSize: '12.5px', color: '#065F46', fontWeight: 600 }}>
                Verified Dealer: <strong>{dealerStatus?.businessName ?? 'Registered Business'}</strong>
                {dealerStatus?.maskedTarget ? ` · ${dealerStatus.maskedTarget}` : ''}
                {dealerStatus?.reraNumber ? ` · RERA: ${dealerStatus.reraNumber}` : ''}.
              </div>
            ) : (
              <>
                {resolvedDealerStatus === 'PENDING' && !showDealerResubmitForm && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ fontSize: '12.5px', color: '#92400E', fontWeight: 600 }}>
                      Submitted for review: <strong>{dealerStatus?.businessName ?? 'Dealer Application'}</strong>
                      {dealerStatus?.maskedTarget ? ` (${dealerStatus.maskedTarget})` : ''}.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDealerResubmitForm(true);
                        setMobileSheet('dealer');
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '7px',
                        border: '1px solid #F59E0B',
                        backgroundColor: '#FFFFFF',
                        color: '#92400E',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Update / Resubmit
                    </button>
                  </div>
                )}

                {resolvedDealerStatus === 'REJECTED' && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ fontSize: '12.5px', color: '#991B1B', fontWeight: 600 }}>
                      Dealer verification rejected
                      {dealerStatus?.rejectedReason
                        ? `: ${dealerStatus.rejectedReason}`
                        : '. Please verify your GSTIN/RERA details and resubmit.'}
                    </div>
                    {!showDealerResubmitForm && (
                      <button
                        type="button"
                        className="sx-desktop-only"
                        onClick={() => setShowDealerResubmitForm(true)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#B91C1C',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Resubmit Credentials
                      </button>
                    )}
                  </div>
                )}

                {(resolvedDealerStatus === 'UNVERIFIED' || showDealerResubmitForm) && (
                  <form
                    className="sx-account-sheet"
                    data-open={mobileSheet === 'dealer'}
                    onSubmit={(e) => void handleSubmitDealerVerification(e)}
                    style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                  >
                    <h3 className="sx-account-only sx-account-sheet-title">{t('verificationDealerSheetTitle')}</h3>
                    {!isPhoneVerified && (
                      <div style={{ fontSize: '11.5px', color: '#B45309', fontWeight: 600 }}>
                        Note: Verify your phone number above first before submitting dealer credentials.
                      </div>
                    )}
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={dealerBusinessName}
                      onChange={(e) => setDealerBusinessName(e.target.value)}
                      placeholder="Business / Agency Name (e.g. Malabar Estates Pvt Ltd)"
                      style={{
                        padding: '8px 11px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      <input
                        type="text"
                        maxLength={15}
                        value={dealerGstin}
                        onChange={(e) => setDealerGstin(e.target.value.toUpperCase())}
                        placeholder="15-char GSTIN (optional)"
                        style={{
                          padding: '8px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '13px',
                        }}
                      />
                      <input
                        type="text"
                        maxLength={60}
                        value={dealerReraNumber}
                        onChange={(e) => setDealerReraNumber(e.target.value)}
                        placeholder="RERA Reg ID (optional)"
                        style={{
                          padding: '8px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '13px',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="submit"
                        disabled={submittingDealer || !isPhoneVerified}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor:
                            submittingDealer || !isPhoneVerified ? '#94A3B8' : '#047857',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          cursor:
                            submittingDealer || !isPhoneVerified ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {submittingDealer
                          ? 'Submitting…'
                          : resolvedDealerStatus === 'REJECTED'
                            ? 'Resubmit GST / RERA'
                            : 'Submit Dealer GST / RERA'}
                      </button>
                      {showDealerResubmitForm && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowDealerResubmitForm(false);
                            setMobileSheet(null);
                          }}
                          style={{
                            padding: '8px 11px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Sleek Broker Pro Workspace CTA Banner */}
      <section
        className="sx-account-broker sx-account-o4"
        aria-labelledby="broker-pro-cta-heading"
        style={{
          background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #0F766E 100%)',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '22px 26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '18px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '680px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(251, 191, 36, 0.22)',
                border: '1px solid rgba(252, 211, 77, 0.6)',
                color: '#FDE68A',
                fontSize: '11px',
                fontWeight: 900,
                letterSpacing: '0.04em',
              }}
            >
              ★ 60-DAY FREE FOUNDING OFFER
            </span>
            <span style={{ fontSize: '12px', color: '#A7F3D0', fontWeight: 700 }}>
              Verified Broker &amp; Dealer Privileges
            </span>
          </div>
          <h2
            id="broker-pro-cta-heading"
            style={{ margin: 0, fontSize: '21px', fontWeight: 900 }}
          >
            Scale Faster with Sell-Ox Broker Pro Workspace
          </h2>
          <div
            className="sx-desktop-only"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}
          >
            {[
              '200 Active Listings',
              'Bulk CSV / AI Upload',
              'Lead CRM',
              'Market Heatmap',
              '60-Day Free Founding Offer',
            ].map((perk) => (
              <span
                key={perk}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  color: '#F8FAFC',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                ✓ {perk}
              </span>
            ))}
          </div>
        </div>

        <a
          href="/broker"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '12px 20px',
            borderRadius: '11px',
            backgroundColor: '#F59E0B',
            color: '#0F172A',
            fontSize: '14.5px',
            fontWeight: 900,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(245, 158, 11, 0.35)',
          }}
        >
          Open Broker Pro Workspace ↗
        </a>
      </section>

      {/* Seller Funnel Analytics */}
      <section
        className="sx-desktop-only"
        aria-labelledby="funnel-analytics-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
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
              style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
            >
              {t('meFunnelTitle')}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
              Views → Saves → Chats → Offers → Completed Deals over the selected window.
            </p>
          </div>

          <div
            role="group"
            aria-label="Analytics time window"
            style={{
              display: 'inline-flex',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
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
                    borderRight: win !== '90d' ? '1px solid var(--sx-border)' : 'none',
                    backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface)',
                    color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: loadingAnalytics ? 'not-allowed' : 'pointer',
                  }}
                >
                  {win === '7d' ? t('meFunnelWindow7d') : win === '30d' ? t('meFunnelWindow30d') : t('meFunnelWindow90d')}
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
                  <strong style={{ fontSize: '14px', color: 'var(--sx-ink)', display: 'block' }}>
                    {stage.label}
                  </strong>
                  <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>{stage.sub}</span>
                </div>

                <div
                  style={{
                    height: '22px',
                    backgroundColor: 'var(--sx-surface-elevated)',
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

                <div style={{ textAlign: 'right', fontWeight: 800, fontSize: '16px', color: 'var(--sx-ink)' }}>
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
          className="sx-account-sheet sx-account-boost"
          data-open="true"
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
            <div className="sx-account-only sx-account-grow">
              <h3 className="sx-account-name">
                {paidBoostsEnabled
                  ? t('meBoostListing')
                  : t('meReferralBoostTitle', { days: boostDurationDays })}
              </h3>
              <div className="sx-account-sub">{boostTargetListing.title}</div>
            </div>
            <h2
              id="boost-checkout-heading"
              className="sx-desktop-only"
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
                border: paidBoostsEnabled ? '1px solid var(--sx-warning)' : '1px solid var(--sx-success)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t('actionClose')}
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
                          backgroundColor: 'var(--sx-surface)',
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
                          <span style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--sx-ink)' }}>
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
                        <div style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)' }}>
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
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-ink)',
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
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-success)',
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
                  <strong style={{ fontSize: '16px', fontWeight: 900, color: 'var(--sx-ink)' }}>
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
                  className="sx-account-pill"
                  data-kind="primary"
                  data-block="true"
                  type="button"
                  disabled={redeemingReferralBoost}
                  onClick={() => void handleRedeemReferralBoost()}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: redeemingReferralBoost ? '#94A3B8' : '#7459D9',
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: redeemingReferralBoost ? 'not-allowed' : 'pointer',
                  }}
                >
                  {redeemingReferralBoost
                    ? t('statusLoading')
                    : t('meReferralBoostActivate', { days: boostDurationDays })}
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
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-success)',
                borderRadius: '14px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div>
                <strong style={{ fontSize: '16px', fontWeight: 900, color: 'var(--sx-ink)', display: 'block' }}>
                  Every 3rd friend unlocks 3 Free 5-Day Ad Boosts!
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-secondary)', lineHeight: 1.5 }}>
                  Paid boosting is currently <strong>100% free via community referrals</strong> (₹0
                  fees). Share your personal invite link below — with every 3rd friend who verifies their phone on
                  Sell-Ox, 3 free 5-day spotlight boosts unlock automatically on your account!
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
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border)',
                }}
              >
                <div style={{ fontSize: '13px', color: 'var(--sx-ink)', wordBreak: 'break-all' }}>
                  <strong>{referralCode}</strong> · {referralShareUrl}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    className="sx-account-pill"
                    data-kind="primary"
                    type="button"
                    onClick={() => void handleCopyInviteLink(referralShareUrl)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #7459D9',
                      backgroundColor: '#F3EFFF',
                      color: '#5B3FC0',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedInviteNotice ? '✓ Invite Link Copied!' : 'Copy Invite Link'}
                  </button>

                  <a
                    className="sx-account-pill"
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
        id="my-listings"
        className="sx-account-section sx-account-o6"
        aria-labelledby="inventory-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          className="sx-account-inventory-head"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h2
            id="inventory-heading"
            className="sx-account-heading"
            style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            {t('meMyListingsTitle')}
          </h2>
          <MyListingsSummary
            used={activeListingsUsed}
            limit={activeListingsLimit}
            views={sellerStats?.totalViews ?? 0}
            chats={sellerStats?.totalChats ?? 0}
            sold={sellerStats?.soldCount ?? 0}
          />

          <div
            className="sx-account-chiprow sx-scrollbar-hidden"
            style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
          >
            {INVENTORY_TABS.map((tab) => {
              const active = inventoryTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  className="sx-account-chip"
                  aria-pressed={active}
                  onClick={() => setInventoryTab(tab)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: active ? '1px solid var(--sx-brand)' : '1px solid var(--sx-border)',
                    backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface-subtle)',
                    color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {inventoryTabLabel(tab)}
                </button>
              );
            })}
          </div>
        </div>

        {loadingListings ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--sx-ink-secondary)' }}>
            {t('statusLoading')}
          </div>
        ) : listings.length === 0 ? (
          <div
            className="sx-account-empty"
            style={{
              padding: '28px',
              textAlign: 'center',
              backgroundColor: 'var(--sx-surface-subtle)',
              borderRadius: '12px',
              color: 'var(--sx-ink-secondary)',
              fontSize: '14px',
            }}
          >
            <span className="sx-account-only">
              <SxIcon name="inventory" size={48} color="var(--sx-ink-muted)" />
            </span>
            {inventoryEmptyLabel(inventoryTab)}
            {inventoryTab === 'ACTIVE' || inventoryTab === 'DRAFT' ? (
              <Link
                href="/sell"
                className="sx-account-only sx-account-pill"
                data-kind="primary"
              >
                <SxIcon name="add" size={20} />
                {t('meNewListing')}
              </Link>
            ) : null}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {listings.map((item) => {
              const theme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const isBusy = busyListingId === item.id;
              const expiryDays = daysUntilExpiry(item.expiresAt);
              const showExpiryWarning =
                (item.status === 'ACTIVE' || item.status === 'RESERVED') &&
                expiryDays !== null &&
                expiryDays >= 0 &&
                expiryDays <= 7;

              return (
                <article
                  key={item.id}
                  className="sx-account-card sx-account-listing"
                  style={{
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div
                    className="sx-account-listing-main"
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1, minWidth: '270px' }}
                  >
                    <Link href={`/listing/${item.id}`} style={{ textDecoration: 'none', flexShrink: 0 }}>
                      <InventoryListingThumbnail item={item} modeLabel={theme.label} />
                    </Link>

                    <div
                      className="sx-account-listing-info"
                      style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minWidth: '180px' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="sx-account-only sx-account-badge" data-tone="primary">
                          {inventoryTabLabel(item.status as InventoryTab)}
                        </span>
                        <span
                          className="sx-desktop-only"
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
                        <code
                          className="sx-desktop-only"
                          style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)' }}
                        >
                          {item.publicCode}
                        </code>
                        {item.isPromoted && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(245, 158, 11, 0.16)',
                              color: 'var(--sx-warning)',
                              fontSize: '11px',
                              fontWeight: 800,
                            }}
                          >
                            BOOSTED ({item.boostPlan ?? 'ACTIVE'})
                          </span>
                        )}
                        {showExpiryWarning && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(217, 119, 6, 0.16)',
                              border: '1px solid var(--sx-warning)',
                              color: 'var(--sx-warning)',
                              fontSize: '11px',
                              fontWeight: 800,
                            }}
                          >
                            {t('meExpiresInDays', { days: expiryDays })}
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/listing/${item.id}`}
                        className="sx-account-listing-title"
                        style={{
                          fontSize: '16px',
                          fontWeight: 800,
                          color: 'var(--sx-ink)',
                          textDecoration: 'none',
                        }}
                      >
                        {item.title}
                      </Link>

                      <div style={{ fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
                        <strong className="sx-account-listing-price">{item.price.formatted}</strong>
                        <span className="sx-account-only sx-account-listing-code">{item.publicCode}</span>
                        <span className="sx-desktop-only">
                          {' '}
                          · {item.localityName}, {item.district}
                        </span>
                      </div>

                      {item.sellerStats && (
                        <div
                          className="sx-desktop-only"
                          style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                        >
                          Views: <strong>{item.sellerStats.views}</strong> · Saves:{' '}
                          <strong>{item.sellerStats.saves}</strong> · Chats:{' '}
                          <strong>{item.sellerStats.chats}</strong> · Pending Offers:{' '}
                          <strong>{item.sellerStats.pendingOffers}</strong>
                          {item.sellerStats.priceHint && ` · ${item.sellerStats.priceHint}`}
                        </div>
                      )}
                    </div>
                  </div>

                  {item.sellerStats ? (
                    <div className="sx-account-only sx-account-metrics sx-tabular">
                      <span aria-label={`${t('meStatViews')}: ${item.sellerStats.views}`}>
                        <SxIcon name="visibility" size={15} />
                        {item.sellerStats.views}
                      </span>
                      <span aria-label={`${t('meFunnelStageSaves')}: ${item.sellerStats.saves}`}>
                        <SxIcon name="favorite" size={15} />
                        {item.sellerStats.saves}
                      </span>
                      <span aria-label={`${t('meStatChats')}: ${item.sellerStats.chats}`}>
                        <SxIcon name="chat" size={15} />
                        {item.sellerStats.chats}
                      </span>
                      {item.sellerStats.pendingOffers > 0 ? (
                        <span
                          aria-label={`${t('meFunnelStageOffers')}: ${item.sellerStats.pendingOffers}`}
                        >
                          <SxIcon name="local_offer" size={15} />
                          {item.sellerStats.pendingOffers}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {/* 1-Click Lifecycle & Boost Actions */}
                  <div
                    className="sx-account-actions"
                    style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                  >
                    {item.status !== 'SOLD' && (
                      <Link
                        className="sx-account-pill"
                        data-act="edit"
                        href={`/sell?edit=${encodeURIComponent(item.id)}`}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface-subtle)',
                          color: 'var(--sx-ink)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <span className="sx-account-only">
                          <SxIcon name="edit" size={18} />
                        </span>
                        {t('meActionEdit')}
                      </Link>
                    )}

                    {item.status === 'DRAFT' && (
                      <button
                        className="sx-account-pill"
                        data-act="publish"
                        data-kind="primary"
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleListingLifecycle(item, 'publish')}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <span className="sx-account-only">
                          <SxIcon name="publish" size={18} />
                        </span>
                        {t('meActionPublish')}
                      </button>
                    )}

                    {item.status === 'ACTIVE' && (
                      <>
                        <button
                          className="sx-account-pill"
                          data-act="boost"
                          data-kind="primary"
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
                              ? '1px solid var(--sx-warning)'
                              : '1px solid var(--sx-success)',
                            backgroundColor: paidBoostsEnabled
                              ? 'rgba(245, 158, 11, 0.14)'
                              : 'rgba(16, 185, 129, 0.14)',
                            color: paidBoostsEnabled ? 'var(--sx-warning)' : 'var(--sx-success)',
                            fontSize: '12.5px',
                            fontWeight: 800,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <span className="sx-account-only">
                            <SxIcon name="rocket_launch" size={18} />
                          </span>
                          {t('meActionBoost')}
                        </button>
                        <button
                          className="sx-account-pill"
                          data-act="reserve"
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReserveOrRelease(item)}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-warning)',
                            backgroundColor: 'rgba(245, 158, 11, 0.12)',
                            color: 'var(--sx-warning)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <span className="sx-account-only">
                            <SxIcon name="bookmark" size={18} />
                          </span>
                          {t('meActionReserve')}
                        </button>
                        <button
                          className="sx-account-pill"
                          data-act="pause"
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleListingLifecycle(item, 'pause')}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            color: 'var(--sx-ink-secondary)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <span className="sx-account-only">
                            <SxIcon name="pause_circle" size={18} />
                          </span>
                          {t('meActionPause')}
                        </button>
                        <button
                          className="sx-account-pill"
                          data-act="renew"
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleListingLifecycle(item, 'renew')}
                          style={{
                            padding: '8px 13px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-brand-border)',
                            backgroundColor: 'var(--sx-brand-soft)',
                            color: 'var(--sx-brand)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: isBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <span className="sx-account-only">
                            <SxIcon name="autorenew" size={18} />
                          </span>
                          {t('meActionRenew')}
                        </button>
                      </>
                    )}

                    {item.status === 'RESERVED' && (
                      <button
                        className="sx-account-pill"
                        data-act="release"
                        data-kind="primary"
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReserveOrRelease(item)}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-brand-border)',
                          backgroundColor: 'var(--sx-brand-soft)',
                          color: 'var(--sx-brand)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <span className="sx-account-only">
                          <SxIcon name="lock_open" size={18} />
                        </span>
                        {t('meActionReleaseReservation')}
                      </button>
                    )}

                    {(item.status === 'PAUSED' || item.status === 'EXPIRED') && (
                      <button
                        className="sx-account-pill"
                        data-act="resume"
                        data-kind="primary"
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleListingLifecycle(item, 'renew')}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <span className="sx-account-only">
                          <SxIcon name={item.status === 'PAUSED' ? 'play_circle' : 'autorenew'} size={18} />
                        </span>
                        {item.status === 'PAUSED' ? t('meActionResume') : t('meActionRenew')}
                      </button>
                    )}

                    {(item.status === 'ACTIVE' ||
                      item.status === 'RESERVED' ||
                      item.status === 'PAUSED') && (
                      <button
                        className="sx-account-pill"
                        data-act="sold"
                        data-kind="primary"
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setMarkSoldTarget(item);
                          setMarkSoldChannel('SELLOX_CHAT');
                          setMarkSoldPriceInput(
                            item.price.amountInr > 0 ? String(item.price.amountInr) : '',
                          );
                        }}
                        style={{
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-success)',
                          backgroundColor: 'rgba(16, 185, 129, 0.14)',
                          color: 'var(--sx-success)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <span className="sx-account-only">
                          <SxIcon name="check_circle" size={18} />
                        </span>
                        {t('meActionMarkSold')}
                      </button>
                    )}

                    <Link
                      className="sx-account-pill"
                      data-act="duplicate"
                      href={`/sell?duplicate=${encodeURIComponent(item.id)}`}
                      style={{
                        padding: '8px 13px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-elevated)',
                        color: 'var(--sx-ink-secondary)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      <span className="sx-account-only">
                        <SxIcon name="copy" size={18} />
                      </span>
                      {item.status === 'SOLD' || item.status === 'EXPIRED'
                        ? t('meActionRelist')
                        : t('meActionDuplicate')}
                    </Link>

                    <button
                      className="sx-account-pill"
                      data-act="delete"
                      data-kind="danger"
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteListing(item)}
                      style={{
                        padding: '8px 13px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-danger)',
                        backgroundColor: 'var(--sx-danger-soft)',
                        color: 'var(--sx-danger)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span className="sx-account-only">
                        <SxIcon name="delete" size={18} />
                      </span>
                      {t('meActionDelete')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Mark Sold Modal */}
      {markSoldTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="sx-account-modal"
          aria-labelledby="mark-sold-modal-heading"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 140,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="sx-account-modal-panel"
            style={{
              width: 'min(480px, 100%)',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              boxShadow: 'var(--sx-shadow-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2
                id="mark-sold-modal-heading"
                style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                {t('meMarkSoldTitle')}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                {markSoldTarget.title} ({markSoldTarget.publicCode})
              </p>
            </div>

            <form
              onSubmit={(e) => void handleConfirmMarkSold(e)}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                Where was this deal closed?
                <select
                  value={markSoldChannel}
                  onChange={(e) => setMarkSoldChannel(e.target.value as SoldChannel)}
                  style={{
                    padding: '9px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '14px',
                  }}
                >
                  <option value="SELLOX_CHAT">Sell-Ox Chat / Offer</option>
                  <option value="EXTERNAL">{t('meSoldOutsideOption')}</option>
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                {t('meSoldPriceLabel')}
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={markSoldPriceInput}
                  onChange={(e) => setMarkSoldPriceInput(e.target.value)}
                  placeholder="e.g. 450000"
                  style={{
                    padding: '9px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '14px',
                  }}
                />
                <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--sx-ink-muted)' }}>
                  Helps improve neighbourhood fair-price estimates (kept private).
                </span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={submittingMarkSold}
                  onClick={() => setMarkSoldTarget(null)}
                  style={{
                    padding: '9px 15px',
                    borderRadius: '9px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t('meCancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingMarkSold}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: 'var(--sx-success)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: submittingMarkSold ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingMarkSold ? t('statusLoading') : t('meConfirmMarkSold')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Moderation & Appeals */}
      <section
        aria-labelledby="moderation-appeals-heading"
        data-testid="moderation-appeals-card"
        className="sx-account-section sx-account-o5"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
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
            <h2
              id="moderation-appeals-heading"
              className="sx-account-heading"
              style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
            >
              Moderation &amp; Appeals
            </h2>
            <p
              className="sx-desktop-only"
              style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}
            >
              Track listings under safety review or removed, and follow the status of your submitted appeals.
            </p>
          </div>
          <Link
            href="/legal/prohibited-items"
            className="sx-account-link"
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--sx-brand)',
              textDecoration: 'underline',
            }}
          >
            Safety Policy &amp; Grievance Support →
          </Link>
        </div>

        {appealFeedback ? (
          <div
            role={appealFeedback.type === 'error' ? 'alert' : 'status'}
            style={{
              padding: '11px 14px',
              borderRadius: '10px',
              backgroundColor:
                appealFeedback.type === 'error'
                  ? 'var(--sx-danger-soft)'
                  : 'rgba(16, 185, 129, 0.12)',
              border:
                appealFeedback.type === 'error'
                  ? '1px solid var(--sx-danger)'
                  : '1px solid var(--sx-success)',
              color:
                appealFeedback.type === 'error'
                  ? 'var(--sx-danger)'
                  : 'var(--sx-success)',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            {appealFeedback.text}
          </div>
        ) : null}

        {loadingAppeals ? (
          <div style={{ padding: '18px', textAlign: 'center', color: 'var(--sx-ink-secondary)', fontSize: '13.5px' }}>
            Loading moderation notices and appeals…
          </div>
        ) : flaggedListings.length === 0 && appeals.length === 0 ? (
          <div
            style={{
              padding: '20px',
              textAlign: 'center',
              backgroundColor: 'var(--sx-surface-subtle)',
              borderRadius: '12px',
              border: '1px solid var(--sx-border-subtle)',
              color: 'var(--sx-ink-secondary)',
              fontSize: '13.5px',
            }}
          >
            No moderation notices or appeals on your account. Your listings are in good standing.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Flagged Listings (PENDING_REVIEW / REMOVED / REJECTED) */}
            {flaggedListings.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: 'var(--sx-ink-secondary)' }}>
                  Listings Under Review or Removed ({flaggedListings.length})
                </h3>
                {flaggedListings.map((item) => {
                  const isPending = item.status === 'PENDING_REVIEW';
                  const badgeBg = isPending ? 'rgba(245, 158, 11, 0.16)' : 'var(--sx-danger-soft)';
                  const badgeBorder = isPending ? 'var(--sx-warning)' : 'var(--sx-danger)';
                  const badgeColor = isPending ? 'var(--sx-warning)' : 'var(--sx-danger)';
                  const isFormOpen = openAppealListingId === item.id;
                  const existingAppeal = appeals.find((a) => a.targetId === item.id);
                  const isSubmitting = submittingAppealId === item.id;
                  const flaggedTheme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;

                  return (
                    <article
                      key={item.id}
                      style={{
                        border: '1px solid var(--sx-border)',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        backgroundColor: 'var(--sx-surface)',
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '240px' }}>
                          <InventoryListingThumbnail item={item} modeLabel={flaggedTheme.label} />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  padding: '2px 9px',
                                  borderRadius: '999px',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  backgroundColor: badgeBg,
                                  color: badgeColor,
                                  border: `1px solid ${badgeBorder}`,
                                }}
                              >
                                {item.status.replace('_', ' ')}
                              </span>
                              <code style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)' }}>
                                {item.publicCode}
                              </code>
                            </div>
                            <strong style={{ fontSize: '15px', color: 'var(--sx-ink)' }}>
                              {item.title}
                            </strong>
                            <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                              {item.price.formatted} · {item.localityName}, {item.district}
                            </span>
                          </div>
                        </div>

                        {existingAppeal ? (
                          <span
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              backgroundColor: 'var(--sx-brand-soft)',
                              border: '1px solid var(--sx-brand-border)',
                              color: 'var(--sx-brand)',
                              fontSize: '12px',
                              fontWeight: 700,
                            }}
                          >
                            Appeal {existingAppeal.status.replace('_', ' ')}
                          </span>
                        ) : (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setAppealFeedback(null);
                                setOpenAppealListingId(isFormOpen ? null : item.id);
                              }}
                              style={{
                                padding: '7px 13px',
                                borderRadius: '8px',
                                border: '1px solid var(--sx-brand)',
                                backgroundColor: isFormOpen ? 'var(--sx-brand-soft)' : 'var(--sx-brand)',
                                color: isFormOpen ? 'var(--sx-brand)' : '#FFFFFF',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {isFormOpen ? 'Cancel Appeal' : 'Submit Appeal'}
                            </button>
                          </div>
                        )}
                      </div>

                      {isFormOpen && !existingAppeal ? (
                        <form
                          onSubmit={(e) => void handleSubmitListingAppeal(e, item)}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            border: '1px solid var(--sx-border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          {!item.moderationActionId ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <label
                                htmlFor={`appeal-action-id-${item.id}`}
                                style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}
                              >
                                Moderation Action ID (from your moderation notice)
                              </label>
                              <input
                                id={`appeal-action-id-${item.id}`}
                                type="text"
                                value={appealActionIdByListing[item.id] ?? ''}
                                onChange={(e) =>
                                  setAppealActionIdByListing((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                placeholder="Paste Moderation Action UUID (optional if contacting Grievance Support)"
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: '8px',
                                  border: '1px solid var(--sx-border)',
                                  fontSize: '13px',
                                  backgroundColor: 'var(--sx-surface)',
                                  color: 'var(--sx-ink)',
                                }}
                              />
                              <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                                Don&apos;t have a Moderation Action ID?{' '}
                                <a
                                  href={`mailto:grievance@onwaymarket.in?subject=${encodeURIComponent(`Moderation Appeal for Listing ${item.publicCode}`)}`}
                                  style={{ color: 'var(--sx-brand)', fontWeight: 700, textDecoration: 'underline' }}
                                >
                                  Contact Grievance Support →
                                </a>
                              </div>
                            </div>
                          ) : null}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <label
                              htmlFor={`appeal-reason-${item.id}`}
                              style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}
                            >
                              Why should this decision be overturned?
                            </label>
                            <textarea
                              id={`appeal-reason-${item.id}`}
                              rows={3}
                              minLength={10}
                              maxLength={2000}
                              value={appealReasonByListing[item.id] ?? ''}
                              onChange={(e) =>
                                setAppealReasonByListing((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Explain why your listing complies with Sell-Ox policies (min 10 characters)…"
                              style={{
                                padding: '8px 10px',
                                borderRadius: '8px',
                                border: '1px solid var(--sx-border)',
                                fontSize: '13px',
                                backgroundColor: 'var(--sx-surface)',
                                color: 'var(--sx-ink)',
                                resize: 'vertical',
                              }}
                            />
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              type="submit"
                              disabled={isSubmitting}
                              style={{
                                padding: '8px 15px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: 'var(--sx-brand)',
                                color: '#FFFFFF',
                                fontSize: '12.5px',
                                fontWeight: 800,
                                cursor: isSubmitting ? 'wait' : 'pointer',
                              }}
                            >
                              {isSubmitting ? 'Submitting Appeal…' : 'Send Appeal'}
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : null}

            {/* Submitted Appeals History */}
            {appeals.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: 'var(--sx-ink-secondary)' }}>
                  Submitted Appeals ({appeals.length})
                </h3>
                {appeals.map((appeal) => {
                  const statusStyles: Record<
                    ModerationAppealDto['status'],
                    { bg: string; border: string; color: string }
                  > = {
                    SUBMITTED: { bg: 'var(--sx-brand-soft)', border: 'var(--sx-brand-border)', color: 'var(--sx-brand)' },
                    IN_REVIEW: { bg: 'rgba(245, 158, 11, 0.16)', border: 'var(--sx-warning)', color: 'var(--sx-warning)' },
                    UPHELD: { bg: 'var(--sx-danger-soft)', border: 'var(--sx-danger)', color: 'var(--sx-danger)' },
                    OVERTURNED: { bg: 'rgba(16, 185, 129, 0.14)', border: 'var(--sx-success)', color: 'var(--sx-success)' },
                  };
                  const st = statusStyles[appeal.status] ?? statusStyles.SUBMITTED;
                  return (
                    <article
                      key={appeal.id}
                      style={{
                        border: '1px solid var(--sx-border)',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        backgroundColor: 'var(--sx-surface)',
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '2px 9px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              backgroundColor: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            {appeal.status.replace('_', ' ')}
                          </span>
                          {appeal.actionType ? (
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                              {appeal.actionType.replace('_', ' ')}
                            </span>
                          ) : null}
                          {appeal.targetType ? (
                            <code style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                              {appeal.targetType}
                            </code>
                          ) : null}
                        </div>

                        <span style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                          Submitted {new Date(appeal.createdAt).toLocaleDateString('en-IN')}
                          {appeal.decidedAt
                            ? ` · Decided ${new Date(appeal.decidedAt).toLocaleDateString('en-IN')}`
                            : ''}
                        </span>
                      </div>

                      <div style={{ fontSize: '13.5px', color: 'var(--sx-ink)', lineHeight: 1.5 }}>
                        <strong>Reason:</strong> {appeal.reasonText}
                      </div>

                      {appeal.decisionNote ? (
                        <div
                          style={{
                            padding: '9px 12px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            border: '1px solid var(--sx-border-subtle)',
                            fontSize: '13px',
                            color: 'var(--sx-ink-secondary)',
                          }}
                        >
                          <strong>Reviewer Note:</strong> {appeal.decisionNote}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
