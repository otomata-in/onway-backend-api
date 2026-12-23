import { describe, expect, it } from 'vitest';
import {
  REFERRAL_REWARD_CONSTANTS,
  buildReferralMilestonesDto,
  computeReferralQuota,
  evaluateReferralMilestones,
  generateReferralCode,
  maskInviteeDisplayName,
  normalizeReferralCodeInput,
} from '../services/referralService.js';

const NOW = new Date('2026-12-23T12:00:00.000Z');
const MS_PER_DAY = 86_400_000;

describe('Referral Domain Service — Quotas, Milestones & Helpers', () => {
  it('returns baseline 20 ads/month and 0 boost credits for 0 referrals', () => {
    const quota = computeReferralQuota(
      {
        qualifiedReferralsCount: 0,
        monthlyAdLimitBase: 20,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
        referralBoostCreditsUsed: 0,
      },
      NOW,
    );

    expect(quota.monthlyAdsBase).toBe(20);
    expect(quota.monthlyAdsBonus).toBe(0);
    expect(quota.effectiveMonthlyAdsLimit).toBe(20);
    expect(quota.boostCreditsTotal).toBe(0);
    expect(quota.boostCreditsAvailable).toBe(0);
    expect(quota.boostDurationDays).toBe(5);
  });

  it('unlocks Milestone 1 (50 ads/month) on the 1st qualified referral', () => {
    const evaluated = evaluateReferralMilestones(
      1,
      {
        monthlyAdLimitBase: 20,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
      },
      NOW,
    );

    expect(evaluated.nextMonthlyAdLimitBase).toBe(50);
    expect(evaluated.nextReferralBoostCreditsTotal).toBe(0);
    expect(evaluated.nextReferralBonusAdsPerMonth).toBe(0);
    expect(evaluated.nextReferralBonusAdsExpiresAt).toBeNull();
    expect(evaluated.newlyUnlockedMilestones).toEqual(['M1_50_ADS']);

    const quota = computeReferralQuota(
      {
        qualifiedReferralsCount: 1,
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
        referralBoostCreditsUsed: 0,
      },
      NOW,
    );

    expect(quota.effectiveMonthlyAdsLimit).toBe(50);
    expect(quota.boostCreditsAvailable).toBe(0);
  });

  it('keeps 50 ads/month and 0 boost credits at 2 referrals with Milestone 2 IN_PROGRESS (2/3)', () => {
    const evaluated = evaluateReferralMilestones(
      2,
      {
        monthlyAdLimitBase: 50,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
      },
      NOW,
    );

    expect(evaluated.nextMonthlyAdLimitBase).toBe(50);
    expect(evaluated.nextReferralBoostCreditsTotal).toBe(0);
    expect(evaluated.newlyUnlockedMilestones).toEqual([]);

    const quota = computeReferralQuota(
      {
        qualifiedReferralsCount: 2,
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
        referralBoostCreditsUsed: 0,
      },
      NOW,
    );

    expect(quota.effectiveMonthlyAdsLimit).toBe(50);
    expect(quota.boostCreditsTotal).toBe(0);
    expect(quota.boostCreditsAvailable).toBe(0);

    const milestones = buildReferralMilestonesDto(2, null);
    expect(milestones[0]).toMatchObject({
      tier: 1,
      key: 'M1_50_ADS',
      status: 'UNLOCKED',
      currentProgress: 1,
    });
    expect(milestones[1]).toMatchObject({
      tier: 2,
      key: 'M2_5_BOOSTS_5D',
      status: 'IN_PROGRESS',
      currentProgress: 2,
      requiredReferrals: 3,
    });
    expect(milestones[2]).toMatchObject({
      tier: 3,
      key: 'M3_PLUS_10_ADS_3M',
      status: 'LOCKED',
      currentProgress: 2,
      requiredReferrals: 5,
    });
  });

  it('unlocks Milestone 2 (50 ads/month + 5 x 5-day boost credits) on the 3rd qualified referral', () => {
    const evaluated = evaluateReferralMilestones(
      3,
      {
        monthlyAdLimitBase: 50,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
      },
      NOW,
    );

    expect(evaluated.nextMonthlyAdLimitBase).toBe(50);
    expect(evaluated.nextReferralBoostCreditsTotal).toBe(5);
    expect(evaluated.newlyUnlockedMilestones).toEqual(['M2_5_BOOSTS_5D']);

    const quota = computeReferralQuota(
      {
        qualifiedReferralsCount: 3,
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
        referralBoostCreditsUsed: 1,
      },
      NOW,
    );

    expect(quota.effectiveMonthlyAdsLimit).toBe(50);
    expect(quota.boostCreditsTotal).toBe(5);
    expect(quota.boostCreditsUsed).toBe(1);
    expect(quota.boostCreditsAvailable).toBe(4);
    expect(quota.boostDurationDays).toBe(5);
  });

  it('unlocks Milestone 3 (60 ads/month = 50 + 10 bonus for 90 days) at 5 referrals and drops back to 50 after 90 days', () => {
    const evaluated = evaluateReferralMilestones(
      5,
      {
        monthlyAdLimitBase: 50,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 5,
      },
      NOW,
    );

    const expectedExpiry = new Date(
      NOW.getTime() + REFERRAL_REWARD_CONSTANTS.M3_DURATION_DAYS * MS_PER_DAY,
    );
    expect(evaluated.nextMonthlyAdLimitBase).toBe(50);
    expect(evaluated.nextReferralBonusAdsPerMonth).toBe(10);
    expect(evaluated.nextReferralBonusAdsExpiresAt?.toISOString()).toBe(
      expectedExpiry.toISOString(),
    );
    expect(evaluated.newlyUnlockedMilestones).toEqual(['M3_PLUS_10_ADS_3M']);

    // During the 90-day active bonus window -> 60 ads/month
    const duringWindow = computeReferralQuota(
      {
        qualifiedReferralsCount: 5,
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
        referralBoostCreditsUsed: 0,
      },
      new Date(NOW.getTime() + 45 * MS_PER_DAY),
    );
    expect(duringWindow.monthlyAdsBase).toBe(50);
    expect(duringWindow.monthlyAdsBonus).toBe(10);
    expect(duringWindow.effectiveMonthlyAdsLimit).toBe(60);

    // After 90 days expire -> drops cleanly back to 50 ads/month
    const afterExpiry = computeReferralQuota(
      {
        qualifiedReferralsCount: 5,
        monthlyAdLimitBase: evaluated.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: evaluated.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: evaluated.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: evaluated.nextReferralBoostCreditsTotal,
        referralBoostCreditsUsed: 0,
      },
      new Date(NOW.getTime() + 90 * MS_PER_DAY + 1_000),
    );
    expect(afterExpiry.monthlyAdsBase).toBe(50);
    expect(afterExpiry.monthlyAdsBonus).toBe(0);
    expect(afterExpiry.monthlyAdsBonusExpiresAt).toBeNull();
    expect(afterExpiry.effectiveMonthlyAdsLimit).toBe(50);
  });

  it('is strictly idempotent when re-evaluated at >= 5 referrals (never double-grants or resets 90-day expiry)', () => {
    const firstEval = evaluateReferralMilestones(
      5,
      {
        monthlyAdLimitBase: 20,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
      },
      NOW,
    );

    expect(firstEval.newlyUnlockedMilestones).toEqual([
      'M1_50_ADS',
      'M2_5_BOOSTS_5D',
      'M3_PLUS_10_ADS_3M',
    ]);
    const originalExpiry = firstEval.nextReferralBonusAdsExpiresAt;
    expect(originalExpiry).not.toBeNull();

    // Re-evaluating 30 days later or at 6 referrals must not reset expiry or double-grant
    const laterNow = new Date(NOW.getTime() + 30 * MS_PER_DAY);
    const secondEval = evaluateReferralMilestones(
      6,
      {
        monthlyAdLimitBase: firstEval.nextMonthlyAdLimitBase,
        referralBonusAdsPerMonth: firstEval.nextReferralBonusAdsPerMonth,
        referralBonusAdsExpiresAt: firstEval.nextReferralBonusAdsExpiresAt,
        referralBoostCreditsTotal: firstEval.nextReferralBoostCreditsTotal,
      },
      laterNow,
    );

    expect(secondEval.newlyUnlockedMilestones).toEqual([]);
    expect(secondEval.nextMonthlyAdLimitBase).toBe(50);
    expect(secondEval.nextReferralBoostCreditsTotal).toBe(5);
    expect(secondEval.nextReferralBonusAdsPerMonth).toBe(10);
    expect(secondEval.nextReferralBonusAdsExpiresAt?.toISOString()).toBe(
      originalExpiry!.toISOString(),
    );
  });

  it('normalizes referral codes and masks invitee names with zero PII', () => {
    const generated = generateReferralCode(new Uint8Array([0, 1, 2, 3, 4, 5]));
    expect(generated).toMatch(/^SX-[A-Z0-9]{6}$/);

    expect(normalizeReferralCodeInput('  sx-ab12cd  ')).toBe('SX-AB12CD');
    expect(normalizeReferralCodeInput('ab12cd')).toBe('SX-AB12CD');
    expect(normalizeReferralCodeInput('sxab12cd')).toBe('SX-AB12CD');

    expect(maskInviteeDisplayName('Akhil Varma')).toBe('Ak***l');
    expect(maskInviteeDisplayName('Anu')).toBe('An***u');
    expect(maskInviteeDisplayName('A')).toBe('A***');
  });
});
