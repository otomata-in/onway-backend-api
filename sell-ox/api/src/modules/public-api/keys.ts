import {
  CreatePublicApiKeyRequestSchema,
  CreatedPublicApiKeyResponseSchema,
  PublicApiKeyIdParamSchema,
  PublicApiKeysListResponseSchema,
  RevokePublicApiKeyResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { PublicApiService } from './service.js';

export interface PublicApiKeysRoutesOptions {
  readonly webBaseUrl?: string;
  readonly now?: () => Date;
}

/**
 * Phase 4 Developer Public API Key Management (`P4-API-01`):
 * - `GET /v1/me/public-api-keys` (prefix-only summary; zero plaintext or SHA-256 hash)
 * - `POST /v1/me/public-api-keys` (issues `sx_pub_test_*` or `sx_pub_live_*` ONCE in RAM, persists SHA-256 `keyHash`)
 * - `DELETE /v1/me/public-api-keys/:id` (revokes immediately + evicts Redis auth cache)
 */
const publicApiKeysRoutes: FastifyPluginAsync<PublicApiKeysRoutesOptions> = async (
  app: FastifyInstance,
  opts: PublicApiKeysRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new PublicApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.webBaseUrl !== undefined ? { webBaseUrl: opts.webBaseUrl } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/public-api-keys',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Public API Keys'],
      summary: 'List developer Public REST API keys (exposes keyPrefix only; never plaintextKey or keyHash)',
      response: {
        200: apiSuccessSchema(PublicApiKeysListResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listKeys(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/me/public-api-keys',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Public API Keys'],
      summary: 'Issue a tiered sx_pub_test_* / sx_pub_live_* Public REST API key (plaintext returned once only)',
      body: CreatePublicApiKeyRequestSchema,
      response: {
        201: apiSuccessSchema(CreatedPublicApiKeyResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createKey(req.authUser.userId, req.body);
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/me/public-api-keys/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Public API Keys'],
      summary: 'Revoke a developer Public REST API key immediately and evict Redis auth cache',
      params: PublicApiKeyIdParamSchema,
      response: {
        200: apiSuccessSchema(RevokePublicApiKeyResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.revokeKey(req.authUser.userId, req.params.id);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default publicApiKeysRoutes;

