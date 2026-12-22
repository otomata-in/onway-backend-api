import { apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { patRedisCacheKey } from '../ai-connect/service.js';

const MS_PER_HOUR = 3_600_000;

const TokenIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const AdminMcpUsageQuerySchema = z.object({
  windowHours: z.coerce.number().int().min(1).max(720).default(24),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const AdminMcpTopClientDtoSchema = z.object({
  clientId: z.string(),
  clientName: z.string(),
  callCount: z.number().int().nonnegative(),
  errorCount: z.number().int().nonnegative(),
  totalResultRows: z.number().int().nonnegative(),
});

export const AdminFlaggedMcpSignalDtoSchema = z.object({
  signalId: z.string().uuid(),
  targetType: z.string(),
  targetId: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  riskLevel: z.string(),
  createdAt: z.string().datetime(),
});

export const AdminMcpUsageResponseSchema = z.object({
  windowHours: z.number().int().positive(),
  totalCalls: z.number().int().nonnegative(),
  errorCalls: z.number().int().nonnegative(),
  quotaExceededCalls: z.number().int().nonnegative(),
  activePatCount: z.number().int().nonnegative(),
  activeOauthTokenCount: z.number().int().nonnegative(),
  topClients: z.array(AdminMcpTopClientDtoSchema),
  flaggedScrapingSignals: z.array(AdminFlaggedMcpSignalDtoSchema),
  generatedAt: z.string().datetime(),
});

export type AdminMcpUsageResponse = z.infer<typeof AdminMcpUsageResponseSchema>;

export const AdminRevokeApiTokenResponseSchema = z.object({
  id: z.string().uuid(),
  tokenPrefix: z.string().min(1),
  revoked: z.boolean(),
  revokedAt: z.string().datetime(),
  cacheKeyEvicted: z.boolean(),
});

export type AdminRevokeApiTokenResponse = z.infer<
  typeof AdminRevokeApiTokenResponseSchema
>;

export interface AdminMcpUsageRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Phase 3 Admin MCP Governance, Scraping Monitor & Instant Token Kill Switch (`P3-API-03`, `05 §8`, `09 §12.4`):
 * - `GET /v1/admin/mcp-usage` (`MODERATOR` / `ADMIN`)
 * - `DELETE /v1/admin/api-tokens/:id` (`MODERATOR` / `ADMIN`; sets `revokedAt` and evicts Redis `auth:pat:*` immediately)
 */
const adminMcpUsageRoutes: FastifyPluginAsync<AdminMcpUsageRoutesOptions> = async (
  app: FastifyInstance,
  opts: AdminMcpUsageRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');
  const getNow = opts.now ?? (() => new Date());

  typed.route({
    method: 'GET',
    url: '/v1/admin/mcp-usage',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Inspect MCP call volume, top OAuth clients, quota spikes, and SUSPICIOUS_MCP_SCRAPING signals (MODERATOR/ADMIN only)',
      querystring: AdminMcpUsageQuerySchema,
      response: {
        200: apiSuccessSchema(AdminMcpUsageResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');

      const now = getNow();
      const since = new Date(now.getTime() - req.query.windowHours * MS_PER_HOUR);

      const [
        totalCalls,
        errorCalls,
        quotaExceededCalls,
        activePatCount,
        activeOauthTokenCount,
        recentLogs,
        scrapingSignals,
      ] = await Promise.all([
        app.prisma.mcpAuditLog.count({
          where: { createdAt: { gte: since } },
        }),
        app.prisma.mcpAuditLog.count({
          where: {
            createdAt: { gte: since },
            statusCode: 'ERROR',
          },
        }),
        app.prisma.mcpAuditLog.count({
          where: {
            createdAt: { gte: since },
            statusCode: 'QUOTA_EXCEEDED',
          },
        }),
        app.prisma.apiToken.count({
          where: { kind: 'PAT', revokedAt: null },
        }),
        app.prisma.apiToken.count({
          where: { kind: 'OAUTH_ACCESS', revokedAt: null },
        }),
        app.prisma.mcpAuditLog.findMany({
          where: { createdAt: { gte: since } },
          orderBy: { createdAt: 'desc' },
          take: 500,
          select: {
            clientId: true,
            statusCode: true,
            resultCount: true,
            client: {
              select: {
                clientId: true,
                name: true,
              },
            },
            apiToken: {
              select: {
                id: true,
                tokenPrefix: true,
                name: true,
              },
            },
          },
        }),
        app.prisma.riskSignal.findMany({
          where: {
            signalType: 'SUSPICIOUS_MCP_SCRAPING',
            resolvedAt: null,
          },
          orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
          take: req.query.limit,
          select: {
            id: true,
            targetType: true,
            targetId: true,
            score: true,
            riskLevel: true,
            createdAt: true,
          },
        }),
      ]);

      const clientAgg = new Map<
        string,
        {
          clientId: string;
          clientName: string;
          callCount: number;
          errorCount: number;
          totalResultRows: number;
        }
      >();

      for (const log of recentLogs) {
        const key =
          log.client?.clientId ??
          (log.apiToken ? `pat:${log.apiToken.tokenPrefix}` : 'direct');
        const name =
          log.client?.name ??
          (log.apiToken ? `PAT (${log.apiToken.name})` : 'Direct PAT/Client');
        const entry = clientAgg.get(key) ?? {
          clientId: key,
          clientName: name,
          callCount: 0,
          errorCount: 0,
          totalResultRows: 0,
        };
        entry.callCount += 1;
        if (log.statusCode === 'ERROR' || log.statusCode === 'QUOTA_EXCEEDED') {
          entry.errorCount += 1;
        }
        entry.totalResultRows += Math.max(0, log.resultCount ?? 0);
        clientAgg.set(key, entry);
      }

      const topClients = [...clientAgg.values()]
        .sort((a, b) => b.callCount - a.callCount)
        .slice(0, req.query.limit);

      return {
        data: AdminMcpUsageResponseSchema.parse({
          windowHours: req.query.windowHours,
          totalCalls,
          errorCalls,
          quotaExceededCalls,
          activePatCount,
          activeOauthTokenCount,
          topClients,
          flaggedScrapingSignals: scrapingSignals.map((s) => ({
            signalId: s.id,
            targetType: s.targetType,
            targetId: s.targetId,
            score: s.score,
            riskLevel: s.riskLevel,
            createdAt: s.createdAt.toISOString(),
          })),
          generatedAt: now.toISOString(),
        }),
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/admin/api-tokens/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Emergency-revoke an MCP API token (PAT or OAuth access token) and evict Redis auth:pat:* cache immediately',
      params: TokenIdParamSchema,
      response: {
        200: apiSuccessSchema(AdminRevokeApiTokenResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const token = await app.prisma.apiToken.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          userId: true,
          tokenPrefix: true,
          tokenHash: true,
          revokedAt: true,
        },
      });

      if (!token) {
        throw new ApiHttpError('NOT_FOUND', `API token "${req.params.id}" not found`);
      }

      const now = getNow();
      const revokedAt = token.revokedAt ?? now;

      if (token.revokedAt === null) {
        await app.prisma.apiToken.update({
          where: { id: token.id },
          data: { revokedAt: now },
        });
      }

      // Immediately evict cached token digest from Redis (`auth:pat:<sha256>`)
      await app.redis.del(patRedisCacheKey(token.tokenHash));

      return {
        data: AdminRevokeApiTokenResponseSchema.parse({
          id: token.id,
          tokenPrefix: token.tokenPrefix,
          revoked: true,
          revokedAt: revokedAt.toISOString(),
          cacheKeyEvicted: true,
        }),
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default adminMcpUsageRoutes;

