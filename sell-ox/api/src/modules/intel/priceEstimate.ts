import {
  CATEGORY_KEY_REGEX,
  ListingTypeSchema,
  ModeKeySchema,
  PriceEstimateResponseSchema,
  type PriceEstimateResponse,
  apiSuccessSchema,
} from '@sellox/contracts';
import { queryPricePeers, type PricePeersQueryInput, type PricePeersResult } from '@sellox/db';
import { FairPriceService, formatInrAmount, type FairPriceAssessment } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

export type QueryPricePeersFn = (input: PricePeersQueryInput) => Promise<PricePeersResult>;

export const PriceEstimateQuerySchema = z.object({
  modeKey: ModeKeySchema.default('all'),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema.default('SALE'),
  askingPriceInr: z.coerce.number().int().positive().optional(),
  lat: z.coerce.number().finite().min(-90).max(90).optional(),
  lng: z.coerce.number().finite().min(-180).max(180).optional(),
  localityId: z.string().uuid().optional(),
  district: z.string().trim().min(1).max(80).optional(),
  radiusKm: z.coerce.number().finite().positive().max(250).default(25),
  windowDays: z.coerce.number().int().min(7).max(365).default(90),
  areaSqft: z.coerce.number().finite().positive().optional(),
  areaCent: z.coerce.number().finite().positive().optional(),
  areaAcre: z.coerce.number().finite().positive().optional(),
  odometerKm: z.coerce.number().finite().positive().optional(),
});
export type PriceEstimateQuery = z.infer<typeof PriceEstimateQuerySchema>;

export function buildPriceEstimateResponse(
  categoryKey: string,
  listingType: PriceEstimateResponse['listingType'],
  radiusKm: number,
  assessment: FairPriceAssessment,
  now = new Date(),
): PriceEstimateResponse {
  const summaryText = assessment.insufficientSample
    ? 'Insufficient comparable listings to estimate a reliable fair price.'
    : `Based on ${assessment.peerCount} comparable listings, median is ${formatInrAmount(assessment.range?.medianInr ?? 0)}.`;

  return {
    categoryKey,
    listingType,
    band: {
      verdict: assessment.verdict,
      bandMinInr: assessment.range?.p25Inr ?? null,
      bandMaxInr: assessment.range?.p75Inr ?? null,
      medianInr: assessment.range?.medianInr ?? null,
      deltaPct: assessment.deltaFromMedianPct,
      comparableCount: assessment.peerCount,
      radiusKm,
      windowDays: assessment.windowDays,
      explanation: summaryText,
    },
    insight: {
      verdict: assessment.verdict,
      suggestedMinInr: assessment.range?.p25Inr ?? null,
      suggestedMaxInr: assessment.range?.p75Inr ?? null,
      medianInr: assessment.range?.medianInr ?? null,
      p25Inr: assessment.range?.p25Inr ?? null,
      p75Inr: assessment.range?.p75Inr ?? null,
      pricePerUnitValue: assessment.pricePerUnit?.valueInr ?? null,
      pricePerUnitLabel: assessment.pricePerUnit?.label ?? null,
      deltaPct: assessment.deltaFromMedianPct,
      sampleCount: assessment.peerCount,
      suppressed: assessment.insufficientSample,
      confidence: assessment.confidenceScore,
      radiusKm,
      windowDays: assessment.windowDays,
      summaryText,
    },
    computedAt: now.toISOString(),
  };
}

export interface PriceEstimateRoutesOptions {
  readonly queryPeers?: QueryPricePeersFn;
  readonly now?: () => Date;
}

const priceEstimateRoutes: FastifyPluginAsync<PriceEstimateRoutesOptions> = async (
  app: FastifyInstance,
  opts: PriceEstimateRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const queryPeersFn: QueryPricePeersFn =
    opts.queryPeers ?? ((input) => queryPricePeers(input, app.prisma));
  const fairPriceService = new FairPriceService({ queryPricePeers: queryPeersFn });
  const nowFn = opts.now ?? (() => new Date());

  typed.route({
    method: 'GET',
    url: '/v1/intel/price-estimate',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Intelligence'],
      summary: 'Estimate fair-price IQR band and verdict from comparable peer listings',
      querystring: PriceEstimateQuerySchema,
      response: { 200: apiSuccessSchema(PriceEstimateResponseSchema) },
    },
    handler: async (req) => {
      const q = req.query;
      const assessment = await fairPriceService.evaluate({
        modeKey: q.modeKey,
        categoryKey: q.categoryKey,
        listingType: q.listingType,
        ...(q.askingPriceInr !== undefined ? { targetPriceInr: q.askingPriceInr } : {}),
        ...(q.localityId !== undefined ? { localityId: q.localityId } : {}),
        ...(q.district !== undefined ? { district: q.district } : {}),
        ...(q.lat !== undefined && q.lng !== undefined
          ? { lat: q.lat, lng: q.lng, radiusM: Math.round(q.radiusKm * 1_000) }
          : {}),
        windowDays: q.windowDays,
        ...(q.areaSqft !== undefined ? { areaSqft: q.areaSqft } : {}),
        ...(q.areaCent !== undefined ? { areaCent: q.areaCent } : {}),
        ...(q.areaAcre !== undefined ? { areaAcre: q.areaAcre } : {}),
        ...(q.odometerKm !== undefined ? { odometerKm: q.odometerKm } : {}),
      });

      const data = buildPriceEstimateResponse(
        q.categoryKey,
        q.listingType,
        q.radiusKm,
        assessment,
        nowFn(),
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default priceEstimateRoutes;
