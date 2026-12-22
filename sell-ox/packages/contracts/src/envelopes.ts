import { z } from 'zod';
import { ListingTypeSchema, PriceVerdictSchema } from './enums.js';

// ============================================================================
// Constants & Shared Bilingual / Money Primitives (00 D-21..D-24)
// ============================================================================

export const MAX_INR_INT32 = 2_147_483_647;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;
export const MAX_GEO_POLYGON_VERTICES = 64;

export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  ml: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const InrAmountSchema = z
  .number()
  .int('INR amount must be a whole rupee integer (no paise)')
  .min(0)
  .max(MAX_INR_INT32);
export type InrAmount = z.infer<typeof InrAmountSchema>;

// ============================================================================
// Pagination & Success Response Envelopes (00 §8, 04 §1.4, DEC-001 PCC-08)
// ============================================================================

export const CursorQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type CursorQuery = z.infer<typeof CursorQuerySchema>;

export const PaginationMetaSchema = z.object({
  cursor: z.string().nullable(),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  limit: z.number().int().min(1).max(MAX_PAGE_LIMIT),
  totalApprox: z.number().int().nonnegative().optional(),
});
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export const ResponseMetaSchema = z.object({
  requestId: z.string().min(1),
  pagination: PaginationMetaSchema.optional(),
});
export type ResponseMeta = z.infer<typeof ResponseMetaSchema>;

export const createSuccessEnvelopeSchema = <T extends z.ZodTypeAny>(
  dataSchema: T,
) =>
  z.object({
    data: dataSchema,
    meta: ResponseMetaSchema.optional(),
  });

// Alias matching 04 §1.7 `apiSuccessSchema`
export const apiSuccessSchema = createSuccessEnvelopeSchema;

export interface ApiSuccessEnvelope<TData> {
  data: TData;
  meta?: ResponseMeta;
}

// ============================================================================
// WGS84 SRID 4326 Geospatial Value Objects (00 D-22, 04 §1.7)
// ============================================================================

export const GeoPointSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof GeoPointSchema>;

export const GeoPositionTupleSchema = z.tuple([
  z.number().finite().min(-180).max(180), // longitude
  z.number().finite().min(-90).max(90), // latitude
]);
export type GeoPositionTuple = z.infer<typeof GeoPositionTupleSchema>;

export const GeoPolygonSchema = z
  .object({
    type: z.literal('Polygon'),
    coordinates: z
      .array(
        z.array(GeoPositionTupleSchema).min(4).max(MAX_GEO_POLYGON_VERTICES),
      )
      .min(1)
      .max(1),
  })
  .superRefine((polygon, ctx) => {
    for (let ringIdx = 0; ringIdx < polygon.coordinates.length; ringIdx += 1) {
      const ring = polygon.coordinates[ringIdx];
      if (!ring || ring.length < 4) {
        continue;
      }

      const first = ring[0];
      const last = ring[ring.length - 1];
      if (!first || !last || first[0] !== last[0] || first[1] !== last[1]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['coordinates', ringIdx],
          message:
            'GeoJSON Polygon ring must be closed (first and last [lng, lat] coordinates must be identical)',
        });
      }

      const distinctVertices = new Set(
        ring.map(([lng, lat]) => `${lng},${lat}`),
      );
      if (distinctVertices.size < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['coordinates', ringIdx],
          message:
            'GeoJSON Polygon ring must contain at least 3 distinct vertices',
        });
      }
    }
  });
export type GeoPolygon = z.infer<typeof GeoPolygonSchema>;

// ============================================================================
// Price Display & Fair-Price Band Value Objects (00 D-21, 04 §1.7)
// ============================================================================

export const PricePerUnitDisplaySchema = z.object({
  value: z.number().finite().nonnegative(),
  unit: z.string().min(1),
  formatted: z.string().min(1),
});
export type PricePerUnitDisplay = z.infer<typeof PricePerUnitDisplaySchema>;

export const PriceDisplaySchema = z.object({
  amountInr: InrAmountSchema,
  formatted: z.string().min(1),
  shortFormatted: z.string().min(1),
  negotiable: z.boolean(),
  listingType: ListingTypeSchema,
  pricePerUnit: PricePerUnitDisplaySchema.nullable().optional(),
});
export type PriceDisplay = z.infer<typeof PriceDisplaySchema>;

export const FairPriceBandSchema = z
  .object({
    verdict: PriceVerdictSchema,
    bandMinInr: InrAmountSchema.nullable(),
    bandMaxInr: InrAmountSchema.nullable(),
    medianInr: InrAmountSchema.nullable(),
    deltaPct: z.number().finite().nullable(),
    comparableCount: z.number().int().min(0),
    radiusKm: z.number().finite().nonnegative(),
    windowDays: z.number().int().positive(),
    explanation: z.string().min(1),
  })
  .superRefine((band, ctx) => {
    if (
      band.bandMinInr !== null &&
      band.bandMaxInr !== null &&
      band.bandMinInr > band.bandMaxInr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bandMaxInr'],
        message: 'bandMaxInr must be greater than or equal to bandMinInr',
      });
    }
  });
export type FairPriceBand = z.infer<typeof FairPriceBandSchema>;
