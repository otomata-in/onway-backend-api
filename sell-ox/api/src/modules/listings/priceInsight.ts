import {
  classifyCategoryPricingKind,
  PriceInsightDtoSchema,
  type PriceInsightDto,
  apiSuccessSchema,
  resolveListingUnitPricing,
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
      const isLand = listing.categoryKey.trim().toLowerCase() === 'real_estate.land';
      const rawAreaUnit =
        typeof attrs.area_unit === 'string' ? attrs.area_unit.trim().toLowerCase() : 'cents';
      const explicitLandCent =
        isLand && (rawAreaUnit === 'cents' || rawAreaUnit === 'cent') && typeof attrs.area_value === 'number' && attrs.area_value > 0
          ? attrs.area_value
          : typeof attrs.area_cent === 'number' && attrs.area_cent > 0
            ? attrs.area_cent
            : typeof attrs.plot_area_cents === 'number' && attrs.plot_area_cents > 0
              ? attrs.plot_area_cents
              : undefined;
      const areaCent =
        explicitLandCent ??
        (listing.boundaryAreaCent !== null && listing.boundaryAreaCent > 0
          ? listing.boundaryAreaCent
          : undefined);
      const areaSqft =
        isLand && areaCent !== undefined
          ? undefined
          : typeof attrs.built_up_sqft === 'number'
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
        ...(areaCent !== undefined ? { areaCent } : {}),
      });

      const effectivePriceInr =
        listing.priceInr > 0 ? listing.priceInr : (assessment.range?.medianInr ?? 0);
      const resolvedUnitPricing = resolveListingUnitPricing({
        categoryKey: listing.categoryKey,
        modeKey: listing.modeKey,
        listingType: listing.listingType,
        priceInr: effectivePriceInr,
        attributes: attrs,
        boundaryAreaCent: listing.boundaryAreaCent,
      });
      const pricingKind = classifyCategoryPricingKind(listing.categoryKey, listing.listingType);
      const pricePerUnitValue =
        resolvedUnitPricing !== null
          ? resolvedUnitPricing.value
          : pricingKind !== 'NONE'
            ? (assessment.pricePerUnit?.valueInr ?? null)
            : null;
      const pricePerUnitLabel =
        resolvedUnitPricing !== null
          ? resolvedUnitPricing.unit
          : pricingKind !== 'NONE'
            ? (assessment.pricePerUnit?.label ?? null)
            : null;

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
        pricePerUnitValue,
        pricePerUnitLabel,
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
