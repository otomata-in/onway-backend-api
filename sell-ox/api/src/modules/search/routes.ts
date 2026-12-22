import {
  NlSearchParseBodySchema,
  NlSearchParseResponseSchema,
  SearchListingsQuerySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  type BrowseListingsFn,
  type SearchP1Fn,
  SearchApiService,
} from './service.js';

export interface SearchRoutesOptions {
  readonly searchP1?: SearchP1Fn;
  readonly browse?: BrowseListingsFn;
  readonly parseCacheTtlSec?: number;
}

const searchRoutes: FastifyPluginAsync<SearchRoutesOptions> = async (
  app: FastifyInstance,
  opts: SearchRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new SearchApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.searchP1 !== undefined ? { searchP1: opts.searchP1 } : {}),
    ...(opts.browse !== undefined ? { browse: opts.browse } : {}),
    ...(opts.parseCacheTtlSec !== undefined
      ? { parseCacheTtlSec: opts.parseCacheTtlSec }
      : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/search',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Search'],
      summary:
        'Structured bilingual search with relevance/nearest/newest/price sorts, attr.* filters, cursor pagination, and blocked-seller exclusion',
      querystring: SearchListingsQuerySchema,
    },
    handler: async (req) => {
      const parsedUrl = new URL(req.url, 'http://localhost');
      const rawQuery: Record<string, unknown> = {
        ...((req.query ?? {}) as Record<string, unknown>),
      };
      for (const [k, v] of parsedUrl.searchParams.entries()) {
        if (k.startsWith('attr.')) {
          rawQuery[k] = v;
        }
      }

      const result = await service.search(
        req.query,
        rawQuery,
        req.authUser?.userId ?? null,
      );

      return {
        data: result.items,
        meta: {
          requestId: req.requestId,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
          totalApprox: result.totalApprox,
          limit: req.query.limit,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/search/parse',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Search'],
      summary: 'Parse natural language query into structured filter chips (Redis cached)',
      body: NlSearchParseBodySchema,
      response: {
        200: apiSuccessSchema(NlSearchParseResponseSchema),
      },
    },
    handler: async (req) => {
      const data = await service.parseNaturalLanguage(req.body);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default searchRoutes;
