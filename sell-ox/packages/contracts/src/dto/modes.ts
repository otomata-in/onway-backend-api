import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import { DevicePlatformSchema, ModeKeySchema } from '../enums.js';
import { GeoPointSchema, LocalizedTextSchema } from '../envelopes.js';

// ============================================================================
// Health, Readiness, App Bootstrap Meta, Legal, Modes, Categories & Localities
// (00 §7, 04 §2.1, 04 §2.3, 11 §10.4)
// ============================================================================

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const HealthStatusValueSchema = z.enum(['ok', 'degraded']);
export type HealthStatusValue = z.infer<typeof HealthStatusValueSchema>;

export const HealthStatusDtoSchema = z.object({
  status: HealthStatusValueSchema,
  service: z.string().min(1),
  version: z.string().min(1),
  uptimeSec: z.number().nonnegative(),
  timestamp: z.string().datetime(),
});
export type HealthStatusDto = z.infer<typeof HealthStatusDtoSchema>;

export const ReadinessCheckItemDtoSchema = z.object({
  ok: z.boolean(),
  latencyMs: z.number().nonnegative().optional(),
  error: z.string().optional(),
});
export type ReadinessCheckItemDto = z.infer<typeof ReadinessCheckItemDtoSchema>;

export const ReadinessChecksDtoSchema = z.object({
  postgres: ReadinessCheckItemDtoSchema,
  redis: ReadinessCheckItemDtoSchema,
  storage: ReadinessCheckItemDtoSchema,
});
export type ReadinessChecksDto = z.infer<typeof ReadinessChecksDtoSchema>;

export const ReadinessStatusValueSchema = z.enum(['ready', 'not_ready']);
export type ReadinessStatusValue = z.infer<typeof ReadinessStatusValueSchema>;

export const ReadinessStatusDtoSchema = z.object({
  status: ReadinessStatusValueSchema,
  checks: ReadinessChecksDtoSchema,
});
export type ReadinessStatusDto = z.infer<typeof ReadinessStatusDtoSchema>;

export const MetaVersionQuerySchema = z.object({
  platform: z
    .preprocess(
      (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
      DevicePlatformSchema,
    )
    .optional(),
  appVersion: z.string().trim().min(1).max(32).optional(),
});
export type MetaVersionQuery = z.infer<typeof MetaVersionQuerySchema>;

export const PlatformVersionMapDtoSchema = z.object({
  android: z.string().min(1),
  ios: z.string().min(1),
  web: z.string().min(1).optional(),
});
export type PlatformVersionMapDto = z.infer<typeof PlatformVersionMapDtoSchema>;

export const MetaMapConfigDtoSchema = z.object({
  tileUrl: z.string().min(1),
  darkTileUrl: z.string().min(1).optional(),
  attribution: z.string().min(1),
  defaultCenter: GeoPointSchema,
  defaultZoom: z.number().int().min(1).max(20),
});
export type MetaMapConfigDto = z.infer<typeof MetaMapConfigDtoSchema>;

export const MetaServiceAreaDtoSchema = z.object({
  sellAllowedDistricts: z.array(z.string().min(1)),
  browseRestricted: z.boolean(),
});
export type MetaServiceAreaDto = z.infer<typeof MetaServiceAreaDtoSchema>;

export const MetaFeatureFlagsDtoSchema = z.object({
  aiListingDraft: z.boolean(),
  fairPriceBands: z.boolean(),
  structuredOffers: z.boolean(),
  maskedCalls: z.boolean(),
  visits: z.boolean(),
  boosts: z.boolean(),
  paidBoosts: z.boolean().optional(),
  referralBoosts: z.boolean().optional(),
  mcpWrites: z.boolean(),
  videoUploads: z.boolean(),
});
export type MetaFeatureFlagsDto = z.infer<typeof MetaFeatureFlagsDtoSchema>;

export const MetaLimitsDtoSchema = z.object({
  maxPhotosPerListing: z.number().int().positive(),
  maxImageBytes: z.number().int().positive(),
  maxVideoBytes: z.number().int().positive(),
  maxActiveListingsFree: z.number().int().positive(),
  maxActiveListingsPro: z.number().int().positive(),
});
export type MetaLimitsDto = z.infer<typeof MetaLimitsDtoSchema>;

export const MetaVersionDtoSchema = z.object({
  minSupportedVersion: PlatformVersionMapDtoSchema,
  latestVersion: PlatformVersionMapDtoSchema,
  forceUpdate: z.boolean(),
  map: MetaMapConfigDtoSchema,
  serviceArea: MetaServiceAreaDtoSchema,
  features: MetaFeatureFlagsDtoSchema,
  limits: MetaLimitsDtoSchema,
});
export type MetaVersionDto = z.infer<typeof MetaVersionDtoSchema>;

export const LegalDocumentLinkDtoSchema = z.object({
  version: z.string().min(1),
  updatedAt: z.string().datetime(),
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  url: z.string().url(),
});
export type LegalDocumentLinkDto = z.infer<typeof LegalDocumentLinkDtoSchema>;

export const GrievanceOfficerDtoSchema = z.object({
  name: z.string().min(1),
  designation: LocalizedTextSchema,
  email: z.string().email(),
  address: LocalizedTextSchema,
  grievanceEndpoint: z.string().min(1),
  acknowledgementHours: z.number().int().positive(),
  resolutionDays: z.number().int().positive(),
});
export type GrievanceOfficerDto = z.infer<typeof GrievanceOfficerDtoSchema>;

export const MetaLegalDtoSchema = z.object({
  privacyPolicy: LegalDocumentLinkDtoSchema,
  termsOfService: LegalDocumentLinkDtoSchema,
  communityGuidelines: LegalDocumentLinkDtoSchema.optional(),
  grievanceOfficer: GrievanceOfficerDtoSchema,
  jurisdiction: LocalizedTextSchema,
});
export type MetaLegalDto = z.infer<typeof MetaLegalDtoSchema>;

export const ModesQuerySchema = z.object({
  includeDisabled: z
    .preprocess(
      (val) =>
        val === 'true' || val === true
          ? true
          : val === 'false' || val === false
            ? false
            : val,
      z.boolean(),
    )
    .default(false),
});
export type ModesQuery = z.infer<typeof ModesQuerySchema>;

export const ModeSummaryDtoSchema = z.object({
  key: ModeKeySchema,
  name: z.string().min(1),
  names: LocalizedTextSchema,
  themePrimary: z.string().regex(HEX_COLOR_REGEX),
  iconKey: z.string().min(1),
  defaultRadiusKm: z.number().int().positive(),
  displayOrder: z.number().int().nonnegative(),
  enabled: z.boolean(),
  isVirtual: z.boolean(),
});
export type ModeSummaryDto = z.infer<typeof ModeSummaryDtoSchema>;
// Alias matching 04 §1.7 `ModeSummarySchema`
export const ModeSummarySchema = ModeSummaryDtoSchema;

export const CategoriesQuerySchema = z.object({
  mode: ModeKeySchema.optional(),
  includeDisabled: z
    .preprocess(
      (val) =>
        val === 'true' || val === true
          ? true
          : val === 'false' || val === false
            ? false
            : val,
      z.boolean(),
    )
    .default(false),
});
export type CategoriesQuery = z.infer<typeof CategoriesQuerySchema>;

export const CategoryNodeDtoSchema = z.object({
  key: z.string().regex(CATEGORY_KEY_REGEX),
  parentKey: z.string().min(1).nullable().optional(),
  modeKey: ModeKeySchema,
  name: z.string().min(1),
  names: LocalizedTextSchema,
  iconKey: z.string().min(1),
  schemaVersion: z.number().int().positive(),
  enabled: z.boolean(),
  activeCountApprox: z.number().int().nonnegative().optional(),
});
export type CategoryNodeDto = z.infer<typeof CategoryNodeDtoSchema>;

export const CategoryKeyParamSchema = z.object({
  key: z.string().regex(CATEGORY_KEY_REGEX),
});
export type CategoryKeyParam = z.infer<typeof CategoryKeyParamSchema>;

export const LocalitySearchQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  lat: z.coerce.number().finite().min(-90).max(90).optional(),
  lng: z.coerce.number().finite().min(-180).max(180).optional(),
  district: z.string().trim().min(1).max(80).optional(),
  limit: z.coerce.number().int().min(1).max(25).default(10),
});
export type LocalitySearchQuery = z.infer<typeof LocalitySearchQuerySchema>;

export const LocalityDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  names: LocalizedTextSchema,
  district: z.string().min(1),
  state: z.string().min(1),
  center: GeoPointSchema,
  defaultRadiusKm: z.number().positive(),
  activeListingsCount: z.number().int().nonnegative().optional(),
});
export type LocalityDto = z.infer<typeof LocalityDtoSchema>;

