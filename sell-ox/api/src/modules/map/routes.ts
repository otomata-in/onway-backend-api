import {
  MapViewportQuerySchema,
  MapViewportResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { MapService, type MapViewportQueryFn } from './service.js';
import type { RoutingClient } from './routingClient.js';

export interface MapRoutesOptions {
  readonly routingClient?: RoutingClient;
  readonly queryViewport?: MapViewportQueryFn;
  readonly cacheTtlSec?: number;
  readonly lockTtlMs?: number;
}

const mapRoutes: FastifyPluginAsync<MapRoutesOptions> = async (
  app: FastifyInstance,
  opts: MapRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new MapService({
    prisma: app.prisma,
    redis: app.redis,
    routingBaseUrl: app.config.ROUTING_BASE_URL,
    ...(opts.routingClient !== undefined
      ? { routingClient: opts.routingClient }
      : {}),
    ...(opts.queryViewport !== undefined
      ? { queryViewport: opts.queryViewport }
      : {}),
    ...(opts.cacheTtlSec !== undefined ? { cacheTtlSec: opts.cacheTtlSec } : {}),
    ...(opts.lockTtlMs !== undefined ? { lockTtlMs: opts.lockTtlMs } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/map/listings',
    config: {
      rateLimit: 'RATE_SEARCH',
    },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Map'],
      summary:
        'Explore map viewport listings with spatial clustering, fuzzed public coordinates, Redis tile cache, and optional ETA batching',
      querystring: MapViewportQuerySchema,
      response: {
        200: apiSuccessSchema(MapViewportResponseSchema),
      },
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
      const data = await service.getViewportListings(
        req.query,
        rawQuery,
        req.authUser?.userId ?? null,
      );
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default mapRoutes;
