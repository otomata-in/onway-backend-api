import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  ItemConditionSchema,
  ListingTypeSchema,
  ModeKeySchema,
  PriceVerdictSchema,
} from '../enums.js';
import {
  FairPriceBandSchema,
  GeoPointSchema,
  InrAmountSchema,
} from '../envelopes.js';
import { BBOX_STRING_REGEX } from './search.js';

// ============================================================================
// Market Intelligence, Fair-Price Estimates, Trends & k-Anonymous Heatmap DTOs
// (Phase 2)
// ============================================================================

export const MIN_HEATMAP_K_ANONYMITY = 5;
export const MAX_TREND_MONTHS = 36;
export const MAX_HEATMAP_CELLS = 500;

export const PriceEstimateRequestSchema = z.object({
  modeKey: ModeKeySchema.optional(),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema.default('SALE'),
  condition: ItemConditionSchema.optional(),
  askingPriceInr: InrAmountSchema.optional(),
  point: GeoPointSchema,
  localityId: z.string().uuid().optional(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  radiusKm: z.number().finite().positive().max(250).default(25),
});
export type PriceEstimateRequest = z.infer<typeof PriceEstimateRequestSchema>;

export const PriceInsightDtoSchema = z.object({
  verdict: PriceVerdictSchema,
  suggestedMinInr: InrAmountSchema.nullable(),
  suggestedMaxInr: InrAmountSchema.nullable(),
  medianInr: InrAmountSchema.nullable(),
  p25Inr: InrAmountSchema.nullable(),
  p75Inr: InrAmountSchema.nullable(),
  pricePerUnitValue: z.number().finite().nonnegative().nullable().optional(),
  pricePerUnitLabel: z.string().min(1).nullable().optional(),
  deltaPct: z.number().finite().nullable(),
  sampleCount: z.number().int().min(0),
  suppressed: z.boolean(),
  confidence: z.number().min(0).max(1),
  radiusKm: z.number().finite().nonnegative(),
  windowDays: z.number().int().positive(),
  summaryText: z.string().min(1),
});
export type PriceInsightDto = z.infer<typeof PriceInsightDtoSchema>;

export const PriceEstimateResponseSchema = z.object({
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  band: FairPriceBandSchema,
  insight: PriceInsightDtoSchema,
  computedAt: z.string().datetime(),
});
export type PriceEstimateResponse = z.infer<typeof PriceEstimateResponseSchema>;

// ============================================================================
// Price Trends
// ============================================================================

export const PriceTrendGranularitySchema = z.enum(['WEEK', 'MONTH']);
export type PriceTrendGranularity = z.infer<typeof PriceTrendGranularitySchema>;
export const PriceTrendGranularity = PriceTrendGranularitySchema.enum;

export const PriceTrendQuerySchema = z.object({
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema.default('SALE'),
  district: z.string().trim().min(1).max(80).optional(),
  localityId: z.string().uuid().optional(),
  months: z.coerce.number().int().min(1).max(MAX_TREND_MONTHS).default(12),
  granularity: PriceTrendGranularitySchema.default('MONTH'),
});
export type PriceTrendQuery = z.infer<typeof PriceTrendQuerySchema>;

export const PriceTrendPointDtoSchema = z.object({
  periodStart: z.string().min(1),
  medianInr: InrAmountSchema.nullable(),
  p25Inr: InrAmountSchema.nullable(),
  p75Inr: InrAmountSchema.nullable(),
  sampleCount: z.number().int().min(0),
  suppressed: z.boolean(),
});
export type PriceTrendPointDto = z.infer<typeof PriceTrendPointDtoSchema>;

export const PriceTrendResponseSchema = z.object({
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  granularity: PriceTrendGranularitySchema,
  district: z.string().nullable(),
  localityId: z.string().uuid().nullable(),
  minSampleThreshold: z.number().int().min(1).default(MIN_HEATMAP_K_ANONYMITY),
  points: z.array(PriceTrendPointDtoSchema),
  generatedAt: z.string().datetime(),
});
export type PriceTrendResponse = z.infer<typeof PriceTrendResponseSchema>;

// ============================================================================
// k-Anonymous Geo Heatmap
// ============================================================================

export const HeatmapMetricSchema = z.enum([
  'MEDIAN_PRICE',
  'PRICE_PER_SQFT',
  'PRICE_PER_CENT',
  'LISTING_DENSITY',
  'DEMAND_INDEX',
]);
export type HeatmapMetric = z.infer<typeof HeatmapMetricSchema>;
export const HeatmapMetric = HeatmapMetricSchema.enum;

export const HeatmapQuerySchema = z.object({
  bbox: z.string().regex(BBOX_STRING_REGEX, 'bbox must be minLng,minLat,maxLng,maxLat'),
  modeKey: ModeKeySchema.optional(),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX).optional(),
  listingType: ListingTypeSchema.default('SALE'),
  metric: HeatmapMetricSchema.default('MEDIAN_PRICE'),
  resolution: z.coerce.number().int().min(5).max(10).default(7),
});
export type HeatmapQuery = z.infer<typeof HeatmapQuerySchema>;

export const HeatmapCellDtoSchema = z
  .object({
    cellId: z.string().min(1).max(64),
    center: GeoPointSchema,
    metric: HeatmapMetricSchema,
    value: z.number().finite().nonnegative().nullable(),
    medianInr: InrAmountSchema.nullable(),
    sampleCount: z.number().int().min(0),
    suppressed: z.boolean(),
  })
  .superRefine((cell, ctx) => {
    if (cell.suppressed && (cell.value !== null || cell.medianInr !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['suppressed'],
        message: 'Suppressed k-anonymous heatmap cells must null out value and medianInr',
      });
    }
  });
export type HeatmapCellDto = z.infer<typeof HeatmapCellDtoSchema>;

export const HeatmapResponseSchema = z.object({
  metric: HeatmapMetricSchema,
  resolution: z.number().int().min(5).max(10),
  kThreshold: z.number().int().min(1).default(MIN_HEATMAP_K_ANONYMITY),
  cells: z.array(HeatmapCellDtoSchema).max(MAX_HEATMAP_CELLS),
  suppressedCellCount: z.number().int().min(0),
  generatedAt: z.string().datetime(),
});
export type HeatmapResponse = z.infer<typeof HeatmapResponseSchema>;
