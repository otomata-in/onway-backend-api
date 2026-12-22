import {
  PriceInsightDtoSchema,
  type PriceInsightDto,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  queryPricePeers,
  type PricePeersQueryInput,
  type PricePeersResult,
} from '@sellox/db';
import { FairPriceService, formatInrAmount } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const ListingIdParamSchema = z.object({
  id: z.string().uuid(),
});

export interface ListingPriceInsightRoutesOptions {
  readonly queryPeers?: (input: PricePeersQueryInput) => Promise<PricePeersResult>;
}

const listingPriceInsightRoutes: FastifyPluginAsync<ListingPriceInsightRoutesOptions> = async (
  app: FastifyInstance,
  opts: ListingPriceInsightRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const queryPeersFn =
    opts.queryPeers ?? ((input: PricePeersQueryInput) => queryPricePeers(input, app.prisma));
  const fairPriceService = new FairPriceService({ queryPricePeers: queryPeersFn });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id/price-insight',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Fetch fair-price insight and IQR verdict for a listing',
      params: ListingIdParamSchema,
      response: { 200: apiSuccessSchema(PriceInsightDtoSchema) },
    },
    handler: async (req) => {
      const listing = await app.prisma.listing.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          modeKey: true,
          categoryKey: true,
          listingType: true,
          priceInr: true,
          localityId: true,
          district: true,
          publicLat: true,
          publicLng: true,
          attributes: true,
          boundaryAreaCent: true,
          deletedAt: true,
        },
      });

      if (!listing || listing.deletedAt !== null) {
        throw new ApiHttpError('NOT_FOUND', `Listing "${req.params.id}" not found`);
      }

      const attrs =
        listing.attributes && typeof listing.attributes === 'object' && !Array.isArray(listing.attributes)
          ? (listing.attributes as Record<string, unknown>)
          : {};
      const areaSqft =
        typeof attrs.built_up_sqft === 'number'
          ? attrs.built_up_sqft
          : typeof attrs.area_sqft_normalized === 'number'
            ? attrs.area_sqft_normalized
            : undefined;
      const radiusKm = 25;

      const assessment = await fairPriceService.evaluate({
        modeKey: listing.modeKey,
        categoryKey: listing.categoryKey,
        listingType: listing.listingType,
        excludeListingId: listing.id,
        targetPriceInr: listing.priceInr,
        ...(listing.localityId ? { localityId: listing.localityId } : { district: listing.district }),
        ...(Number.isFinite(listing.publicLat) && Number.isFinite(listing.publicLng)
          ? { lat: listing.publicLat, lng: listing.publicLng, radiusM: radiusKm * 1_000 }
          : {}),
        ...(areaSqft !== undefined ? { areaSqft } : {}),
        ...(listing.boundaryAreaCent !== null && listing.boundaryAreaCent > 0
          ? { areaCent: listing.boundaryAreaCent }
          : {}),
      });

      const summaryText = assessment.insufficientSample
        ? 'Not enough similar listings nearby to compute a fair-price badge yet.'
        : `Priced ${assessment.verdict === 'GOOD' ? 'below' : assessment.verdict === 'HIGH' ? 'above' : 'within'} typical range (median ${formatInrAmount(assessment.range?.medianInr ?? 0)} across ${assessment.peerCount} comps).`;

      const data: PriceInsightDto = {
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
      };

      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default listingPriceInsightRoutes;
