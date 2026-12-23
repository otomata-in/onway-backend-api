import { z } from 'zod';
import { BoostPlanSchema, ReferralStatusSchema } from '../enums.js';
import { LocalizedTextSchema } from '../envelopes.js';

// ============================================================================
// Viral Referral & Referral-Powered Ad Boost DTOs
// ============================================================================

export const REFERRAL_CODE_REGEX = /^SX-[A-Z0-9]{4,12}$/i;

export const ReferralMilestoneStatusSchema = z.enum([
  'LOCKED',
  'IN_PROGRESS',
  'UNLOCKED',
]);
export type ReferralMilestoneStatus = z.infer<
  typeof ReferralMilestoneStatusSchema
>;

export const ReferralMilestoneDtoSchema = z.object({
  tier: z.number().int().min(1).max(3),
  key: z.enum(['M1_50_ADS', 'M2_5_BOOSTS_5D', 'M3_PLUS_10_ADS_3M']),
  requiredReferrals: z.number().int().positive(),
  currentProgress: z.number().int().min(0),
  status: ReferralMilestoneStatusSchema,
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  expiresAt: z.string().datetime().nullable().optional(),
});
export type ReferralMilestoneDto = z.infer<typeof ReferralMilestoneDtoSchema>;

export const ReferralHistoryItemDtoSchema = z.object({
  id: z.string().uuid(),
  inviteeDisplayNameMasked: z.string().min(1).max(60),
  status: ReferralStatusSchema,
  qualifiedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ReferralHistoryItemDto = z.infer<
  typeof ReferralHistoryItemDtoSchema
>;

export const MeReferralsDashboardDtoSchema = z.object({
  referralCode: z.string().min(4).max(24),
  shareUrl: z.string().url(),
  shareMessage: LocalizedTextSchema,
  qualifiedReferralsCount: z.number().int().min(0),
  pendingReferralsCount: z.number().int().min(0),
  canClaimCode: z.boolean(),
  referredByCode: z.string().nullable(),
  monthlyAdsLimit: z.number().int().positive(),
  monthlyAdsBase: z.number().int().positive(),
  monthlyAdsBonus: z.number().int().min(0),
  monthlyAdsBonusExpiresAt: z.string().datetime().nullable(),
  monthlyAdsUsed: z.number().int().min(0),
  boostCreditsTotal: z.number().int().min(0),
  boostCreditsUsed: z.number().int().min(0),
  boostCreditsAvailable: z.number().int().min(0),
  boostDurationDays: z.number().int().positive(),
  paidBoostsEnabled: z.boolean(),
  milestones: z.array(ReferralMilestoneDtoSchema).length(3),
  recentReferrals: z.array(ReferralHistoryItemDtoSchema),
});
export type MeReferralsDashboardDto = z.infer<
  typeof MeReferralsDashboardDtoSchema
>;

export const PublicReferralCodeLookupDtoSchema = z.object({
  referralCode: z.string().min(4).max(24),
  valid: z.boolean(),
  inviterFirstName: z.string().min(1).max(60),
  headline: LocalizedTextSchema,
});
export type PublicReferralCodeLookupDto = z.infer<
  typeof PublicReferralCodeLookupDtoSchema
>;

export const ClaimReferralCodeBodySchema = z.object({
  referralCode: z
    .string()
    .trim()
    .min(4)
    .max(24),
});
export type ClaimReferralCodeBody = z.infer<typeof ClaimReferralCodeBodySchema>;

export const ClaimReferralCodeResponseSchema = z.object({
  claimed: z.boolean(),
  status: ReferralStatusSchema,
  referralCode: z.string().min(4).max(24),
  message: z.string().min(1),
});
export type ClaimReferralCodeResponse = z.infer<
  typeof ClaimReferralCodeResponseSchema
>;

export const RedeemReferralBoostBodySchema = z.object({
  listingId: z.string().uuid(),
});
export type RedeemReferralBoostBody = z.infer<
  typeof RedeemReferralBoostBodySchema
>;

export const RedeemReferralBoostResponseSchema = z.object({
  boostId: z.string().uuid(),
  listingId: z.string().uuid(),
  plan: BoostPlanSchema,
  durationDays: z.number().int().positive(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  boostCreditsRemaining: z.number().int().min(0),
});
export type RedeemReferralBoostResponse = z.infer<
  typeof RedeemReferralBoostResponseSchema
>;

