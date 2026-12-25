import { z } from 'zod';
import {
  ENGLISH_ONLY_MESSAGE,
  containsNonEnglishScript,
  findNonEnglishAttributeFields,
} from '../englishText.js';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  BoostPlanSchema,
  ItemConditionSchema,
  ListingStatusSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  MediaStatusSchema,
  MediaTypeSchema,
  ModeKeySchema,
  PriceVerdictSchema,
  RiskLevelSchema,
  VerificationTypeSchema,
} from '../enums.js';
import {
  FairPriceBandSchema,
  GeoPointSchema,
  GeoPolygonSchema,
  InrAmountSchema,
  PriceDisplaySchema,
} from '../envelopes.js';

// ============================================================================
// Seller, Media, Listing Card/Detail, Mutation & Compare DTOs (04 §1.7, §2.5)
//
// SECURITY & PRIVACY INVARIANT (00 D-26, AGENTS.md §4):
// Public listing DTOs (`ListingCardDtoSchema`, `ListingDetailDtoSchema`,
// `CompareListingsResponseSchema`) NEVER expose private `location`, `phone`,
// `phoneE164`, `email`, or raw `RiskSignal.details`/`riskScore`. Only
// `publicPoint` (fuzzed 250–600m when `APPROXIMATE`) is projected!
// ============================================================================

export const PUBLIC_CODE_REGEX = /^SX-[0-9A-HJ-NP-TV-Z]{6,10}$/;

export const MediaVariantsSchema = z.object({
  thumb320: z.string().url().nullable(),
  card720: z.string().url().nullable(),
  full1440: z.string().url().nullable(),
  poster720: z.string().url().nullable().optional(),
  video720p: z.string().url().nullable().optional(),
});
export type MediaVariants = z.infer<typeof MediaVariantsSchema>;

export const ListingMediaDtoSchema = z.object({
  id: z.string().uuid(),
  type: MediaTypeSchema,
  status: MediaStatusSchema,
  sortOrder: z.number().int().min(0),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationSec: z.number().int().nonnegative().nullable().optional(),
  blurHash: z.string().min(1).nullable(),
  takenInApp: z.boolean(),
  variants: MediaVariantsSchema,
});
export type ListingMediaDto = z.infer<typeof ListingMediaDtoSchema>;

export const SellerPublicDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  verifications: z.array(VerificationTypeSchema),
  ratingAvg: z.number().min(0).max(5).nullable(),
  ratingCount: z.number().int().min(0),
  soldCount: z.number().int().min(0),
  activeListingCount: z.number().int().min(0),
  responseTimeMinutes: z.number().int().nonnegative().nullable(),
  memberSince: z.string().datetime(),
  lastActiveAt: z.string().datetime().nullable(),
  isProSeller: z.boolean(),
});
export type SellerPublicDto = z.infer<typeof SellerPublicDtoSchema>;

export const ListingSellerSummaryDtoSchema = SellerPublicDtoSchema.pick({
  id: true,
  displayName: true,
  avatarUrl: true,
  verifications: true,
  ratingAvg: true,
});
export type ListingSellerSummaryDto = z.infer<
  typeof ListingSellerSummaryDtoSchema
>;

export const ListingCardSpecDtoSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  valueText: z.string().min(1),
  iconKey: z.string().min(1).nullable().optional(),
});
export type ListingCardSpecDto = z.infer<typeof ListingCardSpecDtoSchema>;

export const SellerListingTelemetryDtoSchema = z.object({
  views: z.number().int().min(0),
  saves: z.number().int().min(0),
  chats: z.number().int().min(0),
  pendingOffers: z.number().int().min(0),
  priceHint: z.string().nullable().optional(),
});
export type SellerListingTelemetryDto = z.infer<
  typeof SellerListingTelemetryDtoSchema
>;

export const ListingCardDtoSchema = z.object({
  id: z.string().uuid(),
  publicCode: z.string().min(1),
  modeKey: ModeKeySchema,
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  status: ListingStatusSchema,
  title: z.string().min(1),
  price: PriceDisplaySchema,
  fairPriceVerdict: PriceVerdictSchema,
  condition: ItemConditionSchema.nullable(),
  openToExchange: z.boolean(),
  thumbnail: ListingMediaDtoSchema.nullable(),
  mediaCount: z.number().int().min(0),
  cardSpecs: z.array(ListingCardSpecDtoSchema),
  localityName: z.string().min(1),
  district: z.string().min(1),
  publicPoint: GeoPointSchema,
  locationPrecision: LocationPrecisionSchema,
  hasBoundary: z.boolean(),
  distanceMeters: z.number().int().nonnegative().nullable().optional(),
  etaMinutes: z.number().int().nonnegative().nullable().optional(),
  isPromoted: z.boolean(),
  boostPlan: BoostPlanSchema.nullable().optional(),
  isWatched: z.boolean().optional(),
  seller: ListingSellerSummaryDtoSchema,
  sellerStats: SellerListingTelemetryDtoSchema.optional(),
  publishedAt: z.string().datetime().nullable(),
  expiresAt: z.string().datetime().nullable(),
});
export type ListingCardDto = z.infer<typeof ListingCardDtoSchema>;

export const ListingRiskNoticeDtoSchema = z.object({
  level: RiskLevelSchema,
  reasons: z.array(z.string().min(1)),
});
export type ListingRiskNoticeDto = z.infer<typeof ListingRiskNoticeDtoSchema>;

export const ListingStatsSummaryDtoSchema = z.object({
  views: z.number().int().min(0),
  saves: z.number().int().min(0),
});
export type ListingStatsSummaryDto = z.infer<
  typeof ListingStatsSummaryDtoSchema
>;

export const ListingViewerContextDtoSchema = z.object({
  isOwner: z.boolean(),
  isWatched: z.boolean(),
  conversationId: z.string().uuid().nullable(),
  hasReported: z.boolean(),
});
export type ListingViewerContextDto = z.infer<
  typeof ListingViewerContextDtoSchema
>;

export const ListingDetailDtoSchema = ListingCardDtoSchema.extend({
  description: z.string(),
  schemaVersion: z.number().int().positive(),
  attributes: z.record(z.string(), z.unknown()),
  media: z.array(ListingMediaDtoSchema),
  boundary: GeoPolygonSchema.nullable(),
  approxRadiusMeters: z.number().int().positive().nullable(),
  fairPriceBand: FairPriceBandSchema.nullable(),
  priceChangeCount: z.number().int().min(0),
  relistCount: z.number().int().min(0),
  riskNotice: ListingRiskNoticeDtoSchema.nullable(),
  seller: SellerPublicDtoSchema,
  stats: ListingStatsSummaryDtoSchema,
  viewerContext: ListingViewerContextDtoSchema.optional(),
  version: z.number().int().positive().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ListingDetailDto = z.infer<typeof ListingDetailDtoSchema>;

// ============================================================================
// Listing Write Request Bodies (POST / PATCH / publish / mark-sold / reserve)
// ============================================================================

function addEnglishOnlyIssues(
  body: {
    title?: string | undefined;
    description?: string | undefined;
    attributes?: Record<string, unknown> | undefined;
  },
  ctx: z.RefinementCtx,
): void {
  if (body.title !== undefined && containsNonEnglishScript(body.title)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['title'], message: ENGLISH_ONLY_MESSAGE });
  }
  if (body.description !== undefined && containsNonEnglishScript(body.description)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['description'], message: ENGLISH_ONLY_MESSAGE });
  }
  for (const field of findNonEnglishAttributeFields(body.attributes)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: field.split('.'), message: ENGLISH_ONLY_MESSAGE });
  }
}

/** Maximum manual privacy pin offset for non-Real-Estate listings (3 km). */
export const MAX_PRIVACY_OFFSET_METERS = 3000;
/** Maximum privacy offset allowed for location-fixed real_estate.* listings (600 m). */
export const MAX_REAL_ESTATE_OFFSET_METERS = 600;

/** Computes great-circle distance in metres between two WGS-84 points. */
export function geoDistanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function addPrivacyOffsetIssues(
  body: {
    categoryKey?: string | undefined;
    location?: { lat: number; lng: number } | undefined;
    anchorLocation?: { lat: number; lng: number } | undefined;
    privacyRadiusM?: number | undefined;
  },
  ctx: z.RefinementCtx,
): void {
  const isRealEstate = body.categoryKey?.startsWith('real_estate.') ?? false;
  if (
    isRealEstate &&
    body.privacyRadiusM !== undefined &&
    body.privacyRadiusM > MAX_REAL_ESTATE_OFFSET_METERS
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['privacyRadiusM'],
      message: `real_estate.* listings cannot shift location beyond ${MAX_REAL_ESTATE_OFFSET_METERS} m`,
    });
  }
  if (body.anchorLocation && body.location) {
    const distM = geoDistanceMeters(body.anchorLocation, body.location);
    const maxAllowed = isRealEstate
      ? MAX_REAL_ESTATE_OFFSET_METERS
      : MAX_PRIVACY_OFFSET_METERS;
    if (distM > maxAllowed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['location'],
        message: isRealEstate
          ? `Real estate listing pin must be within ${MAX_REAL_ESTATE_OFFSET_METERS} m of property location`
          : `Public listing location must be within ${MAX_PRIVACY_OFFSET_METERS / 1000} km of your listing area`,
      });
    }
  }
}

export const CreateListingDraftBodySchema = z
  .object({
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
    listingType: ListingTypeSchema.default('SALE'),
    title: z.string().trim().min(5).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    priceInr: InrAmountSchema.optional(),
    negotiable: z.boolean().default(true),
    condition: ItemConditionSchema.nullable().optional(),
    openToExchange: z.boolean().default(false),
    attributes: z.record(z.string(), z.unknown()).default({}),
    location: GeoPointSchema,
    /**
     * Stateless seller anchor coordinate used solely for server-side <= 3 km
     * offset validation. Never persisted in DB or exposed to buyers.
     */
    anchorLocation: GeoPointSchema.optional(),
    /** Optional privacy offset radius in metres (0..3000; <=600 for real_estate.*). */
    privacyRadiusM: z
      .number()
      .int()
      .min(0)
      .max(MAX_PRIVACY_OFFSET_METERS)
      .optional(),
    locationPrecision: LocationPrecisionSchema.default('APPROXIMATE'),
    boundary: GeoPolygonSchema.nullable().optional(),
    localityId: z.string().uuid().optional(),
  })
  .superRefine((body, ctx) => {
    addEnglishOnlyIssues(body, ctx);
    addPrivacyOffsetIssues(body, ctx);
    if (
      body.categoryKey.startsWith('real_estate.') &&
      body.condition !== undefined &&
      body.condition !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['condition'],
        message: 'condition must be null for real_estate.* listings',
      });
    }
    if (
      body.listingType === 'GIVEAWAY' &&
      body.priceInr !== undefined &&
      body.priceInr !== 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceInr'],
        message: 'GIVEAWAY listings must have priceInr === 0',
      });
    }
  });
export type CreateListingDraftBody = z.infer<
  typeof CreateListingDraftBodySchema
>;

export const UpdateListingBodySchema = z
  .object({
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX).optional(),
    listingType: ListingTypeSchema.optional(),
    title: z.string().trim().min(5).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    priceInr: InrAmountSchema.optional(),
    negotiable: z.boolean().optional(),
    condition: ItemConditionSchema.nullable().optional(),
    openToExchange: z.boolean().optional(),
    attributes: z.record(z.string(), z.unknown()).optional(),
    location: GeoPointSchema.optional(),
    anchorLocation: GeoPointSchema.optional(),
    privacyRadiusM: z
      .number()
      .int()
      .min(0)
      .max(MAX_PRIVACY_OFFSET_METERS)
      .optional(),
    locationPrecision: LocationPrecisionSchema.optional(),
    boundary: GeoPolygonSchema.nullable().optional(),
    localityId: z.string().uuid().nullable().optional(),
    expectedVersion: z.number().int().positive().optional(),
  })
  .superRefine((body, ctx) => {
    addEnglishOnlyIssues(body, ctx);
    addPrivacyOffsetIssues(body, ctx);
    if (
      body.categoryKey?.startsWith('real_estate.') &&
      body.condition !== undefined &&
      body.condition !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['condition'],
        message: 'condition must be null for real_estate.* listings',
      });
    }
    if (
      body.listingType === 'GIVEAWAY' &&
      body.priceInr !== undefined &&
      body.priceInr !== 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceInr'],
        message: 'GIVEAWAY listings must have priceInr === 0',
      });
    }
  });
export type UpdateListingBody = z.infer<typeof UpdateListingBodySchema>;

export const PublishListingBodySchema = z.object({
  acceptWarnings: z.boolean().default(false),
  expectedVersion: z.number().int().positive().optional(),
});
export type PublishListingBody = z.infer<typeof PublishListingBodySchema>;

export const SoldChannelSchema = z.enum(['SELLOX_CHAT', 'EXTERNAL']);
export type SoldChannel = z.infer<typeof SoldChannelSchema>;
export const SoldChannel = SoldChannelSchema.enum;

export const MarkSoldBodySchema = z.object({
  soldPriceInr: InrAmountSchema.optional(),
  buyerConversationId: z.string().uuid().optional(),
  channel: SoldChannelSchema.default('SELLOX_CHAT'),
  expectedVersion: z.number().int().positive().optional(),
});
export type MarkSoldBody = z.infer<typeof MarkSoldBodySchema>;

export const ReserveListingBodySchema = z.object({
  conversationId: z.string().uuid().optional(),
  hours: z.number().int().min(1).max(72).default(24),
  expectedVersion: z.number().int().positive().optional(),
});
export type ReserveListingBody = z.infer<typeof ReserveListingBodySchema>;

export const ListingIdOrCodeParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});
export type ListingIdOrCodeParam = z.infer<typeof ListingIdOrCodeParamSchema>;

export const ListingStatusChangeResponseSchema = z.object({
  id: z.string().uuid(),
  status: ListingStatusSchema,
});
export type ListingStatusChangeResponse = z.infer<
  typeof ListingStatusChangeResponseSchema
>;

export const RecordListingViewResponseSchema = z.object({
  counted: z.boolean(),
});
export type RecordListingViewResponse = z.infer<
  typeof RecordListingViewResponseSchema
>;

export const SimilarListingsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(10),
});
export type SimilarListingsQuery = z.infer<typeof SimilarListingsQuerySchema>;

export const SimilarListingsResponseSchema = z.object({
  similar: z.array(ListingCardDtoSchema),
  cheaperNearby: z.array(ListingCardDtoSchema),
});
export type SimilarListingsResponse = z.infer<
  typeof SimilarListingsResponseSchema
>;

// ============================================================================
// Compare Listings DTOs (04 §2.5 GET /v1/listings/compare)
// ============================================================================

export const CompareListingsQuerySchema = z.object({
  ids: z
    .string()
    .trim()
    .min(3)
    .refine((raw) => {
      const parts = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return parts.length >= 2 && parts.length <= 6;
    }, 'Provide between 2 and 6 comma-separated listing IDs or publicCodes'),
});
export type CompareListingsQuery = z.infer<typeof CompareListingsQuerySchema>;

export const CompareAttributeRowDtoSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().min(1).nullable().optional(),
  bestListingId: z.string().uuid().nullable().optional(),
  values: z.record(z.string(), z.unknown()),
});
export type CompareAttributeRowDto = z.infer<
  typeof CompareAttributeRowDtoSchema
>;

export const ComparePriceSummaryDtoSchema = z.object({
  lowestPriceId: z.string().uuid().nullable(),
  bestValueId: z.string().uuid().nullable(),
});
export type ComparePriceSummaryDto = z.infer<
  typeof ComparePriceSummaryDtoSchema
>;

export const CompareListingsResponseSchema = z.object({
  listings: z.array(ListingDetailDtoSchema).min(2).max(6),
  attributeRows: z.array(CompareAttributeRowDtoSchema),
  priceComparison: ComparePriceSummaryDtoSchema,
});
export type CompareListingsResponse = z.infer<
  typeof CompareListingsResponseSchema
>;

