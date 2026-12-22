import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { type Logger, createLogger } from '@sellox/config';
import { Redis } from 'ioredis';
import {
  PatAuthenticator,
  type PatTokenRepository,
} from './auth/patAuth.js';
import {
  type OAuthRouter,
  type OAuthRouterOptions,
  type OAuthStore,
  createOAuthRouter,
} from './oauth/index.js';
import {
  type McpQuotaMeterOptions,
  type McpRedisLike,
  McpQuotaMeter,
  createInMemoryMcpRedis,
} from './ratelimit/quotaLua.js';
import { McpSessionStore } from './transport/sessionStore.js';
import {
  McpToolRegistry,
  StreamableHttpTransport,
  extractRequestId,
  writeHttpErrorEnvelope,
} from './transport/streamableHttp.js';

export const MCP_SERVER_NAME = 'sellox' as const;
export const MCP_SERVER_VERSION = '0.1.0' as const;
export const READYZ_TIMEOUT_MS = 2_000 as const;

export interface ReadinessCheckResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly error?: string;
}

export interface CreateMcpServerOptions {
  readonly version?: string;
  readonly logger?: Logger;
  readonly redis?: McpRedisLike;
  readonly redisUrl?: string;
  readonly patRepository: PatTokenRepository;
  readonly registry?: McpToolRegistry;
  readonly allowedOrigins?: readonly string[];
  readonly featureMcpWrites?: boolean;
  readonly mcpPublicBaseUrl?: string;
  readonly oauthEnabled?: boolean;
  readonly oauthRouter?: OAuthRouter;
  readonly oauthStore?: OAuthStore;
  readonly oauthIssuer?: string;
  readonly resolveOAuthUserId?: OAuthRouterOptions['resolveUserId'];
  readonly onOAuthTokensRevoked?: OAuthRouterOptions['onTokensRevoked'];
  readonly apiInternalBaseUrl?: string;
  readonly sseKeepaliveMs?: number;
  readonly sessionTtlSec?: number;
  readonly patCacheTtlSec?: number;
  readonly quotaTierOverrides?: McpQuotaMeterOptions['tierOverrides'];
  readonly dbHealthCheck?: () => Promise<void>;
  readonly apiHealthCheck?: () => Promise<void>;
  readonly readyzTimeoutMs?: number;
}

export interface McpServerInstance {
  readonly httpServer: http.Server;
  readonly registry: McpToolRegistry;
  readonly sessionStore: McpSessionStore;
  readonly quotaMeter: McpQuotaMeter;
  readonly patAuth: PatAuthenticator;
  readonly oauthRouter?: OAuthRouter;
  readonly redis: McpRedisLike;
  listen(port?: number, host?: string): Promise<{ readonly url: string; readonly port: number; readonly host: string }>;
  close(): Promise<void>;
  attachSignalHandlers(target?: NodeJS.EventEmitter): () => void;
}

function normalizeInternalBaseUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) {
    return undefined;
  }
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return undefined;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  // Render `fromService.property: hostport` omits `http://` (`13 §5.2`)
  return `http://${trimmed}`;
}

async function runTimedProbe(
  fn: () => Promise<void>,
  timeoutMs: number,
): Promise<ReadinessCheckResult> {
  const startedAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Probe timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        if (typeof timer.unref === 'function') {
          timer.unref();
        }
      }),
    ]);
    return {
      ok: true,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Builds the Node 22 native `http.Server` for `@sellox/mcp` serving `/health`, `/healthz`,
 * `/readyz`, and Streamable HTTP `/mcp` (`POST`, `GET` SSE, `DELETE`) with zero Fastify/BullMQ imports.
 */
export function createMcpHttpServer(options: CreateMcpServerOptions): McpServerInstance {
  const version = options.version ?? MCP_SERVER_VERSION;
  const logger = options.logger ?? createLogger({ service: 'sellox-mcp' });
  const allowedOrigins = options.allowedOrigins ?? [
    'http://localhost:4300',
    'https://claude.ai',
    'https://chatgpt.com',
    'https://aistudio.google.com',
  ];
  const featureMcpWrites = options.featureMcpWrites ?? false;
  const readyzTimeoutMs = options.readyzTimeoutMs ?? READYZ_TIMEOUT_MS;
  const apiInternalBaseUrl = normalizeInternalBaseUrl(options.apiInternalBaseUrl);

  let redis: McpRedisLike;
  let ownsRedis = false;
  if (options.redis) {
    redis = options.redis;
  } else if (options.redisUrl) {
    const parsedUrl = new URL(options.redisUrl);
    redis = new Redis(options.redisUrl, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: false,
      lazyConnect: true,
      ...(parsedUrl.protocol === 'rediss:' ? { tls: {} } : {}),
    }) as unknown as McpRedisLike;
    ownsRedis = true;
  } else {
    redis = createInMemoryMcpRedis();
  }

  const registry = options.registry ?? new McpToolRegistry();
  const sessionStore = new McpSessionStore({
    redis,
    ...(options.sessionTtlSec !== undefined ? { ttlSec: options.sessionTtlSec } : {}),
  });
  const quotaMeter = new McpQuotaMeter({
    redis,
    ...(options.quotaTierOverrides !== undefined
      ? { tierOverrides: options.quotaTierOverrides }
      : {}),
  });
  const patAuth = new PatAuthenticator({
    redis,
    repository: options.patRepository,
    ...(options.mcpPublicBaseUrl !== undefined
      ? { mcpPublicBaseUrl: options.mcpPublicBaseUrl }
      : {}),
    ...(options.patCacheTtlSec !== undefined ? { cacheTtlSec: options.patCacheTtlSec } : {}),
  });

  const oauthRouter =
    options.oauthRouter ??
    (options.oauthEnabled
      ? createOAuthRouter({
          mcpPublicBaseUrl: options.mcpPublicBaseUrl ?? 'http://localhost:4200',
          redis,
          ...(options.oauthIssuer !== undefined ? { issuer: options.oauthIssuer } : {}),
          ...(options.oauthStore !== undefined ? { store: options.oauthStore } : {}),
          ...(options.resolveOAuthUserId !== undefined
            ? { resolveUserId: options.resolveOAuthUserId }
            : {}),
          ...(options.onOAuthTokensRevoked !== undefined
            ? { onTokensRevoked: options.onOAuthTokensRevoked }
            : {}),
        })
      : undefined);

  const transport = new StreamableHttpTransport({
    serverName: MCP_SERVER_NAME,
    serverVersion: version,
    allowedOrigins,
    featureMcpWrites,
    patAuth,
    sessionStore,
    quotaMeter,
    registry,
    logger,
    ...(options.sseKeepaliveMs !== undefined ? { sseKeepaliveMs: options.sseKeepaliveMs } : {}),
  });

  const dbProbeFn =
    options.dbHealthCheck ??
    (async (): Promise<void> => {
      // No-op when running with in-memory test repository unless explicitly provided
    });

  const apiProbeFn =
    options.apiHealthCheck ??
    (apiInternalBaseUrl
      ? async (): Promise<void> => {
          const resp = await fetch(`${apiInternalBaseUrl}/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(Math.min(1_500, readyzTimeoutMs)),
          });
          if (!resp.ok) {
            throw new Error(`Internal API health check returned HTTP ${resp.status}`);
          }
        }
      : async (): Promise<void> => {
          // Optional when API_INTERNAL_BASE_URL is omitted in unit tests
        });

  const handleHttpRequest = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const requestId = extractRequestId(req.headers['x-request-id']);
    const rawUrl = req.url ?? '/';
    const pathname = rawUrl.split('?')[0] ?? '/';
    const method = (req.method ?? 'GET').toUpperCase();

    if ((pathname === '/health' || pathname === '/healthz') && method === 'GET') {
      const payload = JSON.stringify({
        status: 'ok',
        service: 'sellox-mcp',
        version,
        data: {
          status: 'ok',
          service: 'sellox-mcp',
          version,
        },
      });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(Buffer.byteLength(payload)),
        'X-Request-Id': requestId,
      });
      res.end(payload);
      return;
    }

    if (pathname === '/readyz' && method === 'GET') {
      const [dbCheck, redisCheck, apiCheck] = await Promise.all([
        runTimedProbe(dbProbeFn, readyzTimeoutMs),
        runTimedProbe(async () => {
          const pong = await redis.ping();
          if (pong !== 'PONG') {
            throw new Error(`Unexpected Redis PING response: ${pong}`);
          }
        }, readyzTimeoutMs),
        runTimedProbe(apiProbeFn, readyzTimeoutMs),
      ]);

      const allOk = dbCheck.ok && redisCheck.ok && apiCheck.ok;
      const checks = {
        db: dbCheck,
        redis: redisCheck,
        api: apiCheck,
      };

      if (!allOk) {
        const errPayload = JSON.stringify({
          error: {
            code: 'UPSTREAM_UNAVAILABLE',
            message: 'One or more MCP upstream readiness dependencies failed',
            requestId,
          },
          checks,
        });
        res.writeHead(503, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': String(Buffer.byteLength(errPayload)),
          'X-Request-Id': requestId,
        });
        res.end(errPayload);
        return;
      }

      const readyPayload = JSON.stringify({
        status: 'ready',
        service: 'sellox-mcp',
        version,
        checks,
        data: {
          status: 'ready',
          service: 'sellox-mcp',
          version,
          checks,
        },
      });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(Buffer.byteLength(readyPayload)),
        'X-Request-Id': requestId,
      });
      res.end(readyPayload);
      return;
    }

    if (pathname === '/mcp') {
      await transport.handleRequest(req, res);
      return;
    }

    if (oauthRouter && (await oauthRouter.handleRequest(req, res, pathname))) {
      return;
    }

    writeHttpErrorEnvelope(res, {
      statusCode: 404,
      code: 'NOT_FOUND',
      message: `Route ${method} ${pathname} not found`,
      requestId,
    });
  };

  const httpServer = http.createServer((req, res) => {
    void handleHttpRequest(req, res).catch((err) => {
      logger.error(
        { errMessage: err instanceof Error ? err.message : String(err) },
        'Fatal unhandled exception in MCP HTTP server listener',
      );
      if (!res.headersSent) {
        writeHttpErrorEnvelope(res, {
          statusCode: 500,
          code: 'INTERNAL_ERROR',
          message: 'Internal server error',
          requestId: extractRequestId(req.headers['x-request-id']),
        });
      }
    });
  });

  let closePromise: Promise<void> | null = null;

  const close = (): Promise<void> => {
    if (closePromise) {
      return closePromise;
    }

    closePromise = (async () => {
      transport.closeAllSseStreams();

      if (httpServer.listening) {
        await new Promise<void>((resolve, reject) => {
          httpServer.close((err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        });
      }

      if (ownsRedis) {
        try {
          await redis.quit();
        } catch {
          redis.disconnect();
        }
      }
    })();

    return closePromise;
  };

  const listen = async (
    port = 4200,
    host = '0.0.0.0',
  ): Promise<{ readonly url: string; readonly port: number; readonly host: string }> => {
    await new Promise<void>((resolve, reject) => {
      const onError = (err: Error): void => {
        httpServer.off('listening', onListening);
        reject(err);
      };
      const onListening = (): void => {
        httpServer.off('error', onError);
        resolve();
      };
      httpServer.once('error', onError);
      httpServer.once('listening', onListening);
      httpServer.listen(port, host);
    });

    const addr = httpServer.address() as AddressInfo;
    const boundHost = addr.address === '::' || addr.address === '0.0.0.0' ? '127.0.0.1' : addr.address;
    return {
      url: `http://${boundHost}:${addr.port}`,
      port: addr.port,
      host: addr.address,
    };
  };

  const attachSignalHandlers = (target: NodeJS.EventEmitter = process): (() => void) => {
    const onSignal = (): void => {
      void close();
    };
    target.on('SIGTERM', onSignal);
    target.on('SIGINT', onSignal);
    return (): void => {
      target.off('SIGTERM', onSignal);
      target.off('SIGINT', onSignal);
    };
  };

  return {
    httpServer,
    registry,
    sessionStore,
    quotaMeter,
    patAuth,
    ...(oauthRouter !== undefined ? { oauthRouter } : {}),
    redis,
    listen,
    close,
    attachSignalHandlers,
  };
}
