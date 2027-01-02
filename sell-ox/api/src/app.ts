import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import {
  type ApiEnv,
  DEFAULT_REDACT_CENSOR,
  LOCAL_DEV_PORTS,
  LOGGER_REDACT_PATHS,
  type Logger,
  parseEnv,
} from '@sellox/config';
import { apiSuccessSchema } from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import Fastify, { type FastifyBaseLogger, type FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  type GoogleTokenVerifier,
  JwksGoogleTokenVerifier,
   type MockGoogleTokenVerifier,
  type VerifiedGoogleIdentity,
  createMockGoogleTokenVerifier,
} from './modules/auth/googleVerifier.js';
import {
  ConsoleOtpProvider,
  type DispatchedOtpRecord,
  HttpSmsOtpProvider,
  TwilioVerifyOtpProvider,
  TwoFactorOtpProvider,
  type OtpProviderAdapter,
  type SendOtpInput,
  createOtpProvider,
  generateOtpCode,
  hashOtpCode,
  isOtpBypassMatch,
  maskEmail,
  maskPhoneE164,
} from './modules/auth/otpProvider.js';
import authRoutes, { type AuthRoutesOptions } from './modules/auth/routes.js';
import {
  type AppReviewAccountConfig,
  AuthService,
  type AuthServiceDeps,
  generateOpaqueRefreshToken,
  hashRefreshToken,
  resolveAppReviewAccount,
} from './modules/auth/service.js';
import configRoutes from './modules/config/routes.js';
import {
  CONFIG_CACHE_TTL_SEC,
  ConfigService,
  REDIS_KEYS,
  computeWeakEtag,
  isVersionBelowMinimum,
  matchesIfNoneMatch,
} from './modules/config/service.js';
import dealersRoutes from './modules/dealers/routes.js';
import healthRoutes from './modules/health/routes.js';
import {
  PHASE1_MODULE_NAMES,
  PHASE2_MODULE_NAMES,
  PHASE3_MODULE_NAMES,
  PHASE4_MODULE_NAMES,
  type Phase1ModuleName,
  type Phase1ModulesOptions,
  type Phase2ModuleName,
  type Phase2ModulesOptions,
  type Phase3ModuleName,
  type Phase3ModulesOptions,
  type Phase4ModuleName,
  type Phase4ModulesOptions,
  registerPhase1Modules,
  registerPhase2Modules,
  registerPhase3Modules,
  registerPhase4Modules,
} from './modules/index.js';
import meDevicesRoutes from './modules/me/devices.js';
import meProfileRoutes from './modules/me/profile.js';
import openapiPlugin, { getOpenApiDocument, type OpenApiPluginOptions } from './openapi.js';
import authPlugin, {
  type AuthUser,
  type SignAccessTokenInput,
  type SignAccessTokenOptions,
  constantTimeTokenEquals,
  signAccessToken,
  verifyAccessToken,
} from './plugins/auth.js';
import dbPlugin, { type DbPluginOptions } from './plugins/db.js';
import errorHandlerPlugin, {
  ApiHttpError,
  type ApiHttpErrorOptions,
  DEFAULT_ERROR_MESSAGES,
} from './plugins/error-handler.js';
import idempotencyPlugin, {
  type IdempotencyPluginOptions,
  type RouteIdempotencyConfig,
  type RouteIdempotencyOptions,
  computeIdempotencyRequestHash,
} from './plugins/idempotency.js';
import otelPlugin, {
  extractOrGenerateRequestId,
  extractOrGenerateTraceContext,
  parseAcceptLanguage,
} from './plugins/otel.js';
import queuesPlugin, {
  PHASE1_QUEUE_NAMES,
  type EnqueuedJobRecord,
  type InMemoryQueueRegistry,
  type Phase1QueueName,
  type QueueProducer,
  type QueueRegistry,
  createBullMqQueueRegistry,
  createInMemoryQueueRegistry,
} from './plugins/queues.js';
import rateLimitPlugin, {
  RATE_BUCKETS,
  type RateLimitBucketId,
  type RateLimitBucketSpec,
  type RateLimitPluginOptions,
  type RouteRateLimitConfig,
} from './plugins/rate-limit.js';
import redisPlugin, {
  InMemoryRedis,
  type InMemoryRedisOptions,
  type RedisLike,
  SLIDING_WINDOW_LUA_SCRIPT,
  createInMemoryRedis,
} from './plugins/redis.js';
import s3Plugin, {
  type CreatePresignedPutUrlParams,
  type HeadObjectResult,
  type InMemoryS3Service,
  type PresignedPutUrlResult,
  type S3Service,
  createInMemoryS3Service,
  validatePresignMediaConstraints,
} from './plugins/s3.js';
import type { Broadcaster } from './realtime/broadcaster.js';
import { attachRealtimeServer } from './realtime/socket-server.js';
import zodPlugin, { extractValidationDetails, isRequestValidationError } from './plugins/zod.js';

declare module 'fastify' {
  interface FastifyInstance {
    config: ApiEnv;
    realtimeBroadcaster: Broadcaster | null;
  }
}

const TEST_FALLBACK_ENV: Readonly<Record<string, string>> = Object.freeze({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgresql://sellox:sellox@localhost:5436/sellox_test',
  REDIS_URL: 'redis://localhost:6382/0',
  JWT_ACCESS_SECRET: 'test-jwt-access-secret-minimum-32-chars-active!',
  JWT_REFRESH_PEPPER: 'test-jwt-refresh-pepper-minimum-32-chars-value!',
  LOCATION_FUZZ_SECRET: 'test-location-fuzz-secret-minimum-32-chars-val!',
  S3_ENDPOINT: 'http://localhost:9020',
  S3_REGION: 'auto',
  S3_BUCKET: 'sellox-media',
  S3_ACCESS_KEY_ID: 'selloxminio',
  S3_SECRET_ACCESS_KEY: 'selloxminiopassword',
  CDN_BASE_URL: 'http://localhost:9020/sellox-media',
  MCP_PUBLIC_BASE_URL: `http://localhost:${LOCAL_DEV_PORTS.MCP}`,
  API_INTERNAL_BASE_URL: `http://localhost:${LOCAL_DEV_PORTS.API}`,
  MCP_INTERNAL_SERVICE_TOKEN: 'test-mcp-internal-service-token-min-32-chars!!',
});

export interface BuildAppOptions {
  readonly config?: ApiEnv;
  readonly env?: NodeJS.ProcessEnv;
  readonly logger?: boolean;
  readonly loggerInstance?: Logger;
  readonly trustProxy?: boolean;
  readonly bodyLimitBytes?: number;
  readonly prisma?: PrismaClient;
  readonly closeDbOnShutdown?: boolean;
  readonly redis?: RedisLike;
  readonly closeRedisOnShutdown?: boolean;
  readonly s3?: S3Service;
  readonly queues?: QueueRegistry;
  readonly rateLimit?: RateLimitPluginOptions;
  readonly idempotency?: IdempotencyPluginOptions;
  readonly openapi?: OpenApiPluginOptions;
  readonly auth?: AuthRoutesOptions;
  readonly phase1Modules?: Phase1ModulesOptions;
  readonly phase2Modules?: Phase2ModulesOptions;
  readonly phase3Modules?: Phase3ModulesOptions;
  readonly phase4Modules?: Phase4ModulesOptions;
  /** Attach the Socket.IO `/rt` gateway (on for the real server process). */
  readonly realtime?: boolean;
  readonly disableDefaultRoutes?: boolean;
  readonly healthProbeTimeoutMs?: number;
  readonly registerBaselineHealth?: boolean;
}

function resolveApiConfig(opts: BuildAppOptions): ApiEnv {
  if (opts.config) {
    return opts.config;
  }

  const rawSource: NodeJS.ProcessEnv = opts.env ?? process.env;
  const candidateNodeEnv = (rawSource.NODE_ENV ?? process.env.NODE_ENV ?? 'development').trim();

  // Under NODE_ENV === 'test', supply deterministic non-prod defaults for any omitted fields
  // while still running `parseEnv(..., 'api')` validation. Production NEVER receives fallback secrets.
  if (candidateNodeEnv === 'test') {
    const mergedTestEnv: NodeJS.ProcessEnv = {
      ...TEST_FALLBACK_ENV,
      ...Object.fromEntries(Object.entries(rawSource).filter(([, value]) => value !== undefined)),
      NODE_ENV: 'test',
    };
    return parseEnv(mergedTestEnv, 'api');
  }

  return parseEnv(rawSource, 'api');
}

const BaselineHealthResponseSchema = apiSuccessSchema(
  z.object({
    status: z.literal('ok'),
  }),
);

export async function buildApp(opts: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = resolveApiConfig(opts);
  const isProduction = config.NODE_ENV === 'production';
  const useLogger = opts.logger ?? config.NODE_ENV !== 'test';

  const app = opts.loggerInstance
    ? Fastify({
        loggerInstance: opts.loggerInstance as unknown as FastifyBaseLogger,
        trustProxy: opts.trustProxy ?? true,
        bodyLimit: opts.bodyLimitBytes ?? 1024 * 1024, // 1 MB JSON body cap (04 §1.5)
        genReqId: (req) => extractOrGenerateRequestId(req.headers['x-request-id']),
      })
    : Fastify({
        logger: useLogger
          ? {
              level: config.LOG_LEVEL,
              redact: {
                paths: [...LOGGER_REDACT_PATHS],
                censor: DEFAULT_REDACT_CENSOR,
              },
            }
          : false,
        trustProxy: opts.trustProxy ?? true,
        bodyLimit: opts.bodyLimitBytes ?? 1024 * 1024,
        genReqId: (req) => extractOrGenerateRequestId(req.headers['x-request-id']),
      });

  app.decorate('config', config);

  // 1. Telemetry, X-Request-Id, W3C traceparent & Accept-Language (`en` | `ml`)
  await app.register(otelPlugin);

  // 2. Security headers (@fastify/helmet — CSP disabled for pure JSON REST API)
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  // 3. CORS (@fastify/cors — explicit origin allowlist + mobile native requests without Origin)
  const allowedOrigins = new Set(config.CORS_ALLOWED_ORIGINS);
  await app.register(fastifyCors, {
    origin: (origin, cb) => {
      if (
        !origin ||
        allowedOrigins.has(origin) ||
        (!isProduction && origin.startsWith('http://localhost:'))
      ) {
        cb(null, true);
        return;
      }
      cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept-Language',
      'X-Request-Id',
      'Idempotency-Key',
      'X-Client',
      'X-Device-Id',
      'X-App-Version',
      'X-Client-Platform',
      'X-Internal-Service-Token',
      'X-Act-As-User-Id',
      'X-Api-Key',
      'X-SellOx-Api-Key',
      'X-SellOx-Partner-Signature',
      'X-Partner-Signature',
      'If-None-Match',
      'traceparent',
    ],
    exposedHeaders: [
      'X-Request-Id',
      'X-Idempotency-Replayed',
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-RateLimit-Tier',
      'RateLimit-Limit',
      'RateLimit-Remaining',
      'RateLimit-Reset',
      'Retry-After',
      'ETag',
    ],
  });

  // 4. Zod schema validator & serializer compilers
  await app.register(zodPlugin);

  // 5. Canonical error & 404 envelope serializer
  await app.register(errorHandlerPlugin, {
    isProduction,
  });

  // 6. Database client (lazy Prisma singleton or injected test double)
  await app.register(dbPlugin, {
    ...(opts.prisma !== undefined
      ? { prisma: opts.prisma }
      : { databaseUrl: config.DATABASE_URL }),
    slowQueryThresholdMs: config.DB_SLOW_QUERY_MS,
    ...(opts.closeDbOnShutdown !== undefined
      ? { closeOnShutdown: opts.closeDbOnShutdown }
      : {}),
  });

  // 7. Redis client (real ioredis or injected in-memory stub)
  await app.register(redisPlugin, {
    ...(opts.redis !== undefined ? { redis: opts.redis } : { redisUrl: config.REDIS_URL }),
    ...(opts.closeRedisOnShutdown !== undefined
      ? { closeOnShutdown: opts.closeRedisOnShutdown }
      : {}),
  });

  // 8. Sliding-window Redis rate limiter (`RATE_DEFAULT`, `RATE_AUTH_OTP`, `RATE_WRITE`, etc.)
  await app.register(rateLimitPlugin, opts.rateLimit ?? {});

  // 9. JWT authentication (`JWT_ACCESS_SECRET` + `JWT_ACCESS_SECRET_PREVIOUS`) & internal service auth
  await app.register(authPlugin, {
    jwtAccessSecret: config.JWT_ACCESS_SECRET,
    ...(config.JWT_ACCESS_SECRET_PREVIOUS !== undefined
      ? { jwtAccessSecretPrevious: config.JWT_ACCESS_SECRET_PREVIOUS }
      : {}),
    mcpInternalServiceToken: config.MCP_INTERNAL_SERVICE_TOKEN,
  });

  // 10. Redis Idempotency-Key guard + rawBody JSON parser
  await app.register(idempotencyPlugin, opts.idempotency ?? {});

  // 11. S3 / Cloudflare R2 / MinIO presigner & headObject client
  await app.register(s3Plugin, {
    ...(opts.s3 !== undefined ? { s3: opts.s3 } : {}),
    endpoint: config.S3_ENDPOINT,
    region: config.S3_REGION,
    bucket: config.S3_BUCKET,
    accessKeyId: config.S3_ACCESS_KEY_ID,
    secretAccessKey: config.S3_SECRET_ACCESS_KEY,
    forcePathStyle: config.S3_FORCE_PATH_STYLE,
    cdnBaseUrl: config.CDN_BASE_URL,
  });

  // 12. Lazy BullMQ Queue producer registry keyed by `QUEUE_NAMES`
  await app.register(queuesPlugin, {
    ...(opts.queues !== undefined
      ? { queues: opts.queues }
      : config.NODE_ENV === 'test' && opts.redis !== undefined
        ? { queues: createInMemoryQueueRegistry() }
        : { redisUrl: config.REDIS_URL }),
  });

  // 13. OpenAPI 3.1 (@fastify/swagger + Zod transform)
  await app.register(openapiPlugin, {
    serverUrl: config.API_INTERNAL_BASE_URL,
    ...opts.openapi,
  });

  // 14. Health & Readiness probes (`/health`, `/healthz`, `/readyz`)
  //     Keep backward-compatibility with P0-API-01's plugin-only test harness when
  //     in-memory infra stubs are supplied without a `prisma` override.
  const useLegacyBaselineHealth =
    opts.registerBaselineHealth === true ||
    (opts.registerBaselineHealth === undefined &&
      opts.prisma === undefined &&
      (opts.redis !== undefined || opts.s3 !== undefined || opts.queues !== undefined));

  if (useLegacyBaselineHealth) {
    app.withTypeProvider<ZodTypeProvider>().route({
      method: 'GET',
      url: '/health',
      config: {
        rateLimit: false,
      },
      schema: {
        tags: ['Health'],
        summary: 'Liveness probe',
        response: {
          200: BaselineHealthResponseSchema,
        },
      },
      handler: async (req) => {
        return {
          data: {
            status: 'ok' as const,
          },
          meta: {
            requestId: req.requestId,
          },
        };
      },
    });
  }

  await app.register(healthRoutes, {
    skipRootHealth: useLegacyBaselineHealth,
    ...(opts.healthProbeTimeoutMs !== undefined
      ? { probeTimeoutMs: opts.healthProbeTimeoutMs }
      : {}),
  });

  // 15. Phase 0 & Phase 1 Domain Modules (`P0-API-02`, `P0-API-03`, `P1-API-11`)
  if (!opts.disableDefaultRoutes) {
    const appReviewAccount =
      opts.auth?.appReviewAccount ?? resolveAppReviewAccount(config);
    await app.register(configRoutes);
    await app.register(authRoutes, {
      ...opts.auth,
      ...(appReviewAccount !== undefined ? { appReviewAccount } : {}),
    });
    await app.register(meProfileRoutes);
    await app.register(meDevicesRoutes);
    const phase1Modules = opts.phase1Modules ?? {};
    if (opts.realtime) {
      // Attached before the modules so REST writes can fan out over `/rt`.
      const realtime = attachRealtimeServer(app.server, {
        jwtAccessSecret: config.JWT_ACCESS_SECRET,
        jwtAccessSecretPrevious: config.JWT_ACCESS_SECRET_PREVIOUS,
        corsAllowedOrigins: config.CORS_ALLOWED_ORIGINS,
        isProduction,
        prisma: app.prisma,
        redis: app.redis,
        redisUrl: config.REDIS_URL,
      });
      app.decorate('realtimeBroadcaster', realtime.broadcaster);
      // Open websockets would otherwise keep the HTTP server from closing.
      app.addHook('preClose', async () => realtime.close());
      await registerPhase1Modules(app, {
        ...phase1Modules,
        conversations: {
          broadcaster: realtime.broadcaster,
          ...phase1Modules.conversations,
        },
      });
    } else {
      app.decorate('realtimeBroadcaster', null);
      await registerPhase1Modules(app, phase1Modules);
    }
    await registerPhase2Modules(app, opts.phase2Modules ?? {});
    await registerPhase3Modules(app, opts.phase3Modules ?? {});
    await registerPhase4Modules(app, opts.phase4Modules ?? {});
    await app.register(dealersRoutes);
  } else {
    app.decorate('realtimeBroadcaster', null);
  }

  return app;
}

export {
  ApiHttpError,
  AuthService,
  CONFIG_CACHE_TTL_SEC,
  ConfigService,
  ConsoleOtpProvider,
  DEFAULT_ERROR_MESSAGES,
  HttpSmsOtpProvider,
  TwilioVerifyOtpProvider,
  TwoFactorOtpProvider,
  InMemoryRedis,
  JwksGoogleTokenVerifier,
  PHASE1_MODULE_NAMES,
  PHASE1_QUEUE_NAMES,
  PHASE2_MODULE_NAMES,
  PHASE3_MODULE_NAMES,
  PHASE4_MODULE_NAMES,
  RATE_BUCKETS,
  REDIS_KEYS,
  SLIDING_WINDOW_LUA_SCRIPT,
  computeIdempotencyRequestHash,
  computeWeakEtag,
  constantTimeTokenEquals,
  createBullMqQueueRegistry,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  createMockGoogleTokenVerifier,
  createOtpProvider,
  extractOrGenerateRequestId,
  extractOrGenerateTraceContext,
  extractValidationDetails,
  generateOpaqueRefreshToken,
  generateOtpCode,
  getOpenApiDocument,
  hashOtpCode,
  hashRefreshToken,
  isOtpBypassMatch,
  isRequestValidationError,
  isVersionBelowMinimum,
  maskEmail,
  maskPhoneE164,
  matchesIfNoneMatch,
  parseAcceptLanguage,
  registerPhase1Modules,
  registerPhase2Modules,
  registerPhase3Modules,
  registerPhase4Modules,
  resolveAppReviewAccount,
  signAccessToken,
  validatePresignMediaConstraints,
  verifyAccessToken,
  type ApiHttpErrorOptions,
  type AppReviewAccountConfig,
  type AuthRoutesOptions,
  type AuthServiceDeps,
  type AuthUser,
  type CreatePresignedPutUrlParams,
  type DbPluginOptions,
  type DispatchedOtpRecord,
  type EnqueuedJobRecord,
  type GoogleTokenVerifier,
  type HeadObjectResult,
  type InMemoryQueueRegistry,
  type InMemoryRedisOptions,
  type InMemoryS3Service,
  type MockGoogleTokenVerifier,
  type OpenApiPluginOptions,
  type OtpProviderAdapter,
  type Phase1ModuleName,
  type Phase1ModulesOptions,
  type Phase1QueueName,
  type Phase2ModuleName,
  type Phase2ModulesOptions,
  type Phase3ModuleName,
  type Phase3ModulesOptions,
  type Phase4ModuleName,
  type Phase4ModulesOptions,
  type PresignedPutUrlResult,
  type QueueProducer,
  type QueueRegistry,
  type RateLimitBucketId,
  type RateLimitBucketSpec,
  type RateLimitPluginOptions,
  type RedisLike,
  type RouteIdempotencyConfig,
  type RouteIdempotencyOptions,
  type RouteRateLimitConfig,
  type S3Service,
  type SendOtpInput,
  type SignAccessTokenInput,
  type SignAccessTokenOptions,
  type VerifiedGoogleIdentity,
};
