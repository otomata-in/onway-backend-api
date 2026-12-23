import crypto from 'node:crypto';
import { BRAND_CONSTANTS } from '@sellox/config';
import {
  type ClaimReferralCodeResponse,
  type MeReferralsDashboardDto,
  type PublicReferralCodeLookupDto,
  REFERRAL_CODE_REGEX,
  type RedeemReferralBoostResponse,
  type ReferralStatus,
} from '@sellox/contracts';
import type { Prisma, PrismaClient, QuotaTier } from '@sellox/db';
import {
  REFERRAL_REWARD_CONSTANTS,
  buildReferralMilestonesDto,
  computeReferralQuota,
  evaluateReferralMilestones,
  generateReferralCode,
  maskInviteeDisplayName,
  normalizeReferralCodeInput,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export type PrismaTxOrClient = Prisma.TransactionClient | PrismaClient;

export interface ReferralsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly now?: () => Date;
}

interface RawLockedUserReferralRow {
  readonly id: string;
  readonly quotaTier: QuotaTier;
  readonly isDealer: boolean;
  readonly monthlyAdLimitBase: number;
  readonly referralBonusAdsPerMonth: number;
  readonly referralBonusAdsExpiresAt: Date | null;
  readonly referralBoostCreditsTotal: number;
  readonly referralBoostCreditsUsed: number;
}

function extractFirstName(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return 'Friend';
  }
  const firstWord = trimmed.split(/\s+/)[0] ?? trimmed;
  return firstWord.slice(0, 60) || 'Friend';
}

function buildMilestoneNotificationPayload(
  milestone: 'M1_50_ADS' | 'M2_5_BOOSTS_5D' | 'M3_PLUS_10_ADS_3M',
  referrerUserId: string,
): {
  readonly titleEn: string;
  readonly titleMl: string;
  readonly bodyEn: string;
  readonly bodyMl: string;
  readonly dedupKey: string;
} {
  switch (milestone) {
    case 'M1_50_ADS':
      return {
        titleEn: 'Referral Milestone 1 Unlocked: 50 Ads / Month!',
        titleMl: 'റഫറൽ മൈൽസ്റ്റോൺ 1 അൺലോക്ക് ചെയ്തു: പ്രതിമാസം 50 പരസ്യങ്ങൾ!',
        bodyEn:
          'Your first invited friend verified their phone! You can now post up to 50 ads per month on Sell-Ox.',
        bodyMl:
          'നിങ്ങൾ ക്ഷണിച്ച ആദ്യ സുഹൃത്ത് ഫോൺ വെരിഫൈ ചെയ്തു! ഇനി പ്രതിമാസം 50 പരസ്യങ്ങൾ വരെ സൗജന്യമായി പോസ്റ്റ് ചെയ്യാം.',
        dedupKey: `referral_milestone:${referrerUserId}:M1_50_ADS`,
      };
    case 'M2_5_BOOSTS_5D':
      return {
        titleEn: 'Referral Milestone 2 Unlocked: 5 Free 5-Day Boosts!',
        titleMl: 'റഫറൽ മൈൽസ്റ്റോൺ 2 അൺലോക്ക് ചെയ്തു: 5 സൗജന്യ 5-ദിവസ ബൂസ്റ്റുകൾ!',
        bodyEn:
          '3 friends joined with your code! You unlocked 5 free 5-day ad boost credits to promote your listings.',
        bodyMl:
          '3 സുഹൃത്തുക്കൾ ചേർന്നു! നിങ്ങളുടെ പരസ്യങ്ങൾ പ്രൊമോട്ട് ചെയ്യാൻ 5 ദിവസത്തെ 5 സൗജന്യ ആഡ് ബൂസ്റ്റുകൾ ലഭിച്ചിരിക്കുന്നു.',
        dedupKey: `referral_milestone:${referrerUserId}:M2_5_BOOSTS_5D`,
      };
    case 'M3_PLUS_10_ADS_3M':
      return {
        titleEn: 'Referral Milestone 3 Unlocked: +10 Extra Ads/Month for 3 Months!',
        titleMl:
          'റഫറൽ മൈൽസ്റ്റോൺ 3 അൺലോക്ക് ചെയ്തു: 3 മാസത്തേക്ക് പ്രതിമാസം +10 പരസ്യങ്ങൾ!',
        bodyEn:
          '5 friends joined with your code! Enjoy 60 ads/month (+10 bonus ads/month) for the next 3 months.',
        bodyMl:
          '5 സുഹൃത്തുക്കൾ ചേർന്നു! അടുത്ത 3 മാസത്തേക്ക് പ്രതിമാസം 60 പരസ്യങ്ങൾ വരെ (+10 അധിക പരസ്യങ്ങൾ) പോസ്റ്റ് ചെയ്യാം.',
        dedupKey: `referral_milestone:${referrerUserId}:M3_PLUS_10_ADS_3M`,
      };
  }
}

async function lockReferrerUserForUpdate(
  tx: PrismaTxOrClient,
  referrerUserId: string,
): Promise<RawLockedUserReferralRow | null> {
  if (typeof tx.$queryRaw === 'function') {
    try {
      const rows = await tx.$queryRaw<RawLockedUserReferralRow[]>`
        SELECT
          id,
          quota_tier AS "quotaTier",
          is_dealer AS "isDealer",
          monthly_ad_limit_base AS "monthlyAdLimitBase",
          referral_bonus_ads_per_month AS "referralBonusAdsPerMonth",
          referral_bonus_ads_expires_at AS "referralBonusAdsExpiresAt",
          referral_boost_credits_total AS "referralBoostCreditsTotal",
          referral_boost_credits_used AS "referralBoostCreditsUsed"
        FROM public.users
        WHERE id = ${referrerUserId}::uuid
        FOR UPDATE
      `;
      if (rows[0] && typeof rows[0].id === 'string') {
        return rows[0];
      }
    } catch {
      // Fallback for in-memory test doubles where $queryRaw returns a generic stub
    }
  }

  const fallback = await tx.user.findUnique({
    where: { id: referrerUserId },
    select: {
      id: true,
      quotaTier: true,
      isDealer: true,
      monthlyAdLimitBase: true,
      referralBonusAdsPerMonth: true,
      referralBonusAdsExpiresAt: true,
      referralBoostCreditsTotal: true,
      referralBoostCreditsUsed: true,
    },
  });

  if (!fallback) {
    return null;
  }

  return {
    id: fallback.id,
    quotaTier: fallback.quotaTier ?? 'FREE',
    isDealer: fallback.isDealer ?? false,
    monthlyAdLimitBase:
      fallback.monthlyAdLimitBase ?? REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS,
    referralBonusAdsPerMonth: fallback.referralBonusAdsPerMonth ?? 0,
    referralBonusAdsExpiresAt: fallback.referralBonusAdsExpiresAt ?? null,
    referralBoostCreditsTotal: fallback.referralBoostCreditsTotal ?? 0,
    referralBoostCreditsUsed: fallback.referralBoostCreditsUsed ?? 0,
  };
}

/**
 * Reconciles a referrer's persisted milestone columns (`monthlyAdLimitBase`,
 * `referralBonusAdsPerMonth`, `referralBonusAdsExpiresAt`, `referralBoostCreditsTotal`)
 * against their actual `QUALIFIED` referral count and emits bilingual `SYSTEM` notifications
 * for any newly unlocked milestones.
 */
export async function reconcileReferrerMilestonesTx(
  tx: PrismaTxOrClient,
  referrerUserId: string,
  now: Date,
): Promise<{
  readonly qualifiedCount: number;
  readonly referrer: RawLockedUserReferralRow;
}> {
  const lockedReferrer = await lockReferrerUserForUpdate(tx, referrerUserId);
  if (!lockedReferrer) {
    throw new ApiHttpError('NOT_FOUND', 'Referrer user not found');
  }

  const qualifiedCount =
    typeof tx.referral?.count === 'function'
      ? await tx.referral.count({
          where: {
            referrerUserId,
            status: 'QUALIFIED',
          },
        })
      : 0;

  const evaluated = evaluateReferralMilestones(
    qualifiedCount,
    {
      monthlyAdLimitBase: lockedReferrer.monthlyAdLimitBase,
      referralBonusAdsPerMonth: lockedReferrer.referralBonusAdsPerMonth,
      referralBonusAdsExpiresAt: lockedReferrer.referralBonusAdsExpiresAt,
      referralBoostCreditsTotal: lockedReferrer.referralBoostCreditsTotal,
    },
    now,
  );

  const changed =
    evaluated.nextMonthlyAdLimitBase !== lockedReferrer.monthlyAdLimitBase ||
    evaluated.nextReferralBonusAdsPerMonth !== lockedReferrer.referralBonusAdsPerMonth ||
    (evaluated.nextReferralBonusAdsExpiresAt?.getTime() ?? null) !==
      (lockedReferrer.referralBonusAdsExpiresAt?.getTime() ?? null) ||
    evaluated.nextReferralBoostCreditsTotal !== lockedReferrer.referralBoostCreditsTotal;

  let updatedReferrer: RawLockedUserReferralRow = lockedReferrer;
  if (changed) {
    await tx.user.update({
      where: { id: referrerUserId },
      data: {
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
      },
    });
    updatedReferrer = {
      ...lockedReferrer,
      monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
      referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
      referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
      referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
    };
  }

  if (evaluated.newlyUnlockedMilestones.length > 0) {
    for (const milestone of evaluated.newlyUnlockedMilestones) {
      const notif = buildMilestoneNotificationPayload(milestone, referrerUserId);
      if (typeof tx.notification?.upsert === 'function') {
        await tx.notification.upsert({
          where: {
            userId_dedupKey: {
              userId: referrerUserId,
              dedupKey: notif.dedupKey,
            },
          },
          update: {},
          create: {
            userId: referrerUserId,
            type: 'SYSTEM',
            titleEn: notif.titleEn,
            titleMl: notif.titleMl,
            bodyEn: notif.bodyEn,
            bodyMl: notif.bodyMl,
            deepLink: 'sellox://me/referrals',
            dataJson: {
              kind: 'REFERRAL_MILESTONE_UNLOCKED',
              milestone,
              qualifiedReferralsCount: qualifiedCount,
            },
            dedupKey: notif.dedupKey,
          },
        });
      } else if (typeof tx.notification?.create === 'function') {
        await tx.notification.create({
          data: {
            userId: referrerUserId,
            type: 'SYSTEM',
            titleEn: notif.titleEn,
            titleMl: notif.titleMl,
            bodyEn: notif.bodyEn,
            bodyMl: notif.bodyMl,
            deepLink: 'sellox://me/referrals',
            dataJson: {
              kind: 'REFERRAL_MILESTONE_UNLOCKED',
              milestone,
              qualifiedReferralsCount: qualifiedCount,
            },
            dedupKey: notif.dedupKey,
          },
        });
      }
    }
  }

  return {
    qualifiedCount,
    referrer: updatedReferrer,
  };
}

/**
 * Generates a collision-checked `SX-XXXXXX` referral code when calling `user.create`.
 */
export async function generateUniqueReferralCodeTx(
  tx: PrismaTxOrClient,
  maxAttempts = 6,
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generateReferralCode();
    if (typeof tx.user?.findUnique !== 'function') {
      return candidate;
    }
    try {
      const collision = await tx.user.findUnique({
        where: { referralCode: candidate },
        select: { id: true },
      });
      if (!collision) {
        return candidate;
      }
    } catch {
      return candidate;
    }
  }
  return generateReferralCode();
}

/**
 * Ensures the user has a persisted unique `referralCode` (`SX-XXXXXX`).
 */
export async function ensureUserReferralCode(
  txOrPrisma: PrismaTxOrClient,
  userId: string,
): Promise<string> {
  const existing = await txOrPrisma.user.findUnique({
    where: { id: userId },
    select: { id: true, referralCode: true },
  });
  if (!existing) {
    throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
  }
  if (existing.referralCode && existing.referralCode.trim().length > 0) {
    return existing.referralCode;
  }

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = await generateUniqueReferralCodeTx(txOrPrisma, 3);
    try {
      const updated = await txOrPrisma.user.update({
        where: { id: userId },
        data: { referralCode: candidate },
        select: { referralCode: true },
      });
      if (updated.referralCode) {
        return updated.referralCode;
      }
      return candidate;
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'P2002' && attempt < 5) {
        continue;
      }
      throw err;
    }
  }

  throw new ApiHttpError('INTERNAL_ERROR', 'Failed to provision unique referral code');
}

export interface ApplyReferralCodeTxOptions {
  readonly tx: PrismaTxOrClient;
  readonly inviteeUserId: string;
  readonly rawReferralCode: string;
  readonly now: Date;
  readonly enforceLateClaimWindow: boolean;
}

export interface ApplyReferralCodeTxResult {
  readonly status: ReferralStatus;
  readonly referralCode: string;
  readonly referrerUserId: string;
}

/**
 * Validates anti-fraud rules, links `invitee -> referrer`, inserts the `Referral` record,
 * and evaluates/grants referrer milestones if the invitee is phone-verified.
 */
export async function applyReferralCodeTx(
  options: ApplyReferralCodeTxOptions,
): Promise<ApplyReferralCodeTxResult> {
  const { tx, inviteeUserId, rawReferralCode, now, enforceLateClaimWindow } = options;

  if (typeof tx.referral?.findUnique !== 'function') {
    throw new ApiHttpError('INTERNAL_ERROR', 'Referral store is unavailable');
  }

  const normalizedCode = normalizeReferralCodeInput(rawReferralCode);
  if (!normalizedCode || !REFERRAL_CODE_REGEX.test(normalizedCode)) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Invalid referral code format',
      {
        details: [
          {
            field: 'referralCode',
            issue: 'invalid_format',
            message: 'Referral code must look like SX-XXXXXX',
          },
        ],
      },
    );
  }

  const invitee = await tx.user.findUnique({
    where: { id: inviteeUserId },
    select: {
      id: true,
      phoneE164: true,
      phoneVerified: true,
      referredByUserId: true,
      createdAt: true,
      status: true,
      deletedAt: true,
    },
  });

  if (!invitee || invitee.status !== 'ACTIVE' || invitee.deletedAt !== null) {
    throw new ApiHttpError('FORBIDDEN', 'Invitee account is not active');
  }

  if (invitee.referredByUserId !== null && invitee.referredByUserId !== undefined) {
    throw new ApiHttpError(
      'CONFLICT',
      'A referral code has already been claimed on this account',
    );
  }

  const existingReferralRow = await tx.referral.findUnique({
    where: { inviteeUserId },
    select: { id: true },
  });
  if (existingReferralRow) {
    throw new ApiHttpError(
      'CONFLICT',
      'A referral code has already been claimed on this account',
    );
  }

  if (enforceLateClaimWindow && invitee.createdAt instanceof Date) {
    const maxWindowMs =
      REFERRAL_REWARD_CONSTANTS.LATE_CLAIM_WINDOW_HOURS * MS_PER_HOUR;
    const ageMs = now.getTime() - invitee.createdAt.getTime();
    if (ageMs > maxWindowMs) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Referral codes can only be claimed within ${REFERRAL_REWARD_CONSTANTS.LATE_CLAIM_WINDOW_HOURS} hours of signing up`,
        {
          details: [
            {
              field: 'referralCode',
              issue: 'claim_window_expired',
              message: `Account is older than ${REFERRAL_REWARD_CONSTANTS.LATE_CLAIM_WINDOW_HOURS} hours`,
            },
          ],
        },
      );
    }
  }

  const referrer = await tx.user.findUnique({
    where: { referralCode: normalizedCode },
    select: {
      id: true,
      referralCode: true,
      phoneE164: true,
      referredByUserId: true,
      status: true,
      deletedAt: true,
    },
  });

  if (
    !referrer ||
    referrer.status !== 'ACTIVE' ||
    (referrer.deletedAt !== null && referrer.deletedAt !== undefined)
  ) {
    throw new ApiHttpError('NOT_FOUND', 'Referral code not found');
  }

  if (referrer.id === invitee.id) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'You cannot claim your own referral code',
      {
        details: [
          {
            field: 'referralCode',
            issue: 'self_referral',
            message: 'Self-referrals are not allowed',
          },
        ],
      },
    );
  }

  if (
    invitee.phoneE164 &&
    referrer.phoneE164 &&
    invitee.phoneE164 === referrer.phoneE164
  ) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Self-referral with matching phone number is not allowed',
      {
        details: [
          {
            field: 'referralCode',
            issue: 'matching_phone',
            message: 'Referrer and invitee cannot share the same phone number',
          },
        ],
      },
    );
  }

  if (referrer.referredByUserId === invitee.id) {
    throw new ApiHttpError(
      'CONFLICT',
      'Circular referrals between two accounts are not permitted',
    );
  }

  const status: ReferralStatus = invitee.phoneVerified ? 'QUALIFIED' : 'PENDING_PHONE';
  const canonicalCode = referrer.referralCode ?? normalizedCode;

  await tx.referral.create({
    data: {
      referrerUserId: referrer.id,
      inviteeUserId: invitee.id,
      referralCodeUsed: canonicalCode,
      status,
      qualifiedAt: status === 'QUALIFIED' ? now : null,
    },
  });

  await tx.user.update({
    where: { id: invitee.id },
    data: {
      referredByUserId: referrer.id,
    },
  });

  if (status === 'QUALIFIED') {
    await reconcileReferrerMilestonesTx(tx, referrer.id, now);
  }

  return {
    status,
    referralCode: canonicalCode,
    referrerUserId: referrer.id,
  };
}

/**
 * Transitions a `PENDING_PHONE` referral to `QUALIFIED` once an invitee (e.g. Google sign-up user)
 * verifies their phone number, and updates the referrer's unlocked milestones.
 */
export async function qualifyPendingReferralIfPhoneVerifiedTx(
  tx: PrismaTxOrClient,
  inviteeUserId: string,
  now: Date,
): Promise<boolean> {
  if (typeof tx.referral?.findUnique !== 'function') {
    return false;
  }

  const invitee = await tx.user.findUnique({
    where: { id: inviteeUserId },
    select: {
      id: true,
      phoneE164: true,
      phoneVerified: true,
      referredByUserId: true,
    },
  });

  if (!invitee || !invitee.phoneVerified) {
    return false;
  }

  const pendingReferral = await tx.referral.findUnique({
    where: { inviteeUserId },
    select: {
      id: true,
      referrerUserId: true,
      status: true,
    },
  });

  if (!pendingReferral || pendingReferral.status !== 'PENDING_PHONE') {
    return false;
  }

  const referrer = await tx.user.findUnique({
    where: { id: pendingReferral.referrerUserId },
    select: {
      id: true,
      phoneE164: true,
      status: true,
      deletedAt: true,
    },
  });

  if (
    !referrer ||
    referrer.status !== 'ACTIVE' ||
    (referrer.deletedAt !== null && referrer.deletedAt !== undefined)
  ) {
    return false;
  }

  // Anti-fraud check in case the phone added later equals the referrer's phone
  if (
    invitee.phoneE164 &&
    referrer.phoneE164 &&
    invitee.phoneE164 === referrer.phoneE164
  ) {
    return false;
  }

  await tx.referral.update({
    where: { id: pendingReferral.id },
    data: {
      status: 'QUALIFIED',
      qualifiedAt: now,
    },
  });

  await reconcileReferrerMilestonesTx(tx, referrer.id, now);
  return true;
}

export class ReferralsApiService {
  private readonly prisma: PrismaClient;
  private readonly now: () => Date;

  constructor(deps: ReferralsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.now = deps.now ?? (() => new Date());
  }

  public async lookupPublicCode(rawCode: string): Promise<PublicReferralCodeLookupDto> {
    const normalized = normalizeReferralCodeInput(rawCode);
    if (!normalized || !REFERRAL_CODE_REGEX.test(normalized)) {
      throw new ApiHttpError('NOT_FOUND', 'Referral code not found');
    }

    const inviter = await this.prisma.user.findUnique({
      where: { referralCode: normalized },
      select: {
        referralCode: true,
        displayName: true,
        status: true,
        deletedAt: true,
      },
    });

    if (
      !inviter ||
      inviter.status !== 'ACTIVE' ||
      (inviter.deletedAt !== null && inviter.deletedAt !== undefined) ||
      !inviter.referralCode
    ) {
      throw new ApiHttpError('NOT_FOUND', 'Referral code not found');
    }

    const inviterFirstName = extractFirstName(inviter.displayName);

    return {
      referralCode: inviter.referralCode,
      valid: true,
      inviterFirstName,
      headline: {
        en: `${inviterFirstName} invited you to buy & sell locally on Sell-Ox!`,
        ml: `സെൽ-ഓക്സിൽ പ്രാദേശികമായി വാങ്ങാനും വിൽക്കാനും ${inviterFirstName} നിങ്ങളെ ക്ഷണിക്കുന്നു!`,
      },
    };
  }

  public async getMyReferralsDashboard(userId: string): Promise<MeReferralsDashboardDto> {
    const now = this.now();
    const referralCode = await ensureUserReferralCode(this.prisma, userId);

    const reconciled = await this.prisma.$transaction(async (tx) => {
      return reconcileReferrerMilestonesTx(tx, userId, now);
    });

    const userRow = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        createdAt: true,
        referredByUserId: true,
        referredBy: {
          select: {
            referralCode: true,
          },
        },
      },
    });

    if (!userRow || userRow.status !== 'ACTIVE') {
      throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
    }

    const since30d = new Date(now.getTime() - 30 * MS_PER_DAY);

    const [
      pendingReferralsCount,
      recentReferralRows,
      existingInviteeReferral,
      publishedLast30dCount,
      currentlyActiveCount,
    ] = await Promise.all([
      typeof this.prisma.referral?.count === 'function'
        ? this.prisma.referral.count({
            where: {
              referrerUserId: userId,
              status: 'PENDING_PHONE',
            },
          })
        : Promise.resolve(0),
      typeof this.prisma.referral?.findMany === 'function'
        ? this.prisma.referral.findMany({
            where: { referrerUserId: userId },
            orderBy: { createdAt: 'desc' },
            take: 25,
            include: {
              invitee: {
                select: {
                  displayName: true,
                },
              },
            },
          })
        : Promise.resolve([]),
      typeof this.prisma.referral?.findUnique === 'function'
        ? this.prisma.referral.findUnique({
            where: { inviteeUserId: userId },
            select: { referralCodeUsed: true },
          })
        : Promise.resolve(null),
      typeof this.prisma.listing?.count === 'function'
        ? this.prisma.listing.count({
            where: {
              sellerId: userId,
              deletedAt: null,
              publishedAt: { gte: since30d },
            },
          })
        : Promise.resolve(0),
      typeof this.prisma.listing?.count === 'function'
        ? this.prisma.listing.count({
            where: {
              sellerId: userId,
              deletedAt: null,
              status: { in: ['ACTIVE', 'RESERVED'] },
            },
          })
        : Promise.resolve(0),
    ]);

    const computed = computeReferralQuota(
      {
        qualifiedReferralsCount: reconciled.qualifiedCount,
        quotaTier: reconciled.referrer.quotaTier,
        isDealer: reconciled.referrer.isDealer,
        monthlyAdLimitBase: reconciled.referrer.monthlyAdLimitBase,
        referralBonusAdsPerMonth: reconciled.referrer.referralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: reconciled.referrer.referralBonusAdsExpiresAt,
        referralBoostCreditsTotal: reconciled.referrer.referralBoostCreditsTotal,
        referralBoostCreditsUsed: reconciled.referrer.referralBoostCreditsUsed,
      },
      now,
    );

    const monthlyAdsUsed = Math.max(publishedLast30dCount, currentlyActiveCount);
    const maxClaimAgeMs =
      REFERRAL_REWARD_CONSTANTS.LATE_CLAIM_WINDOW_HOURS * MS_PER_HOUR;
    const withinClaimWindow =
      now.getTime() - userRow.createdAt.getTime() <= maxClaimAgeMs;
    const alreadyClaimed =
      userRow.referredByUserId !== null || existingInviteeReferral !== null;
    const canClaimCode = !alreadyClaimed && withinClaimWindow;

    const referredByCode =
      existingInviteeReferral?.referralCodeUsed ??
      userRow.referredBy?.referralCode ??
      null;

    const shareUrl = `https://${BRAND_CONSTANTS.PRIMARY_DOMAIN}/invite/${referralCode}`;
    const shareMessage = {
      en: `Join me on Sell-Ox to buy & sell locally across Kerala & India! Use my invite code ${referralCode} to get started: ${shareUrl}`,
      ml: `കേരളത്തിലും ഇന്ത്യയിലുടനീളവും പ്രാദേശികമായി വാങ്ങാനും വിൽക്കാനും സെൽ-ഓക്സിൽ ചേരൂ! എന്റെ ഇൻവൈറ്റ് കോഡ് ${referralCode} ഉപയോഗിക്കൂ: ${shareUrl}`,
    };

    const milestones = buildReferralMilestonesDto(
      reconciled.qualifiedCount,
      computed.monthlyAdsBonusExpiresAt,
    );

    const recentReferrals = recentReferralRows.map((row) => ({
      id: row.id,
      inviteeDisplayNameMasked: maskInviteeDisplayName(
        row.invitee?.displayName ?? 'User',
      ),
      status: row.status,
      qualifiedAt: row.qualifiedAt ? row.qualifiedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      referralCode,
      shareUrl,
      shareMessage,
      qualifiedReferralsCount: reconciled.qualifiedCount,
      pendingReferralsCount,
      canClaimCode,
      referredByCode,
      monthlyAdsLimit: computed.effectiveMonthlyAdsLimit,
      monthlyAdsBase: computed.monthlyAdsBase,
      monthlyAdsBonus: computed.monthlyAdsBonus,
      monthlyAdsBonusExpiresAt: computed.monthlyAdsBonusExpiresAt
        ? computed.monthlyAdsBonusExpiresAt.toISOString()
        : null,
      monthlyAdsUsed,
      boostCreditsTotal: computed.boostCreditsTotal,
      boostCreditsUsed: computed.boostCreditsUsed,
      boostCreditsAvailable: computed.boostCreditsAvailable,
      boostDurationDays: computed.boostDurationDays,
      paidBoostsEnabled: false,
      milestones: [...milestones],
      recentReferrals,
    };
  }

  public async claimReferralCode(
    userId: string,
    rawReferralCode: string,
  ): Promise<ClaimReferralCodeResponse> {
    const now = this.now();

    const result = await this.prisma.$transaction(async (tx) => {
      return applyReferralCodeTx({
        tx,
        inviteeUserId: userId,
        rawReferralCode,
        now,
        enforceLateClaimWindow: true,
      });
    });

    const message =
      result.status === 'QUALIFIED'
        ? 'Referral code claimed and verified! Your friend has been credited.'
        : 'Referral code linked! Verify your phone number to complete the referral.';

    return {
      claimed: true,
      status: result.status,
      referralCode: result.referralCode,
      message,
    };
  }

  public async redeemReferralBoost(
    userId: string,
    listingId: string,
  ): Promise<RedeemReferralBoostResponse> {
    const now = this.now();

    return this.prisma.$transaction(async (tx) => {
      const reconciled = await reconcileReferrerMilestonesTx(tx, userId, now);
      const lockedUser = reconciled.referrer;

      const computed = computeReferralQuota(
        {
          qualifiedReferralsCount: reconciled.qualifiedCount,
          quotaTier: lockedUser.quotaTier,
          isDealer: lockedUser.isDealer,
          monthlyAdLimitBase: lockedUser.monthlyAdLimitBase,
          referralBonusAdsPerMonth: lockedUser.referralBonusAdsPerMonth,
          referralBonusAdsExpiresAt: lockedUser.referralBonusAdsExpiresAt,
          referralBoostCreditsTotal: lockedUser.referralBoostCreditsTotal,
          referralBoostCreditsUsed: lockedUser.referralBoostCreditsUsed,
        },
        now,
      );

      if (computed.boostCreditsAvailable <= 0) {
        throw new ApiHttpError(
          'QUOTA_EXCEEDED',
          'No free referral boost credits available. Refer 3 friends to unlock 5 free 5-day ad boosts!',
        );
      }

      const listing = await tx.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          sellerId: true,
          status: true,
          deletedAt: true,
          boostedUntil: true,
        },
      });

      if (!listing || (listing.deletedAt !== null && listing.deletedAt !== undefined)) {
        throw new ApiHttpError('NOT_FOUND', `Listing "${listingId}" not found`);
      }

      if (listing.sellerId !== userId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'Only the listing owner can boost this listing',
        );
      }

      if (listing.status !== 'ACTIVE') {
        throw new ApiHttpError(
          'INVALID_STATE_TRANSITION',
          `Only ACTIVE listings can be boosted (current status: ${listing.status})`,
        );
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          referralBoostCreditsUsed: { increment: 1 },
        },
      });

      const durationDays = REFERRAL_REWARD_CONSTANTS.M2_BOOST_DURATION_DAYS;
      const baseStartMs =
        listing.boostedUntil instanceof Date &&
        listing.boostedUntil.getTime() > now.getTime()
          ? listing.boostedUntil.getTime()
          : now.getTime();
      const endsAt = new Date(baseStartMs + durationDays * MS_PER_DAY);
      const boostId = crypto.randomUUID();

      await tx.boost.create({
        data: {
          id: boostId,
          listingId: listing.id,
          userId,
          plan: 'REFERRAL_5D',
          status: 'ACTIVE',
          paymentStatus: 'PAID',
          amountInr: 0,
          provider: 'referral',
          providerOrderId: `ref_boost_${boostId}`,
          startsAt: now,
          endsAt,
        },
      });

      await tx.listing.update({
        where: { id: listing.id },
        data: {
          boostPlan: 'REFERRAL_5D',
          boostedUntil: endsAt,
        },
      });

      return {
        boostId,
        listingId: listing.id,
        plan: 'REFERRAL_5D',
        durationDays,
        startsAt: now.toISOString(),
        endsAt: endsAt.toISOString(),
        boostCreditsRemaining: Math.max(0, computed.boostCreditsAvailable - 1),
      };
    });
  }
}
