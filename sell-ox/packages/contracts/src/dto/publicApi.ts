import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  ItemConditionSchema,
  ListingStatusSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  ModeKeySchema,
  PriceVerdictSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  SortOrderSchema,
  VerificationTypeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  FairPriceBandSchema,
  GeoPointSchema,
  GeoPolygonSchema,
  InrAmountSchema,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
  PriceDisplaySchema,
} from '../envelopes.js';
import {
  ListingCardSpecDtoSchema,
  ListingMediaDtoSchema,
  ListingRiskNoticeDtoSchema,
} from './listings.js';

// ============================================================================
// Phase 4 Public Third-Party Developer REST API (`/public/v1/*`) Contracts
// (01 §5 Phase 4, 01 §13.5, 05 §4.1–§4.3 MCP Redaction Parity)
//
// SECURITY & PRIVACY INVARIANTS:
// 1. `PublicApiKeyDtoSchema` exposes `keyPrefix` ONLY (`sx_pub_test_*` or
//    `sx_pub_live_*`) and strictly rejects `plaintextKey`, `keyHash`, or
//    `tokenHash`. Plaintext secret is returned ONCE on creation via
//    `CreatedPublicApiKeyResponseSchema`.
// 2. `PublicListingDtoSchema` enforces strict zero-leak parity with MCP:
//    - Rejects `phone`, `phoneE164`, `email`, private `location` /
//      `exactLocation`, `riskScore`, `passwordHash`, `tokenHash`.
//    - Rejects non-null `boundary` whenever `locationPrecision !== 'EXACT'`.
//    - Rejects `RiskSignal.details` on any projected `riskSignals` entries.
// ============================================================================

export const PUBLIC_API_VERSION = 'v1' as const;
export const PUBLIC_API_BASE_PATH = '/public/v1' as const;
export const PUBLIC_API_KEY_PREFIX_SANDBOX = 'sx_pub_test_' as const;
export const PUBLIC_API_KEY_PREFIX_LIVE = 'sx_pub_live_' as const;
export const PUBLIC_API_KEY_PREFIX_REGEX = /^sx_pub_(test|live)_[A-Za-z0-9]{4,24}$/;
export const PUBLIC_API_PLAINTEXT_KEY_REGEX =
  /^sx_pub_(test|live)_[A-Za-z0-9_]{20,96}$/;
export const MAX_PUBLIC_API_PAGE_LIMIT = MAX_PAGE_LIMIT;

export const FORBIDDEN_PUBLIC_API_LISTING_FIELDS = [
  'phone',
  'phoneE164',
  'phone_e164',
  'phoneMasked',
  'email',
  'location',
  'privateLocation',
  'exactLocation',
  'exact_location',
  'exactLat',
  'exact_lat',
  'exactLng',
  'exact_lng',
  'riskScore',
  'risk_score',
  'passwordHash',
  'password_hash',
  'tokenHash',
  'token_hash',
] as const;

// ============================================================================
// 1. Public API Tiers, Rate Quotas, Scopes & Developer Key Lifecycle
// ============================================================================

export const PublicApiTierSchema = z.enum(['SANDBOX', 'STARTER', 'PARTNER']);
export type PublicApiTier = z.infer<typeof PublicApiTierSchema>;
export const PublicApiTier = PublicApiTierSchema.enum;

export interface PublicApiTierQuotaConfig {
  readonly tier: PublicApiTier;
  readonly requestsPerMinute: number;
  readonly requestsPerDay: number;
  readonly maxPageSize: number;
  readonly isSandbox: boolean;
}

export const PUBLIC_API_TIER_LIMITS: Readonly<
  Record<PublicApiTier, PublicApiTierQuotaConfig>
> = Object.freeze({
  SANDBOX: Object.freeze({
    tier: 'SANDBOX',
    requestsPerMinute: 30,
    requestsPerDay: 1_000,
    maxPageSize: 20,
    isSandbox: true,
  }),
  STARTER: Object.freeze({
    tier: 'STARTER',
    requestsPerMinute: 120,
    requestsPerDay: 10_000,
    maxPageSize: 20,
    isSandbox: false,
  }),
  PARTNER: Object.freeze({
    tier: 'PARTNER',
    requestsPerMinute: 600,
    requestsPerDay: 100_000,
    maxPageSize: 50,
    isSandbox: false,
  }),
});

export const PublicApiTierLimitsDtoSchema = z.object({
  tier: PublicApiTierSchema,
  requestsPerMinute: z.number().int().positive(),
  requestsPerDay: z.number().int().positive(),
  maxPageSize: z.number().int().min(1).max(MAX_PUBLIC_API_PAGE_LIMIT),
  isSandbox: z.boolean(),
});
export type PublicApiTierLimitsDto = z.infer<
  typeof PublicApiTierLimitsDtoSchema
>;

export const PUBLIC_API_SCOPES = [
  'public:listings:read',
  'public:catalog:read',
  'public:partners:quotes',
  'public:partners:webhooks',
] as const;

export const PublicApiScopeSchema = z.enum(PUBLIC_API_SCOPES);
export type PublicApiScope = z.infer<typeof PublicApiScopeSchema>;
export const PublicApiScope = PublicApiScopeSchema.enum;

export const PublicApiKeyStatusSchema = z.enum([
  'ACTIVE',
  'REVOKED',
  'EXPIRED',
]);
export type PublicApiKeyStatus = z.infer<typeof PublicApiKeyStatusSchema>;
export const PublicApiKeyStatus = PublicApiKeyStatusSchema.enum;

export const PublicApiKeyIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type PublicApiKeyIdParam = z.infer<typeof PublicApiKeyIdParamSchema>;

export const CreatePublicApiKeyRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    tier: PublicApiTierSchema.default('SANDBOX'),
    scopes: z
      .array(PublicApiScopeSchema)
      .min(1)
      .max(PUBLIC_API_SCOPES.length)
      .default(['public:listings:read', 'public:catalog:read']),
    allowedOrigins: z.array(z.string().url()).max(10).default([]),
    webhookUrl: z.string().url().nullable().optional(),
    expiresInDays: z.number().int().min(1).max(365).default(90),
  })
  .strict()
  .superRefine((req, ctx) => {
    if (new Set(req.scopes).size !== req.scopes.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scopes'],
        message: 'scopes must not contain duplicate values',
      });
    }
    if (new Set(req.allowedOrigins).size !== req.allowedOrigins.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allowedOrigins'],
        message: 'allowedOrigins must not contain duplicate URLs',
      });
    }
  });
export type CreatePublicApiKeyRequest = z.infer<
  typeof CreatePublicApiKeyRequestSchema
>;

const BasePublicApiKeyDtoObjectSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(2).max(80),
    tier: PublicApiTierSchema,
    keyPrefix: z
      .string()
      .regex(
        PUBLIC_API_KEY_PREFIX_REGEX,
        'keyPrefix must match sx_pub_test_<prefix> or sx_pub_live_<prefix>',
      ),
    scopes: z.array(PublicApiScopeSchema).min(1),
    status: PublicApiKeyStatusSchema,
    rateLimitRpm: z.number().int().positive(),
    dailyQuota: z.number().int().positive(),
    allowedOrigins: z.array(z.string().url()).default([]),
    webhookUrl: z.string().url().nullable().optional(),
    lastUsedAt: z.string().datetime().nullable(),
    expiresAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
  })
  .strict();

function validateTierKeyPrefix(
  val: { tier: PublicApiTier; keyPrefix: string },
  ctx: z.RefinementCtx,
) {
  const expectedPrefix =
    val.tier === 'SANDBOX'
      ? PUBLIC_API_KEY_PREFIX_SANDBOX
      : PUBLIC_API_KEY_PREFIX_LIVE;
  if (!val.keyPrefix.startsWith(expectedPrefix)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['keyPrefix'],
      message: `keyPrefix for tier ${val.tier} must start with ${expectedPrefix}`,
    });
  }
}

export const PublicApiKeyDtoSchema = BasePublicApiKeyDtoObjectSchema.superRefine(
  (val, ctx) => {
    validateTierKeyPrefix(val, ctx);
  },
);
export type PublicApiKeyDto = z.infer<typeof PublicApiKeyDtoSchema>;

export const CreatedPublicApiKeyResponseSchema = BasePublicApiKeyDtoObjectSchema
  .extend({
    plaintextKey: z
      .string()
      .regex(
        PUBLIC_API_PLAINTEXT_KEY_REGEX,
        'plaintextKey must be a full sx_pub_test_* or sx_pub_live_* secret',
      ),
  })
  .strict()
  .superRefine((val, ctx) => {
    validateTierKeyPrefix(val, ctx);
    if (!val.plaintextKey.startsWith(val.keyPrefix)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['plaintextKey'],
        message: 'plaintextKey must start with keyPrefix',
      });
    }
  });
export type CreatedPublicApiKeyResponse = z.infer<
  typeof CreatedPublicApiKeyResponseSchema
>;

export const PublicApiKeysListResponseSchema = z.object({
  items: z.array(PublicApiKeyDtoSchema),
});
export type PublicApiKeysListResponse = z.infer<
  typeof PublicApiKeysListResponseSchema
>;

export const RevokePublicApiKeyResponseSchema = z.object({
  id: z.string().uuid(),
  revoked: z.boolean(),
  revokedAt: z.string().datetime(),
});
export type RevokePublicApiKeyResponse = z.infer<
  typeof RevokePublicApiKeyResponseSchema
>;

// ============================================================================
// 2. Public Redacted Listing DTOs (Strict MCP Privacy & Geo Parity)
// ============================================================================

export const PublicListingSellerDtoSchema = z
  .object({
    id: z.string().uuid(),
    displayName: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    verifications: z.array(VerificationTypeSchema),
    ratingAvg: z.number().min(0).max(5).nullable(),
    ratingCount: z.number().int().min(0),
    memberSince: z.string().datetime(),
    isProSeller: z.boolean(),
  })
  .strict();
export type PublicListingSellerDto = z.infer<
  typeof PublicListingSellerDtoSchema
>;

/**
 * Redacted risk signal summary — strictly omits `details` and `riskScore`
 * in exact parity with `mcp/src/redact/dtoRedactor.ts`.
 */
export const PublicListingRiskSignalDtoSchema = z
  .object({
    signalType: RiskSignalTypeSchema,
    riskLevel: RiskLevelSchema,
  })
  .strict();
export type PublicListingRiskSignalDto = z.infer<
  typeof PublicListingRiskSignalDtoSchema
>;

export const PublicListingDtoSchema = z
  .object({
    id: z.string().uuid(),
    publicCode: z.string().min(1),
    apiVersion: z.literal(PUBLIC_API_VERSION).default(PUBLIC_API_VERSION),
    modeKey: ModeKeySchema,
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
    listingType: ListingTypeSchema,
    status: ListingStatusSchema,
    title: z.string().min(1),
    description: z.string().optional(),
    attributes: z.record(z.string(), z.unknown()).default({}),
    price: PriceDisplaySchema,
    fairPriceVerdict: PriceVerdictSchema,
    fairPriceBand: FairPriceBandSchema.nullable().optional(),
    condition: ItemConditionSchema.nullable(),
    openToExchange: z.boolean(),
    thumbnail: ListingMediaDtoSchema.nullable(),
    media: z.array(ListingMediaDtoSchema).optional(),
    mediaCount: z.number().int().min(0),
    cardSpecs: z.array(ListingCardSpecDtoSchema).default([]),
    localityName: z.string().min(1),
    district: z.string().min(1),
    state: z.string().min(1).default('Kerala'),
    publicPoint: GeoPointSchema,
    locationPrecision: LocationPrecisionSchema,
    hasBoundary: z.boolean().default(false),
    boundary: GeoPolygonSchema.nullable().default(null),
    approxRadiusMeters: z.number().int().positive().nullable().optional(),
    riskNotice: ListingRiskNoticeDtoSchema.strict().nullable().optional(),
    riskSignals: z.array(PublicListingRiskSignalDtoSchema).optional(),
    isInspected: z.boolean().default(false).optional(),
    seller: PublicListingSellerDtoSchema,
    canonicalWebUrl: z.string().url().optional(),
    publishedAt: z.string().datetime().nullable(),
    expiresAt: z.string().datetime().nullable(),
  })
  .strict()
  .superRefine((listing, ctx) => {
    if (listing.locationPrecision !== 'EXACT' && listing.boundary !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boundary'],
        message:
          'boundary must be null when locationPrecision is not EXACT (MCP redaction parity)',
      });
    }
  });
export type PublicListingDto = z.infer<typeof PublicListingDtoSchema>;

export const PublicListingIdParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});
export type PublicListingIdParam = z.infer<typeof PublicListingIdParamSchema>;

export const PublicListingsQuerySchema = z
  .object({
    mode: ModeKeySchema.optional(),
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX).optional(),
    listingType: ListingTypeSchema.optional(),
    q: z.string().trim().min(1).max(160).optional(),
    district: z.string().trim().min(1).max(80).optional(),
    localityId: z.string().uuid().optional(),
    lat: z.coerce.number().finite().min(-90).max(90).optional(),
    lng: z.coerce.number().finite().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().positive().max(100).optional(),
    minPriceInr: z.coerce.number().int().min(0).optional(),
    maxPriceInr: z.coerce.number().int().min(0).optional(),
    condition: ItemConditionSchema.optional(),
    sort: SortOrderSchema.default('newest'),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_PUBLIC_API_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT),
    cursor: z.string().min(1).max(512).optional(),
  })
  .superRefine((query, ctx) => {
    if (
      query.minPriceInr !== undefined &&
      query.maxPriceInr !== undefined &&
      query.minPriceInr > query.maxPriceInr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPriceInr'],
        message: 'maxPriceInr must be greater than or equal to minPriceInr',
      });
    }
    if ((query.lat === undefined) !== (query.lng === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lat'],
        message: 'lat and lng must be provided together',
      });
    }
    if (query.minPriceInr !== undefined) {
      const check = InrAmountSchema.safeParse(query.minPriceInr);
      if (!check.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['minPriceInr'],
          message: 'minPriceInr exceeds maximum supported INR integer',
        });
      }
    }
    if (query.maxPriceInr !== undefined) {
      const check = InrAmountSchema.safeParse(query.maxPriceInr);
      if (!check.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxPriceInr'],
          message: 'maxPriceInr exceeds maximum supported INR integer',
        });
      }
    }
  });
export type PublicListingsQuery = z.infer<typeof PublicListingsQuerySchema>;

export const PublicListingsResponseSchema = z.object({
  items: z.array(PublicListingDtoSchema),
  pagination: PaginationMetaSchema,
});
export type PublicListingsResponse = z.infer<
  typeof PublicListingsResponseSchema
>;

const FORBIDDEN_FIELD_SET: ReadonlySet<string> = new Set(
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
);

const ALLOWED_SELLER_KEYS: ReadonlySet<string> = new Set(
  Object.keys(PublicListingSellerDtoSchema.shape),
);

const ALLOWED_LISTING_KEYS: ReadonlySet<string> = new Set(
  Object.keys(PublicListingDtoSchema._def.schema.shape),
);

/**
 * Deterministically strips seller PII (`phoneE164`, `email`), private `location`,
 * internal `riskScore`, non-`EXACT` `boundary` polygons, and `RiskSignal.details`
 * from an internal listing object, then validates through `PublicListingDtoSchema`.
 */
export function redactToPublicListingDto(
  raw: Record<string, unknown>,
): PublicListingDto {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (FORBIDDEN_FIELD_SET.has(key) || !ALLOWED_LISTING_KEYS.has(key)) {
      continue;
    }
    cleaned[key] = value;
  }

  if (cleaned.locationPrecision !== 'EXACT') {
    cleaned.boundary = null;
  }

  if (cleaned.seller && typeof cleaned.seller === 'object') {
    const rawSeller = cleaned.seller as Record<string, unknown>;
    const sanitizedSeller: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawSeller)) {
      if (!FORBIDDEN_FIELD_SET.has(k) && ALLOWED_SELLER_KEYS.has(k)) {
        sanitizedSeller[k] = v;
      }
    }
    cleaned.seller = sanitizedSeller;
  }

  if (Array.isArray(cleaned.riskSignals)) {
    cleaned.riskSignals = cleaned.riskSignals
      .filter(
        (sig): sig is Record<string, unknown> =>
          typeof sig === 'object' && sig !== null,
      )
      .map((sig) => ({
        signalType: sig.signalType ?? sig.type,
        riskLevel: sig.riskLevel ?? sig.level,
      }));
  }

  return PublicListingDtoSchema.parse(cleaned);
}
