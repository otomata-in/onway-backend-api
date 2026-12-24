import { z } from 'zod';
import { ATTRIBUTE_KEY_REGEX, CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  ItemConditionSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  ModeKeySchema,
  PriceVerdictSchema,
  SortOrderSchema,
  TravelModeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  GeoPointSchema,
  GeoPolygonSchema,
  InrAmountSchema,
  LocalizedTextSchema,
  MAX_INR_INT32,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';
import { ListingCardDtoSchema } from './listings.js';

// ============================================================================
// Explore Map Viewport, Structured Search, Feed, NL Parse & Market Stats DTOs
// (00 §7–§8, 00 D-21, 00 D-26, 04 §1.7, 04 §2.4, 08 §5–7)
//
// SECURITY & PRIVACY INVARIANT (00 D-26, AGENTS.md §4):
// `MapPinDtoSchema` and all discovery/search responses NEVER expose private
// `listings.location` (or `APPROXIMATE` `boundary` polygons) or seller PII.
// Only `publicLocation` (fuzzed 250–600m when `APPROXIMATE`) is projected!
// ============================================================================

export const BBOX_STRING_REGEX =
  /^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/;

export const MAX_VIEWPORT_ITEMS = 200;
export const MAX_VIEWPORT_PROMOTED_PINS = 30;
export const MAX_BROWSE_PROMOTED_PER_PAGE = 2;
export const MAX_BBOX_SPAN_DEGREES = 40;

function parseBboxTuple(
  raw: string,
): [number, number, number, number] | null {
  if (!BBOX_STRING_REGEX.test(raw)) {
    return null;
  }
  const parts = raw.split(',').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [minLng = 0, minLat = 0, maxLng = 0, maxLat = 0] = parts;
  return [minLng, minLat, maxLng, maxLat];
}

function validateBboxField(
  raw: string,
  path: (string | number)[],
  ctx: z.RefinementCtx,
): void {
  const parsed = parseBboxTuple(raw);
  if (!parsed) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path,
      message: 'bbox must be formatted as minLng,minLat,maxLng,maxLat',
    });
    return;
  }
  const [minLng, minLat, maxLng, maxLat] = parsed;
  if (minLng < -180 || maxLng > 180 || minLat < -90 || maxLat > 90) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path,
      message: 'bbox coordinates must be valid WGS84 bounds (-180..180, -90..90)',
    });
    return;
  }
  if (minLng >= maxLng || minLat >= maxLat) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path,
      message: 'bbox requires minLng < maxLng and minLat < maxLat',
    });
    return;
  }
  if (
    maxLng - minLng > MAX_BBOX_SPAN_DEGREES ||
    maxLat - minLat > MAX_BBOX_SPAN_DEGREES
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path,
      message: `bbox span must not exceed ${MAX_BBOX_SPAN_DEGREES} degrees`,
    });
  }
}

export const GeoBoundsDtoSchema = z
  .object({
    minLat: z.number().finite().min(-90).max(90),
    minLng: z.number().finite().min(-180).max(180),
    maxLat: z.number().finite().min(-90).max(90),
    maxLng: z.number().finite().min(-180).max(180),
  })
  .superRefine((bounds, ctx) => {
    if (bounds.minLat > bounds.maxLat) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxLat'],
        message: 'maxLat must be >= minLat',
      });
    }
    if (bounds.minLng > bounds.maxLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxLng'],
        message: 'maxLng must be >= minLng',
      });
    }
  });
export type GeoBoundsDto = z.infer<typeof GeoBoundsDtoSchema>;

export const AttributeRangeFilterSchema = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .superRefine((range, ctx) => {
    if (range.min === undefined && range.max === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Attribute range filter must define at least min or max',
      });
    }
    if (
      range.min !== undefined &&
      range.max !== undefined &&
      range.min > range.max
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'Attribute range max must be >= min',
      });
    }
  });
export type AttributeRangeFilter = z.infer<typeof AttributeRangeFilterSchema>;

export const SearchAttributeFilterValueSchema = z.union([
  z.string().min(1),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().min(1)).min(1).max(20),
  AttributeRangeFilterSchema,
]);
export type SearchAttributeFilterValue = z.infer<
  typeof SearchAttributeFilterValueSchema
>;

export const SearchAttributesMapSchema = z
  .record(z.string(), SearchAttributeFilterValueSchema)
  .superRefine((attrs, ctx) => {
    for (const key of Object.keys(attrs)) {
      if (!ATTRIBUTE_KEY_REGEX.test(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message:
            'Attribute key must be snake_case alphanumeric matching /^[a-z0-9_]+$/',
        });
      }
    }
  });
export type SearchAttributesMap = z.infer<typeof SearchAttributesMapSchema>;

// ============================================================================
// 1. Explore Map Viewport (`GET /v1/map/listings` — 04 §2.4)
// ============================================================================

export const MapViewportQuerySchema = z
  .object({
    bbox: z
      .string()
      .regex(
        BBOX_STRING_REGEX,
        'bbox must be formatted as minLng,minLat,maxLng,maxLat',
      ),
    zoom: z.coerce.number().int().min(1).max(20),
    mode: ModeKeySchema.default('all'),
    category: z.string().regex(CATEGORY_KEY_REGEX).optional(),
    listingType: ListingTypeSchema.optional(),
    priceMin: z.coerce.number().int().min(0).max(MAX_INR_INT32).optional(),
    priceMax: z.coerce.number().int().min(0).max(MAX_INR_INT32).optional(),
    condition: z
      .union([
        ItemConditionSchema,
        z.array(ItemConditionSchema).min(1).max(5),
      ])
      .optional(),
    polygon: z.string().trim().min(1).max(4096).optional(),
    since: z.string().datetime().optional(),
    travelOriginLat: z.coerce.number().finite().min(-90).max(90).optional(),
    travelOriginLng: z.coerce.number().finite().min(-180).max(180).optional(),
    travelMode: TravelModeSchema.optional(),
    attributes: SearchAttributesMapSchema.optional(),
  })
  .superRefine((query, ctx) => {
    validateBboxField(query.bbox, ['bbox'], ctx);

    if (
      query.priceMin !== undefined &&
      query.priceMax !== undefined &&
      query.priceMin > query.priceMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceMax'],
        message: 'priceMax must be >= priceMin',
      });
    }

    const hasOriginLat = query.travelOriginLat !== undefined;
    const hasOriginLng = query.travelOriginLng !== undefined;
    if (hasOriginLat !== hasOriginLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasOriginLat ? 'travelOriginLng' : 'travelOriginLat'],
        message:
          'travelOriginLat and travelOriginLng must both be provided together',
      });
    }
  });
export type MapViewportQuery = z.infer<typeof MapViewportQuerySchema>;

export const MapClusterDtoSchema = z.object({
  clusterId: z.string().min(1),
  point: GeoPointSchema,
  count: z.number().int().min(2),
  minPriceInr: InrAmountSchema.nullable(),
  medianPriceInr: InrAmountSchema.nullable(),
  bounds: GeoBoundsDtoSchema,
  expandZoom: z.number().int().min(1).max(20),
});
export type MapClusterDto = z.infer<typeof MapClusterDtoSchema>;

export const MapPinDtoSchema = z.object({
  listingId: z.string().uuid(),
  publicCode: z.string().min(1),
  publicLocation: GeoPointSchema,
  locationPrecision: LocationPrecisionSchema.optional(),
  priceInr: InrAmountSchema,
  shortPrice: z.string().min(1),
  modeKey: ModeKeySchema,
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  priceVerdict: PriceVerdictSchema,
  isPromoted: z.boolean(),
  isNewSince: z.boolean().default(false),
  hasBoundary: z.boolean(),
  boundary: GeoPolygonSchema.nullable().optional(),
  distanceMeters: z.number().int().nonnegative().nullable().optional(),
  etaMinutes: z.number().int().nonnegative().nullable().optional(),
  thumbnailUrl: z.string().url().nullable().optional(),
  title: z.string().min(1).optional(),
});
export type MapPinDto = z.infer<typeof MapPinDtoSchema>;

export const MapViewportResponseSchema = z
  .object({
    mode: ModeKeySchema,
    zoom: z.number().int().min(1).max(20),
    totalInViewport: z.number().int().min(0),
    clusters: z.array(MapClusterDtoSchema).max(MAX_VIEWPORT_ITEMS),
    pins: z.array(MapPinDtoSchema).max(MAX_VIEWPORT_ITEMS),
  })
  .superRefine((res, ctx) => {
    if (res.clusters.length + res.pins.length > MAX_VIEWPORT_ITEMS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pins'],
        message: `Total viewport clusters + pins must not exceed ${MAX_VIEWPORT_ITEMS}`,
      });
    }
    const promotedCount = res.pins.filter((p) => p.isPromoted).length;
    if (promotedCount > MAX_VIEWPORT_PROMOTED_PINS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pins'],
        message: `Promoted map pins must not exceed ${MAX_VIEWPORT_PROMOTED_PINS} per viewport`,
      });
    }
  });
export type MapViewportResponse = z.infer<typeof MapViewportResponseSchema>;

// ============================================================================
// 2. Structured Search & Discovery Feed (`GET /v1/search`, `GET /v1/feed`)
// ============================================================================

export const SearchListingsQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    mode: ModeKeySchema.default('all'),
    category: z.string().regex(CATEGORY_KEY_REGEX).optional(),
    listingType: ListingTypeSchema.optional(),
    lat: z.coerce.number().finite().min(-90).max(90).optional(),
    lng: z.coerce.number().finite().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().finite().min(0.5).max(500).optional(),
    bbox: z.string().regex(BBOX_STRING_REGEX).optional(),
    polygon: z.string().trim().min(1).max(4096).optional(),
    priceMin: z.coerce.number().int().min(0).max(MAX_INR_INT32).optional(),
    priceMax: z.coerce.number().int().min(0).max(MAX_INR_INT32).optional(),
    condition: z
      .union([
        ItemConditionSchema,
        z.array(ItemConditionSchema).min(1).max(5),
      ])
      .optional(),
    sort: SortOrderSchema.optional(),
    travelMode: TravelModeSchema.optional(),
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_LIMIT)
      .default(DEFAULT_PAGE_LIMIT),
    attributes: SearchAttributesMapSchema.optional(),
  })
  .superRefine((query, ctx) => {
    const hasLat = query.lat !== undefined;
    const hasLng = query.lng !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasLat ? 'lng' : 'lat'],
        message: 'lat and lng must both be provided together',
      });
    }

    if (query.bbox !== undefined) {
      validateBboxField(query.bbox, ['bbox'], ctx);
    }

    if (
      query.priceMin !== undefined &&
      query.priceMax !== undefined &&
      query.priceMin > query.priceMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceMax'],
        message: 'priceMax must be >= priceMin',
      });
    }
  });
export type SearchListingsQuery = z.infer<typeof SearchListingsQuerySchema>;

export const SearchListingsMetaDtoSchema = z.object({
  requestId: z.string().min(1).optional(),
  cursor: z.string().nullable().optional(),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  limit: z.number().int().min(1).max(MAX_PAGE_LIMIT).optional(),
  totalApprox: z.number().int().nonnegative().optional(),
  pagination: PaginationMetaSchema.optional(),
});
export type SearchListingsMetaDto = z.infer<typeof SearchListingsMetaDtoSchema>;

export const SearchListingsResponseSchema = z.object({
  data: z.array(ListingCardDtoSchema).max(MAX_PAGE_LIMIT),
  meta: SearchListingsMetaDtoSchema,
});
export type SearchListingsResponse = z.infer<
  typeof SearchListingsResponseSchema
>;

export const FeedQuerySchema = z
  .object({
    lat: z.coerce.number().finite().min(-90).max(90).optional(),
    lng: z.coerce.number().finite().min(-180).max(180).optional(),
    mode: ModeKeySchema.default('all'),
    limit: z.coerce.number().int().min(1).max(30).default(10),
  })
  .superRefine((query, ctx) => {
    if ((query.lat !== undefined) !== (query.lng !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [query.lat !== undefined ? 'lng' : 'lat'],
        message: 'lat and lng must both be provided together',
      });
    }
  });
export type FeedQuery = z.infer<typeof FeedQuerySchema>;

export const FeedRailDtoSchema = z.object({
  key: z.string().min(1),
  title: z.string().min(1),
  titles: LocalizedTextSchema.optional(),
  items: z.array(ListingCardDtoSchema),
});
export type FeedRailDto = z.infer<typeof FeedRailDtoSchema>;

export const FeedResponseSchema = z.object({
  rails: z.array(FeedRailDtoSchema),
});
export type FeedResponse = z.infer<typeof FeedResponseSchema>;

// ============================================================================
// 3. Natural-Language Search Parse (`POST /v1/search/parse` — 04 §2.4, 08 §7)
// ============================================================================

export const NlSearchParseBodySchema = z
  .object({
    query: z.string().trim().min(2).max(200),
    modeHint: ModeKeySchema.optional(),
    lat: z.number().finite().min(-90).max(90).optional(),
    lng: z.number().finite().min(-180).max(180).optional(),
  })
  .superRefine((body, ctx) => {
    if ((body.lat !== undefined) !== (body.lng !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [body.lat !== undefined ? 'lng' : 'lat'],
        message: 'lat and lng must both be provided together',
      });
    }
  });
export type NlSearchParseBody = z.infer<typeof NlSearchParseBodySchema>;

export const ParsedSearchChipKindSchema = z.enum([
  'mode',
  'category',
  'listing_type',
  'price',
  'locality',
  'condition',
  'attribute',
  'keyword',
]);
export type ParsedSearchChipKind = z.infer<typeof ParsedSearchChipKindSchema>;
export const ParsedSearchChipKind = ParsedSearchChipKindSchema.enum;

export const ParsedSearchChipSchema = z.object({
  key: z.string().min(1),
  kind: ParsedSearchChipKindSchema,
  label: z.string().min(1),
  labels: LocalizedTextSchema.optional(),
  value: z.unknown(),
  removable: z.boolean().default(true),
});
export type ParsedSearchChip = z.infer<typeof ParsedSearchChipSchema>;

export const NlParsedLocationDtoSchema = z.object({
  localityId: z.string().uuid().nullable().optional(),
  name: z.string().min(1),
  names: LocalizedTextSchema.optional(),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  radiusKm: z.number().finite().min(0.5).max(500),
});
export type NlParsedLocationDto = z.infer<typeof NlParsedLocationDtoSchema>;

export const NlParsedFiltersDtoSchema = z.object({
  mode: ModeKeySchema.optional(),
  category: z.string().regex(CATEGORY_KEY_REGEX).nullable().optional(),
  listingType: ListingTypeSchema.nullable().optional(),
  priceMin: InrAmountSchema.nullable().optional(),
  priceMax: InrAmountSchema.nullable().optional(),
  condition: z.array(ItemConditionSchema).optional(),
  attributes: SearchAttributesMapSchema.default({}),
  location: NlParsedLocationDtoSchema.nullable().optional(),
  remainingTextQuery: z.string().default(''),
});
export type NlParsedFiltersDto = z.infer<typeof NlParsedFiltersDtoSchema>;

export const NlParserSourceSchema = z.enum([
  'rules',
  'rules_and_llm',
  'fallback_keyword',
]);
export type NlParserSource = z.infer<typeof NlParserSourceSchema>;
export const NlParserSource = NlParserSourceSchema.enum;

export const NlSearchParseResponseSchema = z.object({
  parsed: NlParsedFiltersDtoSchema,
  chips: z.array(ParsedSearchChipSchema).default([]),
  confidence: z.number().finite().min(0).max(1),
  parserSource: NlParserSourceSchema,
  explanations: z.array(z.string().min(1)).default([]),
});
export type NlSearchParseResponse = z.infer<typeof NlSearchParseResponseSchema>;

// ============================================================================
// 4. Baseline Market Stats (`GET /v1/intel/market-stats` — 04 §2.4)
// ============================================================================

export const MarketStatsQuerySchema = z
  .object({
    category: z.string().regex(CATEGORY_KEY_REGEX),
    listingType: ListingTypeSchema.default('SALE'),
    localityId: z.string().uuid().optional(),
    lat: z.coerce.number().finite().min(-90).max(90).optional(),
    lng: z.coerce.number().finite().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().finite().min(0.5).max(500).optional(),
    windowDays: z.coerce.number().int().min(7).max(365).default(90),
  })
  .superRefine((query, ctx) => {
    if ((query.lat !== undefined) !== (query.lng !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [query.lat !== undefined ? 'lng' : 'lat'],
        message: 'lat and lng must both be provided together',
      });
    }
  });
export type MarketStatsQuery = z.infer<typeof MarketStatsQuerySchema>;

export const MarketStatsPricePerUnitDtoSchema = z.object({
  unit: z.string().min(1),
  medianInr: InrAmountSchema.nullable(),
  p25Inr: InrAmountSchema.nullable(),
  p75Inr: InrAmountSchema.nullable(),
});
export type MarketStatsPricePerUnitDto = z.infer<
  typeof MarketStatsPricePerUnitDtoSchema
>;

export const MarketStatsDtoSchema = z
  .object({
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
    listingType: ListingTypeSchema.optional(),
    localityName: z.string().min(1).nullable().optional(),
    windowDays: z.number().int().positive().default(90),
    count: z.number().int().min(0),
    activeCount: z.number().int().min(0).optional(),
    soldCount: z.number().int().min(0).optional(),
    medianInr: InrAmountSchema.nullable(),
    p25Inr: InrAmountSchema.nullable(),
    p75Inr: InrAmountSchema.nullable(),
    avgDaysOnMarket: z.number().finite().nonnegative().nullable(),
    insufficientSample: z.boolean(),
    pricePerUnit: MarketStatsPricePerUnitDtoSchema.nullable().optional(),
  })
  .superRefine((stats, ctx) => {
    if (
      stats.p25Inr !== null &&
      stats.p75Inr !== null &&
      stats.p25Inr > stats.p75Inr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['p75Inr'],
        message: 'p75Inr must be >= p25Inr',
      });
    }
  });
export type MarketStatsDto = z.infer<typeof MarketStatsDtoSchema>;
