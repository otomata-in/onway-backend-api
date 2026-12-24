import { ACTIVE_LISTING_LIMITS } from '@sellox/config';
import type {
  QuotaTier,
  ReferralMilestoneDto,
  ReferralMilestoneStatus,
} from '@sellox/contracts';

const MS_PER_DAY = 86_400_000;

export const REFERRAL_REWARD_CONSTANTS = Object.freeze({
  /** Free monthly ad allowance for every account. */
  BASELINE_FREE_MONTHLY_ADS: 5,
  /** Extra ads / month earned for each qualified referral. */
  ADS_PER_REFERRAL: 5,
  /** Maximum number of referrals that earn rewards (level 50). */
  MAX_REWARD_REFERRALS: 50,
  /** Every N-th referral grants a boost bundle. */
  BOOST_EVERY_N_REFERRALS: 3,
  /** Boost credits granted per boost milestone. */
  BOOST_CREDITS_PER_MILESTONE: 3,
  /** Duration of each free referral boost. */
  M2_BOOST_DURATION_DAYS: 5,
  /** Every reward stays active this long from its own activation date. */
  REWARD_VALIDITY_DAYS: 365,
  LATE_CLAIM_WINDOW_HOURS: 48,
  // Legacy milestone thresholds, used for notification/progress cards.
  M1_REQUIRED_REFERRALS: 1,
  M2_REQUIRED_REFERRALS: 3,
  M3_REQUIRED_REFERRALS: 50,
});

export interface ReferralRewardSnapshot {
  readonly qualifiedReferralsCount: number;
  /** `qualifiedAt` of each QUALIFIED referral (any order). Drives per-reward 1-year expiry. */
  readonly qualifiedAtDates?: readonly Date[] | undefined;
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

export interface ReferralRewardLevel {
  /** 1-based referral number that earned this reward. */
  readonly referralNumber: number;
  readonly activatedAt: Date;
  readonly expiresAt: Date;
  readonly active: boolean;
  readonly extraAds: number;
  readonly boostCredits: number;
}

/**
 * Expands qualified referral dates into per-reward records (v2 rules):
 * each of the first 50 referrals grants +5 ads/month, every 3rd grants 3 boost credits;
 * every reward is active for 1 year from its own activation date.
 */
export function buildReferralRewardLevels(
  qualifiedAtDates: readonly Date[],
  now: Date,
): ReferralRewardLevel[] {
  const sorted = [...qualifiedAtDates].sort((a, b) => a.getTime() - b.getTime());
  const validityMs = REFERRAL_REWARD_CONSTANTS.REWARD_VALIDITY_DAYS * MS_PER_DAY;
  const levels: ReferralRewardLevel[] = [];
  const max = Math.min(sorted.length, REFERRAL_REWARD_CONSTANTS.MAX_REWARD_REFERRALS);
  for (let idx = 0; idx < max; idx += 1) {
    const n = idx + 1;
    const activatedAt = sorted[idx]!;
    const expiresAt = new Date(activatedAt.getTime() + validityMs);
    levels.push({
      referralNumber: n,
      activatedAt,
      expiresAt,
      active: expiresAt.getTime() > now.getTime(),
      extraAds: REFERRAL_REWARD_CONSTANTS.ADS_PER_REFERRAL,
      boostCredits:
        n % REFERRAL_REWARD_CONSTANTS.BOOST_EVERY_N_REFERRALS === 0
          ? REFERRAL_REWARD_CONSTANTS.BOOST_CREDITS_PER_MILESTONE
          : 0,
    });
  }
  return levels;
}

/**
 * Computes effective monthly ad limit and available 5-day boost credits (v2 rules).
 * When `qualifiedAtDates` is omitted, all `qualifiedReferralsCount` referrals are treated as just activated.
 */
export function computeReferralQuota(
  snapshot: ReferralRewardSnapshot,
  now: Date,
): ComputedReferralQuota {
  const isPro = snapshot.quotaTier === 'PRO' || snapshot.isDealer === true;
  const count = Math.max(0, snapshot.qualifiedReferralsCount);
  const dates =
    snapshot.qualifiedAtDates !== undefined
      ? snapshot.qualifiedAtDates
      : Array.from({ length: count }, () => now);
  const levels = buildReferralRewardLevels(dates, now);

  const activeExtraAds = levels.reduce((sum, l) => sum + (l.active ? l.extraAds : 0), 0);
  const nextExpiry = levels
    .filter((l) => l.active)
    .map((l) => l.expiresAt)
    .sort((a, b) => a.getTime() - b.getTime())[0];

  const monthlyAdsBase = isPro ? ACTIVE_LISTING_LIMITS.PRO : REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS;
  const monthlyAdsBonus = isPro ? 0 : activeExtraAds;
  const effectiveMonthlyAdsLimit = isPro ? ACTIVE_LISTING_LIMITS.PRO : monthlyAdsBase + monthlyAdsBonus;

  // Boost credits: used credits are consumed oldest-first, so expired credits absorb usage first.
  const granted = levels.reduce((sum, l) => sum + l.boostCredits, 0);
  const expired = levels.reduce((sum, l) => sum + (l.active ? 0 : l.boostCredits), 0);
  const used = Math.max(0, snapshot.referralBoostCreditsUsed);
  const boostCreditsAvailable = Math.max(0, granted - expired - Math.max(0, used - expired));

  return {
    monthlyAdsBase,
    monthlyAdsBonus,
    monthlyAdsBonusExpiresAt: monthlyAdsBonus > 0 && nextExpiry ? nextExpiry : null,
    effectiveMonthlyAdsLimit,
    boostCreditsTotal: granted,
    boostCreditsUsed: Math.min(used, granted),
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
  _current: Pick<
    ReferralRewardSnapshot,
    | 'monthlyAdLimitBase'
    | 'referralBonusAdsPerMonth'
    | 'referralBonusAdsExpiresAt'
    | 'referralBoostCreditsTotal'
  >,
  _now: Date,
): EvaluatedMilestoneUpdate {
  const capped = Math.min(Math.max(0, qualifiedCount), REFERRAL_REWARD_CONSTANTS.MAX_REWARD_REFERRALS);
  const newlyUnlocked: ('M1_50_ADS' | 'M2_5_BOOSTS_5D' | 'M3_PLUS_10_ADS_3M')[] = [];
  if (capped >= REFERRAL_REWARD_CONSTANTS.M1_REQUIRED_REFERRALS) newlyUnlocked.push('M1_50_ADS');
  if (capped >= REFERRAL_REWARD_CONSTANTS.M2_REQUIRED_REFERRALS) newlyUnlocked.push('M2_5_BOOSTS_5D');
  if (capped >= REFERRAL_REWARD_CONSTANTS.M3_REQUIRED_REFERRALS) newlyUnlocked.push('M3_PLUS_10_ADS_3M');

  return {
    // Informational snapshot columns; live limits are always derived from referral dates.
    nextMonthlyAdLimitBase:
      REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS +
      REFERRAL_REWARD_CONSTANTS.ADS_PER_REFERRAL * capped,
    nextReferralBonusAdsPerMonth: 0,
    nextReferralBonusAdsExpiresAt: null,
    nextReferralBoostCreditsTotal:
      Math.floor(capped / REFERRAL_REWARD_CONSTANTS.BOOST_EVERY_N_REFERRALS) *
      REFERRAL_REWARD_CONSTANTS.BOOST_CREDITS_PER_MILESTONE,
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
  const max = REFERRAL_REWARD_CONSTANTS.MAX_REWARD_REFERRALS;
  const every = REFERRAL_REWARD_CONSTANTS.BOOST_EVERY_N_REFERRALS;
  const capped = Math.min(qualifiedCount, max);
  const boostMilestones = Math.floor(capped / every);
  const nextBoostAt = (boostMilestones + 1) * every;
  const boostsDone = nextBoostAt > Math.floor(max / every) * every;

  return [
    {
      tier: 1,
      key: 'M1_50_ADS',
      requiredReferrals: 1,
      currentProgress: Math.min(qualifiedCount, 1),
      status: capped >= 1 ? 'UNLOCKED' : 'IN_PROGRESS',
      title: {
        en: 'Every friend → +5 ads / month',
        ml: 'ഓരോ സുഹൃത്തിനും → പ്രതിമാസം +5 പരസ്യങ്ങൾ',
      },
      description: {
        en: `You start with 5 free ads a month. Each friend who verifies their phone adds 5 more, up to ${max} friends (${5 + 5 * max} ads / month). Every reward stays active for 1 year.`,
        ml: `ആദ്യം പ്രതിമാസം 5 സൗജന്യ പരസ്യങ്ങൾ. ഫോൺ വെരിഫൈ ചെയ്യുന്ന ഓരോ സുഹൃത്തിനും 5 വീതം കൂടി (പരമാവധി ${max} പേർ). ഓരോ റിവാർഡും 1 വർഷം സജീവം.`,
      },
      expiresAt: bonusExpiresAt ? bonusExpiresAt.toISOString() : null,
    },
    {
      tier: 2,
      key: 'M2_5_BOOSTS_5D',
      requiredReferrals: boostsDone ? Math.floor(max / every) * every : nextBoostAt,
      currentProgress: Math.min(capped, boostsDone ? Math.floor(max / every) * every : nextBoostAt),
      status: capped >= every ? 'UNLOCKED' : 'IN_PROGRESS',
      title: {
        en: 'Every 3rd friend → 3 free boosts (5 days each)',
        ml: 'ഓരോ 3-ാമത്തെ സുഹൃത്തിനും → 3 സൗജന്യ ബൂസ്റ്റ് (5 ദിവസം വീതം)',
      },
      description: {
        en: `Friends 3, 6, 9 … ${Math.floor(max / every) * every} each unlock 3 free 5-day boosts. You have earned ${boostMilestones * 3} so far.`,
        ml: `3, 6, 9 … ${Math.floor(max / every) * every} സുഹൃത്തുക്കൾക്ക് 3 വീതം 5 ദിവസ ബൂസ്റ്റ്. ഇതുവരെ ${boostMilestones * 3} നേടി.`,
      },
      expiresAt: null,
    },
    {
      tier: 3,
      key: 'M3_PLUS_10_ADS_3M',
      requiredReferrals: max,
      currentProgress: capped,
      status: capped >= max ? 'UNLOCKED' : capped > 0 ? 'IN_PROGRESS' : 'LOCKED',
      title: {
        en: `Reach level ${max} → ${5 + 5 * max} ads / month`,
        ml: `ലെവൽ ${max} → പ്രതിമാസം ${5 + 5 * max} പരസ്യങ്ങൾ`,
      },
      description: {
        en: `${capped} of ${max} friends referred.`,
        ml: `${max}-ൽ ${capped} സുഹൃത്തുക്കളെ ക്ഷണിച്ചു.`,
      },
      expiresAt: null,
    },
  ];
}
