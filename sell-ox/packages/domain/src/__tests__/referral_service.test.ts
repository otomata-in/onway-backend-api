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
  const NOW = new Date('2027-06-01T00:00:00.000Z');
  const dayN = (n: number) => new Date(Date.UTC(2027, 0, 1 + n));
  const quota = (dates: Date[], used = 0, now = NOW) =>
    computeReferralQuota(
      {
        qualifiedReferralsCount: dates.length,
        qualifiedAtDates: dates,
        monthlyAdLimitBase: 20,
        referralBonusAdsPerMonth: 0,
        referralBonusAdsExpiresAt: null,
        referralBoostCreditsTotal: 0,
        referralBoostCreditsUsed: used,
      },
      now,
    );

  it('gives 5 free ads / month and no boosts for 0 referrals', () => {
    const q = quota([]);
    expect(q.effectiveMonthlyAdsLimit).toBe(5);
    expect(q.boostCreditsAvailable).toBe(0);
  });

  it('adds +5 ads per referral and 3 boosts at every 3rd referral', () => {
    expect(quota([dayN(1)]).effectiveMonthlyAdsLimit).toBe(10);
    expect(quota([dayN(1), dayN(2)]).boostCreditsAvailable).toBe(0);
    const three = quota([dayN(1), dayN(2), dayN(3)]);
    expect(three.effectiveMonthlyAdsLimit).toBe(20);
    expect(three.boostCreditsAvailable).toBe(3);
    const six = quota(Array.from({ length: 6 }, (_, i) => dayN(i + 1)));
    expect(six.effectiveMonthlyAdsLimit).toBe(35);
    expect(six.boostCreditsAvailable).toBe(6);
    expect(six.boostDurationDays).toBe(5);
  });

  it('caps rewards at 50 referrals (255 ads, 48 boosts)', () => {
    const dates = Array.from({ length: 60 }, (_, i) => new Date(NOW.getTime() - (i + 1) * 3600_000));
    const q = quota(dates);
    expect(q.effectiveMonthlyAdsLimit).toBe(255);
    expect(q.boostCreditsTotal).toBe(48);
  });

  it('expires each reward 1 year after its own activation date', () => {
    const dates = [new Date('2026-01-01T00:00:00Z'), new Date('2026-09-01T00:00:00Z')];
    const early = quota(dates, 0, new Date('2026-12-01T00:00:00Z'));
    expect(early.effectiveMonthlyAdsLimit).toBe(15);
    expect(early.monthlyAdsBonusExpiresAt?.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    const mid = quota(dates, 0, new Date('2027-02-01T00:00:00Z'));
    expect(mid.effectiveMonthlyAdsLimit).toBe(10);
    const late = quota(dates, 0, new Date('2027-10-01T00:00:00Z'));
    expect(late.effectiveMonthlyAdsLimit).toBe(5);
  });

  it('consumes boost credits oldest-first and expires unused ones', () => {
    const dates = [new Date('2026-01-01T00:00:00Z'), new Date('2026-01-02T00:00:00Z'), new Date('2026-01-03T00:00:00Z')];
    expect(quota(dates, 1, new Date('2026-06-01T00:00:00Z')).boostCreditsAvailable).toBe(2);
    expect(quota(dates, 0, new Date('2027-06-01T00:00:00Z')).boostCreditsAvailable).toBe(0);
  });

  it('evaluates milestones idempotently', () => {
    const cur = { monthlyAdLimitBase: 5, referralBonusAdsPerMonth: 0, referralBonusAdsExpiresAt: null, referralBoostCreditsTotal: 0 };
    const a = evaluateReferralMilestones(3, cur, NOW);
    expect(a.newlyUnlockedMilestones).toEqual(['M1_50_ADS', 'M2_5_BOOSTS_5D']);
    expect(a.nextReferralBoostCreditsTotal).toBe(3);
    expect(evaluateReferralMilestones(3, cur, NOW)).toEqual(a);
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
