import {
  MIN_HEATMAP_K_ANONYMITY,
  PriceTrendQuerySchema,
  PriceTrendResponseSchema,
  type PriceTrendPointDto,
  type PriceTrendQuery,
  type PriceTrendResponse,
  apiSuccessSchema,
} from '@sellox/contracts';
import { Prisma, type PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

export interface RawPriceTrendBucket {
  readonly periodStart: string;
  readonly sampleCount: number;
  readonly medianInr: number | null;
  readonly p25Inr: number | null;
  readonly p75Inr: number | null;
}

export type QueryPriceTrendFn = (
  query: PriceTrendQuery,
  prisma: PrismaClient,
) => Promise<RawPriceTrendBucket[]>;

export function applyTrendKAnonymity(
  buckets: readonly RawPriceTrendBucket[],
  threshold = MIN_HEATMAP_K_ANONYMITY,
): PriceTrendPointDto[] {
  return buckets.map((bucket) => {
    const suppressed = bucket.sampleCount < threshold;
    return {
      periodStart: bucket.periodStart,
      medianInr: suppressed ? null : bucket.medianInr,
      p25Inr: suppressed ? null : bucket.p25Inr,
      p75Inr: suppressed ? null : bucket.p75Inr,
      sampleCount: bucket.sampleCount,
      suppressed,
    };
  });
}

export async function defaultQueryPriceTrend(
  query: PriceTrendQuery,
  prisma: PrismaClient,
): Promise<RawPriceTrendBucket[]> {
  const truncUnit = query.granularity === 'WEEK' ? 'week' : 'month';
  const lookbackDays = query.months * 31;
  const districtSql = query.district
    ? Prisma.sql`AND LOWER(l.district) = LOWER(${query.district})`
    : Prisma.empty;
  const localitySql = query.localityId
    ? Prisma.sql`AND l.locality_id = ${query.localityId}::uuid`
    : Prisma.empty;

  const rows = await prisma.$queryRaw<
    Array<{
      period_start: Date;
      sample_count: number;
      median_inr: number | null;
      p25_inr: number | null;
      p75_inr: number | null;
    }>
  >(Prisma.sql`
    SELECT
      DATE_TRUNC(${truncUnit}, COALESCE(l.sold_at, l.published_at, l.created_at)) AS period_start,
      COUNT(*)::int AS sample_count,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY l.price_inr))::int AS median_inr,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY l.price_inr))::int AS p25_inr,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY l.price_inr))::int AS p75_inr
    FROM public.listings l
    WHERE l.deleted_at IS NULL
      AND l.category_key = ${query.categoryKey}
      AND l.listing_type = ${query.listingType}::"ListingType"
      AND l.price_inr > 0
      AND l.status IN ('ACTIVE', 'SOLD')
      AND COALESCE(l.sold_at, l.published_at, l.created_at) >= NOW() - (${lookbackDays}::int * INTERVAL '1 day')
      ${districtSql}
      ${localitySql}
    GROUP BY period_start
    ORDER BY period_start ASC
  `);

  return rows.map((r) => ({
    periodStart: r.period_start.toISOString(),
    sampleCount: r.sample_count,
    medianInr: r.median_inr,
    p25Inr: r.p25_inr,
    p75Inr: r.p75_inr,
  }));
}

export interface PriceTrendRoutesOptions {
  readonly queryTrend?: QueryPriceTrendFn;
  readonly minSampleThreshold?: number;
  readonly now?: () => Date;
}

const priceTrendRoutes: FastifyPluginAsync<PriceTrendRoutesOptions> = async (
  app: FastifyInstance,
  opts: PriceTrendRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const queryTrendFn = opts.queryTrend ?? defaultQueryPriceTrend;
  const threshold = opts.minSampleThreshold ?? MIN_HEATMAP_K_ANONYMITY;
  const nowFn = opts.now ?? (() => new Date());

  typed.route({
    method: 'GET',
    url: '/v1/intel/price-trend',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Intelligence'],
      summary: 'Fetch k-anonymous category price trend series by week or month',
      querystring: PriceTrendQuerySchema,
      response: { 200: apiSuccessSchema(PriceTrendResponseSchema) },
    },
    handler: async (req) => {
      const q = req.query;
      const buckets = await queryTrendFn(q, app.prisma);
      const data: PriceTrendResponse = {
        categoryKey: q.categoryKey,
        listingType: q.listingType,
        granularity: q.granularity,
        district: q.district ?? null,
        localityId: q.localityId ?? null,
        minSampleThreshold: threshold,
        points: applyTrendKAnonymity(buckets, threshold),
        generatedAt: nowFn().toISOString(),
      };
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default priceTrendRoutes;
