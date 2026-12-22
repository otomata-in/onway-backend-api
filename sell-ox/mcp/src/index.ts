import { fileURLToPath } from 'node:url';
import { CANONICAL_MODES, createLogger, parseEnv } from '@sellox/config';
import { disconnectDb, getPrismaClient } from '@sellox/db';
import {
  McpAuditWriter,
  type PrismaMcpAuditLogDelegateLike,
} from './audit/audit-writer.js';
import {
  type PrismaApiTokenDelegateLike,
  createPrismaPatTokenRepository,
} from './auth/patAuth.js';
import {
  type PrismaOAuthConsentDelegateLike,
  createClientPolicyResolver,
  createPrismaClientPolicyRepository,
} from './auth/clientPolicy.js';
import {
  MCP_SERVER_VERSION,
  type McpServerInstance,
  createMcpHttpServer,
} from './server.js';
import {
  type McpReadToolsDataSource,
  registerPhase1McpTools,
} from './tools/registry.js';
import { registerPhase2ReadTools } from './tools/p2ReadTools.js';
import { registerPhase2WriteTools } from './tools/p2WriteTools.js';
import { registerPhase3WriteTools } from './tools/sendMessage.js';
import { createInternalMcpBridgeClient } from './bridge/internalClient.js';
import { registerSelloxResources } from './resources/index.js';
import { registerSelloxPrompts } from './prompts/index.js';
import { McpToolRegistry } from './transport/streamableHttp.js';

export * from './auth/patAuth.js';
export * from './auth/clientPolicy.js';
export * from './oauth/index.js';
export * from './ratelimit/quotaLua.js';
export * from './transport/sessionStore.js';
export * from './transport/streamableHttp.js';
export * from './server.js';
export * from './audit/audit-writer.js';
export * from './redact/dtoRedactor.js';
export * from './redact/sanitizer.js';
export * from './bridge/internalClient.js';
export * from './elicitation/index.js';
export * from './resources/index.js';
export * from './prompts/index.js';
export * from './tools/registry.js';
export * from './tools/p2ReadTools.js';
export * from './tools/p2WriteTools.js';
export * from './tools/sendMessage.js';

/**
 * Creates a read-only Phase 1 `McpReadToolsDataSource` backed by `@sellox/config`
 * canonical metadata and optional Prisma read queries (`00 §11`, `05 §4`).
 * Never writes directly to core marketplace tables.
 */
export function createPhase1McpDataSource(): McpReadToolsDataSource {
  return {
    async listModes({ includeDisabled }) {
      return CANONICAL_MODES.filter((mode) => includeDisabled || mode.isMvp).map((mode) => ({
        key: mode.key,
        nameEn: mode.nameEn,
        nameMl: mode.nameMl,
        themePrimary: mode.themePrimaryHex,
        defaultRadiusKm: mode.defaultRadiusKm,
        enabled: mode.isMvp,
        isVirtual: mode.isVirtual,
        categories: [],
      }));
    },
    async getCategorySchema() {
      return null;
    },
    async searchListings() {
      return {
        items: [],
        resolvedLocality: null,
        nextCursor: null,
        hasMore: false,
        totalApprox: 0,
      };
    },
    async nearbyListings() {
      return {
        items: [],
        nextCursor: null,
        hasMore: false,
        totalApprox: 0,
      };
    },
    async getListing() {
      return null;
    },
    async getListingsByIds() {
      return [];
    },
    async getMarketStats() {
      return null;
    },
    async listMyListings() {
      return {
        quota: {
          activeUsed: 0,
          activeLimit: 10,
          draftCount: 0,
        },
        items: [],
        nextCursor: null,
        hasMore: false,
      };
    },
  };
}

/**
 * Bootstraps the production/local `@sellox/mcp` Streamable HTTP server (`02 §4.3`, `05 §2.1`).
 * Mounts all Phase 1 canonical `7+1` read tools with `dtoRedactor`, `sanitizer`, and `McpAuditWriter`.
 */
export async function bootstrapMcpRuntime(
  rawEnv: NodeJS.ProcessEnv = process.env,
): Promise<McpServerInstance> {
  const env = parseEnv(rawEnv, 'mcp');
  const logger = createLogger({
    service: env.OTEL_SERVICE_NAME === 'sellox' ? 'sellox-mcp' : env.OTEL_SERVICE_NAME,
    env: env.NODE_ENV,
    level: env.LOG_LEVEL,
  });

  const prisma = getPrismaClient();
  const patRepository = createPrismaPatTokenRepository(
    prisma as unknown as PrismaApiTokenDelegateLike,
  );

  const auditWriter = new McpAuditWriter({
    delegate: prisma as unknown as PrismaMcpAuditLogDelegateLike,
    onError: (err, batchSize) => {
      logger.error(
        { batchSize, errMessage: err instanceof Error ? err.message : String(err) },
        'Failed to flush MCP audit log batch',
      );
    },
  });

  const registry = new McpToolRegistry();
  const dataSource = createPhase1McpDataSource();
  registerPhase1McpTools(registry, {
    dataSource,
    auditWriter,
  });

  if (env.FEATURE_MCP_WRITES) {
    registerPhase2ReadTools(registry, { dataSource, auditWriter });
    registerSelloxResources(registry);
    registerSelloxPrompts(registry);

    const internalToken = rawEnv.INTERNAL_MCP_TOKEN ?? '';
    if (env.API_INTERNAL_BASE_URL && internalToken) {
      const bridgeClient = createInternalMcpBridgeClient({
        baseUrl: env.API_INTERNAL_BASE_URL,
        internalToken,
      });
      const clientPolicyResolver = createClientPolicyResolver({
        repository: createPrismaClientPolicyRepository(
          prisma as unknown as PrismaOAuthConsentDelegateLike,
        ),
      });
      registerPhase2WriteTools(registry, {
        bridgeClient,
        auditWriter,
        clientPolicyResolver,
      });
      registerPhase3WriteTools(registry, {
        bridgeClient,
        auditWriter,
        clientPolicyResolver,
        dataSource,
      });
    }
  }

  const port = rawEnv.PORT ? Number.parseInt(rawEnv.PORT, 10) : env.MCP_PORT;

  const server = createMcpHttpServer({
    version: MCP_SERVER_VERSION,
    logger,
    redisUrl: env.REDIS_URL,
    patRepository,
    registry,
    allowedOrigins: env.CORS_ALLOWED_ORIGINS,
    featureMcpWrites: env.FEATURE_MCP_WRITES,
    oauthEnabled: env.OAUTH_ENABLED,
    mcpPublicBaseUrl: env.MCP_PUBLIC_BASE_URL,
    apiInternalBaseUrl: env.API_INTERNAL_BASE_URL,
    dbHealthCheck: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });

  server.attachSignalHandlers(process);

  const shutdown = (): void => {
    void server
      .close()
      .finally(() => auditWriter.close())
      .finally(() => disconnectDb());
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  const bound = await server.listen(port, '0.0.0.0');
  logger.info(
    {
      port: bound.port,
      featureMcpWrites: env.FEATURE_MCP_WRITES,
      oauthEnabled: env.OAUTH_ENABLED,
      visibleAnonymousTools: registry.listVisibleTools({
        principal: {
          kind: 'ANONYMOUS',
          principalHash: 'startup',
          ipHash: 'startup',
          scopes: [],
          quotaTier: 'ANON',
          userId: null,
          tokenId: null,
          clientId: null,
          clientName: 'anonymous',
        },
        featureMcpWrites: env.FEATURE_MCP_WRITES,
      }).length,
    },
    'sellox-mcp Streamable HTTP server listening',
  );

  return server;
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  void bootstrapMcpRuntime();
}
