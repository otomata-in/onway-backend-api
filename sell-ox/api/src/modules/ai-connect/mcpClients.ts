import {
  type ConnectedOAuthClientDto,
  type ConnectedOAuthClientsResponse,
  ConnectedOAuthClientsResponseSchema,
  type McpScope,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { RedisLike } from '../../plugins/redis.js';
import { PRISMA_TO_CONTRACT_MCP_SCOPE, patRedisCacheKey } from './service.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ClientIdParamSchema = z.object({
  clientId: z.string().trim().min(4).max(128),
});

const DisconnectMcpClientResponseSchema = z.object({
  disconnected: z.boolean(),
  clientId: z.string().min(4).max(128),
  revokedAccessTokens: z.number().int().nonnegative(),
  revokedRefreshTokens: z.number().int().nonnegative(),
});

export type DisconnectMcpClientResponse = z.infer<typeof DisconnectMcpClientResponseSchema>;

function mapScope(scope: string): McpScope {
  return PRISMA_TO_CONTRACT_MCP_SCOPE[scope] ?? 'listings:read';
}

export interface McpClientsServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly now?: () => Date;
}

export class McpClientsService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly getNow: () => Date;

  constructor(deps: McpClientsServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.getNow = deps.now ?? (() => new Date());
  }

  /**
   * Lists active OAuth-connected MCP clients for the authenticated user.
   * Never exposes token hashes, client secrets, or raw bearer tokens.
   */
  public async listConnectedClients(userId: string): Promise<ConnectedOAuthClientsResponse> {
    const consents = await this.prisma.oAuthConsent.findMany({
      where: {
        userId,
        revokedAt: null,
        client: {
          revokedAt: null,
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        client: {
          select: {
            id: true,
            clientId: true,
            name: true,
          },
        },
      },
    });

    if (consents.length === 0) {
      return { clients: [] };
    }

    const clientDbIds = consents.map((c) => c.client.id);
    const activeTokens = await this.prisma.apiToken.findMany({
      where: {
        userId,
        kind: 'OAUTH_ACCESS',
        clientId: { in: clientDbIds },
        revokedAt: null,
      },
      select: {
        clientId: true,
        lastUsedAt: true,
        expiresAt: true,
      },
    });

    const tokenStats = new Map<
      string,
      { lastUsedAt: Date | null; expiresAt: Date | null }
    >();

    for (const token of activeTokens) {
      if (!token.clientId) {
        continue;
      }
      const prev = tokenStats.get(token.clientId) ?? { lastUsedAt: null, expiresAt: null };
      const lastUsedAt =
        token.lastUsedAt && (!prev.lastUsedAt || token.lastUsedAt > prev.lastUsedAt)
          ? token.lastUsedAt
          : prev.lastUsedAt;
      const expiresAt =
        token.expiresAt && (!prev.expiresAt || token.expiresAt > prev.expiresAt)
          ? token.expiresAt
          : prev.expiresAt;
      tokenStats.set(token.clientId, { lastUsedAt, expiresAt });
    }

    const clients: ConnectedOAuthClientDto[] = consents.map((consent) => {
      const stats = tokenStats.get(consent.client.id);
      return {
        id: consent.id,
        clientId: consent.client.clientId,
        clientName: consent.client.name,
        scopes: consent.grantedScopes.map(mapScope),
        lastUsedAt: stats?.lastUsedAt ? stats.lastUsedAt.toISOString() : null,
        createdAt: consent.createdAt.toISOString(),
        expiresAt: stats?.expiresAt ? stats.expiresAt.toISOString() : null,
      };
    });

    return { clients };
  }

  /**
   * Disconnects an OAuth-connected MCP client for the authenticated user:
   * - Revokes `OAuthConsent`
   * - Revokes all active `OAuthRefreshToken` rows
   * - Revokes all active `OAUTH_ACCESS` `ApiToken` rows
   * - Immediately evicts all revoked access token hashes from Redis `auth:pat:*`
   */
  public async disconnectClient(
    userId: string,
    clientIdOrUuid: string,
  ): Promise<DisconnectMcpClientResponse> {
    const now = this.getNow();

    const client = await this.prisma.mcpClient.findFirst({
      where: UUID_RE.test(clientIdOrUuid)
        ? { OR: [{ clientId: clientIdOrUuid }, { id: clientIdOrUuid }] }
        : { clientId: clientIdOrUuid },
      select: {
        id: true,
        clientId: true,
      },
    });

    if (!client) {
      throw new ApiHttpError('NOT_FOUND', 'Connected MCP client not found');
    }

    const [activeConsent, activeTokens] = await Promise.all([
      this.prisma.oAuthConsent.findFirst({
        where: { userId, clientId: client.id, revokedAt: null },
        select: { id: true },
      }),
      this.prisma.apiToken.findMany({
        where: {
          userId,
          clientId: client.id,
          kind: 'OAUTH_ACCESS',
          revokedAt: null,
        },
        select: { id: true, tokenHash: true },
      }),
    ]);

    const activeRefreshCount = await this.prisma.oAuthRefreshToken.count({
      where: { userId, clientId: client.id, revokedAt: null },
    });

    if (!activeConsent && activeTokens.length === 0 && activeRefreshCount === 0) {
      throw new ApiHttpError('NOT_FOUND', 'Connected MCP client not found');
    }

    const [, refreshUpdate, accessUpdate] = await this.prisma.$transaction([
      this.prisma.oAuthConsent.updateMany({
        where: { userId, clientId: client.id, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.oAuthRefreshToken.updateMany({
        where: { userId, clientId: client.id, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.apiToken.updateMany({
        where: {
          userId,
          clientId: client.id,
          kind: 'OAUTH_ACCESS',
          revokedAt: null,
        },
        data: { revokedAt: now },
      }),
    ]);

    if (activeTokens.length > 0) {
      const cacheKeys = activeTokens.map((t: { tokenHash: string }) => patRedisCacheKey(t.tokenHash));
      await this.redis.del(...cacheKeys);
    }

    return {
      disconnected: true,
      clientId: client.clientId,
      revokedAccessTokens: accessUpdate.count,
      revokedRefreshTokens: refreshUpdate.count,
    };
  }
}

export interface McpClientsRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Fastify routes plugin for Connected OAuth MCP clients:
 * - `GET /v1/me/mcp-clients`
 * - `DELETE /v1/me/mcp-clients/:clientId`
 */
export const mcpClientsRoutes: FastifyPluginAsync<McpClientsRoutesOptions> = async (
  app: FastifyInstance,
  opts: McpClientsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new McpClientsService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/mcp-clients',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'List connected OAuth MCP clients for the authenticated user',
      response: {
        200: apiSuccessSchema(ConnectedOAuthClientsResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listConnectedClients(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/me/mcp-clients/:clientId',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'Disconnect an OAuth MCP client and revoke all its tokens',
      params: ClientIdParamSchema,
      response: {
        200: apiSuccessSchema(DisconnectMcpClientResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.disconnectClient(req.authUser.userId, req.params.clientId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default mcpClientsRoutes;
