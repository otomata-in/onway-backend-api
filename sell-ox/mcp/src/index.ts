import { fileURLToPath } from 'node:url';
import { createLogger, parseEnv } from '@sellox/config';
import { disconnectDb, getPrismaClient } from '@sellox/db';
import {
  type PrismaApiTokenDelegateLike,
  createPrismaPatTokenRepository,
} from './auth/patAuth.js';
import {
  MCP_SERVER_VERSION,
  type McpServerInstance,
  createMcpHttpServer,
} from './server.js';

export * from './auth/patAuth.js';
export * from './ratelimit/quotaLua.js';
export * from './transport/sessionStore.js';
export * from './transport/streamableHttp.js';
export * from './server.js';

/**
 * Bootstraps the production/local `@sellox/mcp` Streamable HTTP server (`02 §4.3`, `05 §2.1`).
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

  const port = rawEnv.PORT ? Number.parseInt(rawEnv.PORT, 10) : env.MCP_PORT;

  const server = createMcpHttpServer({
    version: MCP_SERVER_VERSION,
    logger,
    redisUrl: env.REDIS_URL,
    patRepository,
    allowedOrigins: env.CORS_ALLOWED_ORIGINS,
    featureMcpWrites: env.FEATURE_MCP_WRITES,
    mcpPublicBaseUrl: env.MCP_PUBLIC_BASE_URL,
    apiInternalBaseUrl: env.API_INTERNAL_BASE_URL,
    dbHealthCheck: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });

  server.attachSignalHandlers(process);

  process.once('SIGTERM', () => {
    void server.close().finally(() => disconnectDb());
  });
  process.once('SIGINT', () => {
    void server.close().finally(() => disconnectDb());
  });

  const bound = await server.listen(port, '0.0.0.0');
  logger.info(
    {
      port: bound.port,
      featureMcpWrites: env.FEATURE_MCP_WRITES,
      oauthEnabled: env.OAUTH_ENABLED,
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
