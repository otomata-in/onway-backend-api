import {
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  ModeSummaryDtoSchema,
  ModesQuerySchema,
  PUBLIC_API_TIER_LIMITS,
  PublicListingDtoSchema,
  PublicListingIdParamSchema,
  PublicListingsQuerySchema,
  PublicListingsResponseSchema,
  apiSuccessSchema,
  buildPublicOpenApiDocument,
  type PublicApiScope,
} from '@sellox/contracts';
import type {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyReply,
  FastifyRequest,
  preValidationAsyncHookHandler,
} from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { ConfigService } from '../config/service.js';
import {
  type AuthenticatedPublicApiKey,
  PublicApiService,
} from './service.js';

export interface PublicApiRoutesOptions {
  readonly webBaseUrl?: string;
  readonly now?: () => Date;
}

const kPublicApiKey = Symbol('sellox.publicApiKey');

interface RequestWithPublicApiKey extends FastifyRequest {
  [kPublicApiKey]?: AuthenticatedPublicApiKey;
}

export function getAuthenticatedPublicApiKey(
  req: FastifyRequest,
): AuthenticatedPublicApiKey | null {
  return (req as RequestWithPublicApiKey)[kPublicApiKey] ?? null;
}

export function extractPublicApiKeyHeader(
  req: FastifyRequest,
): string | string[] | undefined {
  return req.headers['x-api-key'] ?? req.headers['x-sellox-api-key'];
}

export async function authenticateAndRateLimitPublicKey(
  app: FastifyInstance,
  service: PublicApiService,
  req: FastifyRequest,
  reply: FastifyReply,
  requiredScope?: PublicApiScope,
): Promise<AuthenticatedPublicApiKey> {
  const rawHeader = extractPublicApiKeyHeader(req);
  const authKey = await service.authenticateKey(rawHeader, requiredScope);
  (req as RequestWithPublicApiKey)[kPublicApiKey] = authKey;

  const tierLimits = PUBLIC_API_TIER_LIMITS[authKey.tier];
  const effectiveRpm =
    authKey.rateLimitPerMin > 0
      ? authKey.rateLimitPerMin
      : tierLimits.requestsPerMinute;

  const rl = await app.consumeRateLimit({
    bucket: `pub_api:${authKey.tier}`,
    identifier: `key:${authKey.id}`,
    limit: effectiveRpm,
    windowSec: 60,
  });

  reply.header('X-RateLimit-Limit', String(rl.limit));
  reply.header('X-RateLimit-Remaining', String(rl.remaining));
  reply.header('X-RateLimit-Reset', String(rl.resetSec));
  reply.header('X-RateLimit-Tier', authKey.tier);
  reply.header('RateLimit-Limit', String(rl.limit));
  reply.header('RateLimit-Remaining', String(rl.remaining));
  reply.header('RateLimit-Reset', String(rl.resetSec));

  if (!rl.allowed) {
    throw new ApiHttpError(
      'RATE_LIMITED',
      `Public API rate limit exceeded for tier ${authKey.tier} (${rl.limit} req/min); retry in ${rl.resetSec}s`,
      {
        headers: {
          'X-RateLimit-Limit': rl.limit,
          'X-RateLimit-Remaining': 0,
          'X-RateLimit-Reset': rl.resetSec,
          'X-RateLimit-Tier': authKey.tier,
          'RateLimit-Limit': rl.limit,
          'RateLimit-Remaining': 0,
          'RateLimit-Reset': rl.resetSec,
          'Retry-After': rl.resetSec,
        },
      },
    );
  }

  return authKey;
}

/**
 * Phase 4 Public Third-Party REST API Gateway (`P4-API-01`):
 * - `GET /public/v1/openapi.json`
 * - `GET /public/v1/modes`
 * - `GET /public/v1/localities`
 * - `GET /public/v1/listings`
 * - `GET /public/v1/listings/:id`
 */
const publicApiRoutes: FastifyPluginAsync<PublicApiRoutesOptions> = async (
  app: FastifyInstance,
  opts: PublicApiRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const publicService = new PublicApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.webBaseUrl !== undefined ? { webBaseUrl: opts.webBaseUrl } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });
  const configService = new ConfigService({
    config: app.config,
    prisma: app.prisma,
    redis: app.redis,
  });

  const requirePublicKey = (
    scope?: PublicApiScope,
  ): preValidationAsyncHookHandler => {
    return async (req, reply) => {
      await authenticateAndRateLimitPublicKey(
        app,
        publicService,
        req,
        reply,
        scope,
      );
    };
  };

  const optionalPublicKey: preValidationAsyncHookHandler = async (
    req,
    reply,
  ) => {
    const rawHeader = extractPublicApiKeyHeader(req);
    const hasHeader = Array.isArray(rawHeader)
      ? rawHeader.some((v) => v.trim().length > 0)
      : typeof rawHeader === 'string' && rawHeader.trim().length > 0;
    if (!hasHeader) {
      return;
    }
    await authenticateAndRateLimitPublicKey(app, publicService, req, reply);
  };

  app.get(
    '/public/v1/openapi.json',
    {
      config: { rateLimit: false },
      preValidation: [optionalPublicKey],
      schema: {
        tags: ['Public Catalog'],
        summary: 'Fetch canonical OpenAPI 3.1.0 specification for Sell-Ox Public Developer & Partner REST API',
      },
    },
    async (_req, reply) => {
      reply.header('Cache-Control', 'public, max-age=300');
      return buildPublicOpenApiDocument();
    },
  );

  typed.route({
    method: 'GET',
    url: '/public/v1/modes',
    config: { rateLimit: false },
    preValidation: [requirePublicKey('public:catalog:read')],
    schema: {
      tags: ['Public Catalog'],
      summary: 'List enabled marketplace modes via third-party API key',
      querystring: ModesQuerySchema,
      response: {
        200: apiSuccessSchema(z.array(ModeSummaryDtoSchema)),
      },
    },
    handler: async (req, reply) => {
      reply.header('Vary', 'Accept-Language');
      const data = await configService.listModes(req.query, req.locale);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/public/v1/localities',
    config: { rateLimit: false },
    preValidation: [requirePublicKey('public:catalog:read')],
    schema: {
      tags: ['Public Catalog'],
      summary: 'Search Kerala & South India gazetteer localities via third-party API key',
      querystring: LocalitySearchQuerySchema,
      response: {
        200: apiSuccessSchema(z.array(LocalityDtoSchema)),
      },
    },
    handler: async (req, reply) => {
      reply.header('Vary', 'Accept-Language');
      const data = await configService.searchLocalities(req.query, req.locale);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/public/v1/listings',
    config: { rateLimit: false },
    preValidation: [requirePublicKey('public:listings:read')],
    schema: {
      tags: ['Public Listings'],
      summary: 'Search and paginate active public listings with strict MCP-parity PII and location redaction',
      querystring: PublicListingsQuerySchema,
      response: {
        200: apiSuccessSchema(PublicListingsResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const authKey = getAuthenticatedPublicApiKey(req);
      if (!authKey) {
        throw new ApiHttpError('UNAUTHORIZED', 'Public API key required');
      }
      const data = await publicService.listPublicListings(
        req.query,
        authKey.tier,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/public/v1/listings/:id',
    config: { rateLimit: false },
    preValidation: [requirePublicKey('public:listings:read')],
    schema: {
      tags: ['Public Listings'],
      summary: 'Fetch a single redacted public listing by UUID or SX-* publicCode (MCP redaction parity)',
      params: PublicListingIdParamSchema,
      response: {
        200: apiSuccessSchema(PublicListingDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const data = await publicService.getPublicListingByIdOrCode(req.params.id);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default publicApiRoutes;

