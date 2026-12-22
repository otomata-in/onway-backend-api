import {
  ApiTokenIdParamSchema,
  CreatedPatTokenResponseSchema,
  DEFAULT_PAT_EXPIRY_DAYS,
  MAX_PAT_EXPIRY_DAYS,
  MIN_PAT_EXPIRY_DAYS,
  McpActivityQuerySchema,
  McpAuditEntryDtoSchema,
  McpScopeSchema,
  McpStatusDtoSchema,
  PaginationMetaSchema,
  PatTokenSummaryDtoSchema,
  RevokeAllPatTokensResponseSchema,
  RevokePatTokenResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { AiConnectService } from './service.js';

export interface AiConnectRoutesOptions {
  readonly mcpPublicBaseUrl?: string;
  readonly now?: () => Date;
}

/**
 * Accepts any canonical `McpScope` so that Phase 1 write scopes reach
 * `AiConnectService.createPatToken` and fail with canonical `403 FORBIDDEN`
 * (per `04 §2.12` and `05 §3.2`) rather than a generic schema `400`.
 */
const CreatePatTokenRouteBodySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    scopes: z.array(McpScopeSchema).min(1).max(8),
    expiresInDays: z
      .number()
      .int()
      .min(MIN_PAT_EXPIRY_DAYS)
      .max(MAX_PAT_EXPIRY_DAYS)
      .default(DEFAULT_PAT_EXPIRY_DAYS),
  })
  .superRefine((body, ctx) => {
    if (new Set(body.scopes).size !== body.scopes.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scopes'],
        message: 'scopes must not contain duplicate values',
      });
    }
  });

const PaginatedMcpActivitySchema = z.object({
  data: z.array(McpAuditEntryDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

const aiConnectRoutes: FastifyPluginAsync<AiConnectRoutesOptions> = async (
  app: FastifyInstance,
  opts: AiConnectRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new AiConnectService({
    prisma: app.prisma,
    redis: app.redis,
    mcpPublicBaseUrl: opts.mcpPublicBaseUrl ?? app.config.MCP_PUBLIC_BASE_URL,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/api-tokens',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'List active Personal Access Tokens (never exposes raw token or hash)',
      response: {
        200: apiSuccessSchema(z.array(PatTokenSummaryDtoSchema)),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listApiTokens(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/me/api-tokens',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Create a read-only Phase 1 PAT (returns plaintext sx_pat_* once only)',
      body: CreatePatTokenRouteBodySchema,
      response: {
        201: apiSuccessSchema(CreatedPatTokenResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createPatToken({
        userId: req.authUser.userId,
        name: req.body.name,
        scopes: req.body.scopes,
        expiresInDays: req.body.expiresInDays,
      });
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/me/api-tokens/revoke-all',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Revoke all active PATs and immediately evict Redis auth:pat:* cache entries',
      response: {
        200: apiSuccessSchema(RevokeAllPatTokensResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.revokeAllApiTokens(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/me/api-tokens/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Revoke a single PAT and immediately evict Redis auth:pat:* cache entry',
      params: ApiTokenIdParamSchema,
      response: {
        200: apiSuccessSchema(RevokePatTokenResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.revokeApiToken(req.authUser.userId, req.params.id);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/mcp-activity',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Fetch caller MCP tool invocation audit log',
      querystring: McpActivityQuerySchema,
      response: {
        200: PaginatedMcpActivitySchema,
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const res = await service.getMcpActivity({
        userId: req.authUser.userId,
        ...(req.query.tool !== undefined ? { tool: req.query.tool } : {}),
        limit: req.query.limit,
        ...(req.query.cursor !== undefined ? { cursor: req.query.cursor } : {}),
      });
      return {
        data: res.data,
        meta: {
          requestId: req.requestId,
          cursor: res.cursor,
          nextCursor: res.nextCursor,
          hasMore: res.hasMore,
          limit: req.query.limit,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/mcp-status',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Fetch MCP endpoint status, feature gates, and caller daily quota usage',
      response: {
        200: apiSuccessSchema(McpStatusDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getMcpStatus(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default aiConnectRoutes;
