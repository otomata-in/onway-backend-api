import { ACTIVE_LISTING_LIMITS } from '@sellox/config';
import type {
  QuotaTier,
  ReferralMilestoneDto,
  ReferralMilestoneStatus,
} from '@sellox/contracts';

const MS_PER_DAY = 86_400_000;

export const REFERRAL_REWARD_CONSTANTS = Object.freeze({
  BASELINE_FREE_MONTHLY_ADS: 20,
  M1_REQUIRED_REFERRALS: 1,
  M1_MONTHLY_ADS_LIMIT: 50,
  M2_REQUIRED_REFERRALS: 3,
  M2_BOOST_CREDITS_GRANTED: 5,
  M2_BOOST_DURATION_DAYS: 5,
  M3_REQUIRED_REFERRALS: 5,
  M3_EXTRA_MONTHLY_ADS: 10,
  M3_DURATION_DAYS: 90, // 3 months (90 days)
  LATE_CLAIM_WINDOW_HOURS: 48,
});

export interface ReferralRewardSnapshot {
  readonly qualifiedReferralsCount: number;
  readonly quotaTier?: QuotaTier;
  readonly isDealer?: boolean;
  readonly monthlyAdLimitBase: number;
  readonly referralBonusAdsPerMonth: number;
  readonly referralBonusAdsExpiresAt: Date | null;
  readonly referralBoostCreditsTotal: number;
  readonly referralBoostCreditsUsed: number;
}

export interface ComputedReferralQuota {
  readonly monthlyAdsBase: number;
  readonly monthlyAdsBonus: number;
  readonly monthlyAdsBonusExpiresAt: Date | null;
  readonly effectiveMonthlyAdsLimit: number;
  readonly boostCreditsTotal: number;
  readonly boostCreditsUsed: number;
  readonly boostCreditsAvailable: number;
  readonly boostDurationDays: number;
}

export interface EvaluatedMilestoneUpdate {
  readonly nextMonthlyAdLimitBase: number;
  readonly nextReferralBonusAdsPerMonth: number;
  readonly nextReferralBonusAdsExpiresAt: Date | null;
  readonly nextReferralBoostCreditsTotal: number;
  readonly newlyUnlockedMilestones: readonly ('M1_50_ADS' | 'M2_5_BOOSTS_5D' | 'M3_PLUS_10_ADS_3M')[];
}

const CROCKFORD_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates an unambiguous uppercase referral code (`SX-XXXXXX`).
 */
export function generateReferralCode(seedBytes?: Uint8Array): string {
  const bytes = seedBytes ?? globalThis.crypto.getRandomValues(new Uint8Array(6));
  let code = 'SX-';
  for (let i = 0; i < 6; i += 1) {
    const b = bytes[i] ?? Math.floor(Math.random() * 256);
    code += CROCKFORD_ALPHABET[b % CROCKFORD_ALPHABET.length]!;
  }
  return code;
}

/**
 * Normalizes user-entered referral codes (`sx-abc123`, `ABC123`, `SX-ABC123` -> `SX-ABC123`).
 */
export function normalizeReferralCodeInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('SX-')) {
    return cleaned;
  }
  if (cleaned.startsWith('SX') && cleaned.length >= 8) {
    return `SX-${cleaned.slice(2)}`;
  }
  return `SX-${cleaned}`;
}

/**
 * Masks an invitee's display name for zero-PII display in the referrer's activity feed.
 */
export function maskInviteeDisplayName(displayName: string): string {
  const trimmed = displayName.trim();
  if (trimmed.length <= 2) {
    return `${trimmed.slice(0, 1) || 'U'}***`;
  }
  const firstWord = trimmed.split(/\s+/)[0] ?? trimmed;
  if (firstWord.length <= 2) {
    return `${firstWord[0]}***`;
  }
  return `${firstWord.slice(0, 2)}***${firstWord.slice(-1)}`;
}

/**
 * Computes effective monthly & concurrent active listing limits and available 5-day boost credits.
 */
export function computeReferralQuota(
  snapshot: ReferralRewardSnapshot,
  now: Date,
): ComputedReferralQuota {
  const isPro = snapshot.quotaTier === 'PRO' || snapshot.isDealer === true;
  const qualified = Math.max(0, snapshot.qualifiedReferralsCount);

  const m1Unlocked =
    qualified >= REFERRAL_REWARD_CONSTANTS.M1_REQUIRED_REFERRALS ||
    snapshot.monthlyAdLimitBase >= REFERRAL_REWARD_CONSTANTS.M1_MONTHLY_ADS_LIMIT;

  const monthlyAdsBase = isPro
    ? ACTIVE_LISTING_LIMITS.PRO
    : m1Unlocked
      ? Math.max(snapshot.monthlyAdLimitBase, REFERRAL_REWARD_CONSTANTS.M1_MONTHLY_ADS_LIMIT)
      : Math.max(snapshot.monthlyAdLimitBase, REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS);

  const bonusActive =
    !isPro &&
    snapshot.referralBonusAdsPerMonth > 0 &&
    snapshot.referralBonusAdsExpiresAt !== null &&
    snapshot.referralBonusAdsExpiresAt.getTime() > now.getTime();

  const monthlyAdsBonus = bonusActive ? snapshot.referralBonusAdsPerMonth : 0;
  const effectiveMonthlyAdsLimit = isPro
    ? ACTIVE_LISTING_LIMITS.PRO
    : monthlyAdsBase + monthlyAdsBonus;

  const boostCreditsTotal = Math.max(
    snapshot.referralBoostCreditsTotal,
    qualified >= REFERRAL_REWARD_CONSTANTS.M2_REQUIRED_REFERRALS
      ? REFERRAL_REWARD_CONSTANTS.M2_BOOST_CREDITS_GRANTED
      : 0,
  );
  const boostCreditsUsed = Math.max(0, snapshot.referralBoostCreditsUsed);
  const boostCreditsAvailable = Math.max(0, boostCreditsTotal - boostCreditsUsed);

  return {
    monthlyAdsBase,
    monthlyAdsBonus,
    monthlyAdsBonusExpiresAt: bonusActive ? snapshot.referralBonusAdsExpiresAt : null,
    effectiveMonthlyAdsLimit,
    boostCreditsTotal,
    boostCreditsUsed,
    boostCreditsAvailable,
    boostDurationDays: REFERRAL_REWARD_CONSTANTS.M2_BOOST_DURATION_DAYS,
  };
}

/**
 * Idempotently evaluates which referral reward milestones should be persisted on the referrer's User row
 * after their qualified referral count increases.
 *
 * Milestone 1 (1st referral): Up to 50 ads / month
 * Milestone 2 (2nd & 3rd referrals -> 3 total): 5 Free Ad Boosts (5 days each)
 * Milestone 3 (4th & 5th referrals -> 5 total): +10 Extra Ads / month (60/mo total) for 3 months (90 days)
 */
export function evaluateReferralMilestones(
  qualifiedCount: number,
  current: Pick<
    ReferralRewardSnapshot,
    | 'monthlyAdLimitBase'
    | 'referralBonusAdsPerMonth'
    | 'referralBonusAdsExpiresAt'
    | 'referralBoostCreditsTotal'
  >,
  now: Date,
): EvaluatedMilestoneUpdate {
  const newlyUnlocked: ('M1_50_ADS' | 'M2_5_BOOSTS_5D' | 'M3_PLUS_10_ADS_3M')[] = [];

  let nextBase = Math.max(
    current.monthlyAdLimitBase,
    REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS,
  );
  if (
    qualifiedCount >= REFERRAL_REWARD_CONSTANTS.M1_REQUIRED_REFERRALS &&
    nextBase < REFERRAL_REWARD_CONSTANTS.M1_MONTHLY_ADS_LIMIT
  ) {
    nextBase = REFERRAL_REWARD_CONSTANTS.M1_MONTHLY_ADS_LIMIT;
    newlyUnlocked.push('M1_50_ADS');
  }

  let nextBoostTotal = current.referralBoostCreditsTotal;
  if (
    qualifiedCount >= REFERRAL_REWARD_CONSTANTS.M2_REQUIRED_REFERRALS &&
    nextBoostTotal < REFERRAL_REWARD_CONSTANTS.M2_BOOST_CREDITS_GRANTED
  ) {
    nextBoostTotal = REFERRAL_REWARD_CONSTANTS.M2_BOOST_CREDITS_GRANTED;
    newlyUnlocked.push('M2_5_BOOSTS_5D');
  }

  let nextBonusAds = current.referralBonusAdsPerMonth;
  let nextBonusExpiresAt = current.referralBonusAdsExpiresAt;
  if (
    qualifiedCount >= REFERRAL_REWARD_CONSTANTS.M3_REQUIRED_REFERRALS &&
    current.referralBonusAdsExpiresAt === null
  ) {
    nextBonusAds = REFERRAL_REWARD_CONSTANTS.M3_EXTRA_MONTHLY_ADS;
    nextBonusExpiresAt = new Date(
      now.getTime() + REFERRAL_REWARD_CONSTANTS.M3_DURATION_DAYS * MS_PER_DAY,
    );
    newlyUnlocked.push('M3_PLUS_10_ADS_3M');
  }

  return {
    nextMonthlyAdLimitBase: nextBase,
    nextReferralBonusAdsPerMonth: nextBonusAds,
    nextReferralBonusAdsExpiresAt: nextBonusExpiresAt,
    nextReferralBoostCreditsTotal: nextBoostTotal,
    newlyUnlockedMilestones: newlyUnlocked,
  };
}

/**
 * Builds the 3 bilingual milestone progress cards returned by `GET /v1/me/referrals`.
 */
export function buildReferralMilestonesDto(
  qualifiedCount: number,
  bonusExpiresAt: Date | null,
): [ReferralMilestoneDto, ReferralMilestoneDto, ReferralMilestoneDto] {
  const statusFor = (required: number, prevRequired: number): ReferralMilestoneStatus => {
    if (qualifiedCount >= required) return 'UNLOCKED';
    if (qualifiedCount >= prevRequired) return 'IN_PROGRESS';
    return 'LOCKED';
  };

  return [
    {
      tier: 1,
      key: 'M1_50_ADS',
      requiredReferrals: REFERRAL_REWARD_CONSTANTS.M1_REQUIRED_REFERRALS,
      currentProgress: Math.min(qualifiedCount, REFERRAL_REWARD_CONSTANTS.M1_REQUIRED_REFERRALS),
      status: statusFor(1, 0),
      title: {
        en: 'Refer 1st Friend → 50 Ads / Month',
        ml: '1 സുഹൃത്തിനെ ക്ഷണിക്കൂ → പ്രതിമാസം 50 പരസ്യങ്ങൾ',
      },
      description: {
        en: 'Invite 1 verified friend to unlock up to 50 ads per month (up from 20).',
        ml: 'ഒരു സുഹൃത്ത് ഫോൺ വെരിഫൈ ചെയ്താൽ പ്രതിമാസം 50 പരസ്യങ്ങൾ വരെ സൗജന്യമായി പോസ്റ്റ് ചെയ്യാം.',
      },
      expiresAt: null,
    },
    {
      tier: 2,
      key: 'M2_5_BOOSTS_5D',
      requiredReferrals: REFERRAL_REWARD_CONSTANTS.M2_REQUIRED_REFERRALS,
      currentProgress: Math.min(qualifiedCount, REFERRAL_REWARD_CONSTANTS.M2_REQUIRED_REFERRALS),
      status: statusFor(3, 1),
      title: {
        en: 'Refer Next 2 Friends (3 Total) → 5 Free Ad Boosts (5 Days Each)',
        ml: 'അടുത്ത 2 പേരെ ക്ഷണിക്കൂ (ആകെ 3) → 5 പരസ്യങ്ങൾക്ക് 5 ദിവസത്തെ സൗജന്യ ബൂസ്റ്റ്',
      },
      description: {
        en: 'Invite 2 more friends to boost up to 5 ads for 5 days each with Top Promoted visibility.',
        ml: '2 സുഹൃത്തുക്കളെ കൂടി ചേർത്താൽ 5 പരസ്യങ്ങൾ 5 ദിവസം വീതം സൗജന്യമായി ബൂസ്റ്റ് ചെയ്യാം.',
      },
      expiresAt: null,
    },
    {
      tier: 3,
      key: 'M3_PLUS_10_ADS_3M',
      requiredReferrals: REFERRAL_REWARD_CONSTANTS.M3_REQUIRED_REFERRALS,
      currentProgress: Math.min(qualifiedCount, REFERRAL_REWARD_CONSTANTS.M3_REQUIRED_REFERRALS),
      status: statusFor(5, 3),
      title: {
        en: 'Refer 4th & 5th Friends (5 Total) → +10 Extra Ads / Month for 3 Months',
        ml: '4-ഉം 5-ഉം പേരെ ക്ഷണിക്കൂ (ആകെ 5) → 3 മാസത്തേക്ക് പ്രതിമാസം +10 പരസ്യങ്ങൾ കൂടി',
      },
      description: {
        en: 'Unlock 60 ads/month capacity (+10 extra ads/month) for a full 3 months.',
        ml: '3 മാസത്തേക്ക് പ്രതിമാസം 10 അധിക പരസ്യങ്ങൾ കൂടി (ആകെ 60 പരസ്യങ്ങൾ/മാസം) അൺലോക്ക് ചെയ്യൂ.',
      },
      expiresAt: bonusExpiresAt ? bonusExpiresAt.toISOString() : null,
    },
  ];
}

