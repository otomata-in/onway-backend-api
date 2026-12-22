import {
  MarketStatsDtoSchema,
  MarketStatsQuerySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  MarketStatsService,
  type QueryMarketStatsFn,
} from './marketStats.js';

export interface IntelRoutesOptions {
  readonly queryStats?: QueryMarketStatsFn;
}

const intelRoutes: FastifyPluginAsync<IntelRoutesOptions> = async (
  app: FastifyInstance,
  opts: IntelRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const marketStats = new MarketStatsService({
    prisma: app.prisma,
    ...(opts.queryStats !== undefined ? { queryStats: opts.queryStats } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/intel/market-stats',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Intelligence'],
      summary: 'Fetch baseline category/locality market pricing statistics',
      querystring: MarketStatsQuerySchema,
      response: {
        200: apiSuccessSchema(MarketStatsDtoSchema),
      },
    },
    handler: async (req) => {
      const data = await marketStats.getMarketStats(req.query);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default intelRoutes;
