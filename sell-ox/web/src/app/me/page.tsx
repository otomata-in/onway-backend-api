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
  UserMeDto,
  VerificationRecordDto,
  VerificationStatus,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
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
      const [meData, verifData, referralsRes, plansRes, govtIdRes, dealerRes] =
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
      color: '#5B3FC0',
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
              backgroundColor: '#7459D9',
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
              { href: '/me/ai', label: 'Connect Your AI (MCP & Keys)', bg: '#7459D9', border: '#C4B5FD' },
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
              🚀 100% Free Community Growth · Paid Boosts Coming Soon
            </div>
            <h2
              id="referrals-free-boosts-heading"
              style={{ margin: '0 0 6px', fontSize: '22px', fontWeight: 900 }}
            >
              Refer Friends &amp; Unlock Free Ad Boosts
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
                  backgroundColor: '#7459D9',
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

        {/* Verification Centre (4 Interactive Verifications) */}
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
              style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}
            >
              Verification Centre
            </h2>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>
              {[
                isPhoneVerified,
                isEmailVerified,
                resolvedGovtIdStatus === 'VERIFIED',
                resolvedDealerStatus === 'VERIFIED',
              ].filter(Boolean).length}{' '}
              / 4 verified
            </span>
          </div>

          {/* 4-Badge Overview Row */}
          <div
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
                        color: '#64748B',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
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
              <div style={{ fontSize: '12.5px', color: '#065F46', fontWeight: 600 }}>
                Phone verified{profile?.phoneMasked ? ` (${profile.phoneMasked})` : ''}. Your verified phone badge is active.
              </div>
            ) : !phoneChallenge ? (
              <form
                onSubmit={(e) => void handleRequestPhoneOtp(e)}
                style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
              >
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
                    border: '1px solid #CBD5E1',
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
                onSubmit={(e) => void handleVerifyPhoneOtp(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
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
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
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
          {!isEmailVerified ? (
            !emailChallenge ? (
              <form
                onSubmit={(e) => void handleRequestEmailOtp(e)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: '#F8FAFC',
                  padding: '13px 14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A' }}>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '13.5px', color: '#0F172A' }}>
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

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    aria-label="Government ID document type"
                    value={govtIdDocType}
                    onChange={(e) => setGovtIdDocType(e.target.value as GovtIdDocumentType)}
                    disabled={initiatingGovtId}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '13.5px', color: '#0F172A' }}>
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
                      onClick={() => setShowDealerResubmitForm(true)}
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
                    onSubmit={(e) => void handleSubmitDealerVerification(e)}
                    style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                  >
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
                        border: '1px solid #CBD5E1',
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
                          border: '1px solid #CBD5E1',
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
                          border: '1px solid #CBD5E1',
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
                          onClick={() => setShowDealerResubmitForm(false)}
                          style={{
                            padding: '8px 11px',
                            borderRadius: '8px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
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
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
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
                    backgroundColor: active ? '#7459D9' : '#FFFFFF',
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
                    backgroundColor: redeemingReferralBoost ? '#94A3B8' : '#7459D9',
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
                  Every 3rd friend unlocks 3 Free 5-Day Ad Boosts!
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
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
                    border: active ? '1px solid #7459D9' : '1px solid #CBD5E1',
                    backgroundColor: active ? '#7459D9' : '#F8FAFC',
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
                          backgroundColor: '#7459D9',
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
                            border: '1px solid #C4B5FD',
                            backgroundColor: '#F3EFFF',
                            color: '#5B3FC0',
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
                          backgroundColor: '#7459D9',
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

      {/* Moderation & Appeals */}
      <section
        aria-labelledby="moderation-appeals-heading"
        data-testid="moderation-appeals-card"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
              style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: '#0F172A' }}
            >
              Moderation &amp; Appeals
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
              Track listings under safety review or removed, and follow the status of your submitted appeals.
            </p>
          </div>
          <Link
            href="/legal/prohibited-items"
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              color: '#5B3FC0',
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
              backgroundColor: appealFeedback.type === 'error' ? '#FEF2F2' : '#ECFDF5',
              border:
                appealFeedback.type === 'error'
                  ? '1px solid #FCA5A5'
                  : '1px solid #6EE7B7',
              color: appealFeedback.type === 'error' ? '#991B1B' : '#065F46',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            {appealFeedback.text}
          </div>
        ) : null}

        {loadingAppeals ? (
          <div style={{ padding: '18px', textAlign: 'center', color: '#475569', fontSize: '13.5px' }}>
            Loading moderation notices and appeals…
          </div>
        ) : flaggedListings.length === 0 && appeals.length === 0 ? (
          <div
            style={{
              padding: '20px',
              textAlign: 'center',
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              color: '#475569',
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
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: '#334155' }}>
                  Listings Under Review or Removed ({flaggedListings.length})
                </h3>
                {flaggedListings.map((item) => {
                  const isPending = item.status === 'PENDING_REVIEW';
                  const badgeBg = isPending ? '#FFFBEB' : '#FEF2F2';
                  const badgeBorder = isPending ? '#FCD34D' : '#FCA5A5';
                  const badgeColor = isPending ? '#92400E' : '#991B1B';
                  const isFormOpen = openAppealListingId === item.id;
                  const existingAppeal = appeals.find((a) => a.targetId === item.id);
                  const isSubmitting = submittingAppealId === item.id;

                  return (
                    <article
                      key={item.id}
                      style={{
                        border: '1px solid #CBD5E1',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        backgroundColor: '#FFFFFF',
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
                            <code style={{ fontSize: '12px', color: '#475569' }}>
                              {item.publicCode}
                            </code>
                          </div>
                          <strong style={{ fontSize: '15px', color: '#0F172A' }}>
                            {item.title}
                          </strong>
                          <span style={{ fontSize: '12.5px', color: '#64748B' }}>
                            {item.price.formatted} · {item.localityName}, {item.district}
                          </span>
                        </div>

                        {existingAppeal ? (
                          <span
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              backgroundColor: '#EEF2FF',
                              border: '1px solid #A5B4FC',
                              color: '#3730A3',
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
                                border: '1px solid #7459D9',
                                backgroundColor: isFormOpen ? '#F3EFFF' : '#7459D9',
                                color: isFormOpen ? '#5B3FC0' : '#FFFFFF',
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
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          {!item.moderationActionId ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <label
                                htmlFor={`appeal-action-id-${item.id}`}
                                style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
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
                                  border: '1px solid #CBD5E1',
                                  fontSize: '13px',
                                  backgroundColor: '#FFFFFF',
                                }}
                              />
                              <div style={{ fontSize: '12px', color: '#64748B' }}>
                                Don&apos;t have a Moderation Action ID?{' '}
                                <a
                                  href={`mailto:grievance@onwaymarket.in?subject=${encodeURIComponent(`Moderation Appeal for Listing ${item.publicCode}`)}`}
                                  style={{ color: '#5B3FC0', fontWeight: 700, textDecoration: 'underline' }}
                                >
                                  Contact Grievance Support →
                                </a>
                              </div>
                            </div>
                          ) : null}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <label
                              htmlFor={`appeal-reason-${item.id}`}
                              style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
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
                                border: '1px solid #CBD5E1',
                                fontSize: '13px',
                                backgroundColor: '#FFFFFF',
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
                                backgroundColor: '#7459D9',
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
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: '#334155' }}>
                  Submitted Appeals ({appeals.length})
                </h3>
                {appeals.map((appeal) => {
                  const statusStyles: Record<
                    ModerationAppealDto['status'],
                    { bg: string; border: string; color: string }
                  > = {
                    SUBMITTED: { bg: '#EEF2FF', border: '#A5B4FC', color: '#3730A3' },
                    IN_REVIEW: { bg: '#FFFBEB', border: '#FCD34D', color: '#92400E' },
                    UPHELD: { bg: '#FEF2F2', border: '#FCA5A5', color: '#991B1B' },
                    OVERTURNED: { bg: '#ECFDF5', border: '#6EE7B7', color: '#065F46' },
                  };
                  const st = statusStyles[appeal.status] ?? statusStyles.SUBMITTED;
                  return (
                    <article
                      key={appeal.id}
                      style={{
                        border: '1px solid #CBD5E1',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        backgroundColor: '#FFFFFF',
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
                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                              {appeal.actionType.replace('_', ' ')}
                            </span>
                          ) : null}
                          {appeal.targetType ? (
                            <code style={{ fontSize: '11.5px', color: '#64748B' }}>
                              {appeal.targetType}
                            </code>
                          ) : null}
                        </div>

                        <span style={{ fontSize: '12px', color: '#64748B' }}>
                          Submitted {new Date(appeal.createdAt).toLocaleDateString('en-IN')}
                          {appeal.decidedAt
                            ? ` · Decided ${new Date(appeal.decidedAt).toLocaleDateString('en-IN')}`
                            : ''}
                        </span>
                      </div>

                      <div style={{ fontSize: '13.5px', color: '#0F172A', lineHeight: 1.5 }}>
                        <strong>Reason:</strong> {appeal.reasonText}
                      </div>

                      {appeal.decisionNote ? (
                        <div
                          style={{
                            padding: '9px 12px',
                            borderRadius: '8px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            fontSize: '13px',
                            color: '#334155',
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
