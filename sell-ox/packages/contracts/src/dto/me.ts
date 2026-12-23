import { z } from 'zod';
import {
  DevicePlatformSchema,
  LanguageSchema,
  ListingStatusSchema,
  LocationPrecisionSchema,
  ModeKeySchema,
  QuotaTierSchema,
  UserRoleSchema,
  UserStatusSchema,
  VerificationStatusSchema,
  VerificationTypeSchema,
} from '../enums.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../envelopes.js';

// ============================================================================
// Authenticated User Profile, Quotas, Devices & Seller Stats DTOs (04 §2.2)
// ============================================================================

export const HH_MM_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const UserVerificationRecordDtoSchema = z.object({
  type: VerificationTypeSchema,
  status: VerificationStatusSchema,
  verifiedAt: z.string().datetime().nullable(),
});
export type UserVerificationRecordDto = z.infer<
  typeof UserVerificationRecordDtoSchema
>;

export const QuietHoursConfigSchema = z.object({
  enabled: z.boolean(),
  startIst: z.string().regex(HH_MM_24H_REGEX),
  endIst: z.string().regex(HH_MM_24H_REGEX),
});
export type QuietHoursConfig = z.infer<typeof QuietHoursConfigSchema>;

export const UserPreferencesDtoSchema = z.object({
  defaultLocationPrecision: LocationPrecisionSchema,
  preferredMode: ModeKeySchema,
  defaultRadiusKm: z.number().int().min(1).max(50),
  showPhoneOnApproved: z.boolean(),
  lowDataMode: z.boolean(),
  quietHours: QuietHoursConfigSchema,
  notifications: z.record(z.string(), z.boolean()),
});
export type UserPreferencesDto = z.infer<typeof UserPreferencesDtoSchema>;

export const UserQuotasDtoSchema = z.object({
  activeListingsUsed: z.number().int().min(0),
  activeListingsLimit: z.number().int().positive(),
  monthlyListingsUsed: z.number().int().min(0).optional(),
  monthlyListingsLimit: z.number().int().positive().optional(),
  referralBoostCreditsAvailable: z.number().int().min(0).optional(),
  referralBoostCreditsTotal: z.number().int().min(0).optional(),
  savedSearchesUsed: z.number().int().min(0),
  savedSearchesLimit: z.number().int().positive(),
});
export type UserQuotasDto = z.infer<typeof UserQuotasDtoSchema>;

export const UserMeDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1).max(60),
  avatarUrl: z.string().url().nullable(),
  phoneMasked: z.string().nullable(),
  email: z.string().email().nullable(),
  language: LanguageSchema,
  role: UserRoleSchema,
  status: UserStatusSchema,
  quotaTier: QuotaTierSchema.optional(),
  isProSeller: z.boolean(),
  verifications: z.array(UserVerificationRecordDtoSchema),
  preferences: UserPreferencesDtoSchema,
  quotas: UserQuotasDtoSchema,
  createdAt: z.string().datetime(),
});
export type UserMeDto = z.infer<typeof UserMeDtoSchema>;

export const UpdateMePreferencesSchema = z.object({
  defaultLocationPrecision: LocationPrecisionSchema.optional(),
  preferredMode: ModeKeySchema.optional(),
  defaultRadiusKm: z.number().int().min(1).max(50).optional(),
  showPhoneOnApproved: z.boolean().optional(),
  lowDataMode: z.boolean().optional(),
  quietHours: QuietHoursConfigSchema.optional(),
  notifications: z.record(z.string(), z.boolean()).optional(),
});
export type UpdateMePreferences = z.infer<typeof UpdateMePreferencesSchema>;

export const UpdateMeBodySchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  avatarMediaId: z.string().uuid().nullable().optional(),
  language: LanguageSchema.optional(),
  preferences: UpdateMePreferencesSchema.optional(),
});
export type UpdateMeBody = z.infer<typeof UpdateMeBodySchema>;

const NormalizedDevicePlatformSchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
  DevicePlatformSchema,
);

export const RegisterDeviceBodySchema = z.object({
  deviceId: z.string().trim().min(4).max(128),
  pushToken: z.string().trim().min(20).max(512),
  platform: NormalizedDevicePlatformSchema,
  appVersion: z.string().trim().min(1).max(32),
  locale: LanguageSchema.default('en'),
});
export type RegisterDeviceBody = z.infer<typeof RegisterDeviceBodySchema>;

export const UserDeviceDtoSchema = z.object({
  id: z.string().uuid(),
  deviceId: z.string().min(4).max(128),
  platform: DevicePlatformSchema,
  appVersion: z.string().min(1).max(32).optional(),
  locale: LanguageSchema.optional(),
  registeredAt: z.string().datetime(),
});
export type UserDeviceDto = z.infer<typeof UserDeviceDtoSchema>;

export const DeleteDeviceResponseSchema = z.object({
  deleted: z.boolean(),
});
export type DeleteDeviceResponse = z.infer<typeof DeleteDeviceResponseSchema>;

export const DeleteMeBodySchema = z.object({
  reason: z.string().trim().max(200).optional(),
  confirmText: z.literal('DELETE'),
});
export type DeleteMeBody = z.infer<typeof DeleteMeBodySchema>;

export const DeleteMeResponseSchema = z.object({
  status: UserStatusSchema,
  scheduledPurgeAt: z.string().datetime(),
});
export type DeleteMeResponse = z.infer<typeof DeleteMeResponseSchema>;

export const MeListingsQuerySchema = z.object({
  status: ListingStatusSchema.optional(),
  mode: ModeKeySchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type MeListingsQuery = z.infer<typeof MeListingsQuerySchema>;

export const SellerStatsQuerySchema = z.object({
  mode: ModeKeySchema.optional(),
  windowDays: z.coerce.number().int().min(1).max(365).default(30),
});
export type SellerStatsQuery = z.infer<typeof SellerStatsQuerySchema>;

export const SellerStatsSummaryDtoSchema = z.object({
  activeCount: z.number().int().min(0),
  draftCount: z.number().int().min(0),
  soldCount: z.number().int().min(0),
  quotaLimit: z.number().int().positive(),
  windowDays: z.number().int().positive(),
  totalViews: z.number().int().min(0),
  totalSaves: z.number().int().min(0),
  totalChats: z.number().int().min(0),
  avgResponseTimeMinutes: z.number().int().nonnegative().nullable(),
  ratingAvg: z.number().min(0).max(5).nullable(),
  ratingCount: z.number().int().min(0),
});
export type SellerStatsSummaryDto = z.infer<typeof SellerStatsSummaryDtoSchema>;

