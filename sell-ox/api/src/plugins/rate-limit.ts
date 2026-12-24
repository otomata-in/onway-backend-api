import crypto from 'node:crypto';
import { RATE_LIMITS, TTLS } from '@sellox/config';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { constantTimeTokenEquals } from './auth.js';
import { ApiHttpError } from './error-handler.js';
import { SLIDING_WINDOW_LUA_SCRIPT } from './redis.js';

export type RateLimitBucketId =
  | 'RATE_DEFAULT'
  | 'RATE_AUTH_OTP'
  | 'RATE_AUTH_VERIFY'
  | 'RATE_WRITE'
  | 'RATE_CHAT_MSG'
  | 'RATE_SEARCH'
  | 'RATE_AI'
  | 'RATE_REPORT';

export interface RateLimitBucketSpec {
  readonly id: RateLimitBucketId;
  readonly windowSec: number;
  readonly authLimit: number;
  readonly anonLimit: number;
}

export const RATE_BUCKETS: Readonly<Record<RateLimitBucketId, RateLimitBucketSpec>> = Object.freeze(
  {
    RATE_DEFAULT: {
      id: 'RATE_DEFAULT',
      windowSec: 60,
      authLimit: RATE_LIMITS.REST_AUTH_RPM, // 120
      anonLimit: RATE_LIMITS.REST_ANON_RPM, // 60
    },
    RATE_AUTH_OTP: {
      id: 'RATE_AUTH_OTP',
      windowSec: TTLS.OTP_WINDOW_SEC, // 900s (15 min)
      authLimit: TTLS.OTP_MAX_REQ_15M, // 3
      anonLimit: 10, // 10 / IP (per-phone 3 enforced via consumeRateLimit or keyGenerator)
    },
    RATE_AUTH_VERIFY: {
      id: 'RATE_AUTH_VERIFY',
      windowSec: TTLS.OTP_WINDOW_SEC, // 900s (15 min)
      authLimit: 15,
      anonLimit: 15,
    },
    RATE_WRITE: {
      id: 'RATE_WRITE',
      windowSec: 60,
      authLimit: 30,
      anonLimit: 30,
    },
    RATE_CHAT_MSG: {
      id: 'RATE_CHAT_MSG',
      windowSec: 60,
      authLimit: RATE_LIMITS.CHAT_MSG_PER_MIN, // 60
      anonLimit: RATE_LIMITS.CHAT_MSG_PER_MIN,
    },
    RATE_SEARCH: {
      id: 'RATE_SEARCH',
      windowSec: 60,
      authLimit: 240,
      anonLimit: 120,
    },
    RATE_AI: {
      id: 'RATE_AI',
      windowSec: 60,
      authLimit: 10,
      anonLimit: 5,
    },
    RATE_REPORT: {
      id: 'RATE_REPORT',
      windowSec: 3600,
      authLimit: 10,
      anonLimit: 10,
    },
  },
);

export interface RouteRateLimitConfig {
  readonly bucket?: RateLimitBucketId;
  readonly windowSec?: number;
  readonly authLimit?: number;
  readonly anonLimit?: number;
  readonly limit?: number;
  readonly keyGenerator?: (req: FastifyRequest) => string;
}

export interface RateLimitConsumptionResult {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly resetSec: number;
}

export interface ConsumeRateLimitInput {
  readonly bucket: RateLimitBucketId | string;
  readonly identifier: string;
  readonly limit: number;
  readonly windowSec: number;
}

/** Reads made by our own web server while rendering pages are not rate limited. */
function isTrustedWebRead(req: FastifyRequest, token: string | undefined): boolean {
  const presented = req.headers['x-sellox-web-token'];
  return (
    req.method === 'GET' &&
    token !== undefined &&
    token.length >= 32 &&
    typeof presented === 'string' &&
    constantTimeTokenEquals(presented, token)
  );
}

declare module 'fastify' {
  interface FastifyContextConfig {
    rateLimit?: false | RateLimitBucketId | RouteRateLimitConfig;
  }

  interface FastifyInstance {
    consumeRateLimit(input: ConsumeRateLimitInput): Promise<RateLimitConsumptionResult>;
  }
}

export interface RateLimitPluginOptions {
  readonly enabled?: boolean;
  readonly now?: () => number;
  readonly bucketOverrides?: Partial<Record<RateLimitBucketId, Partial<RateLimitBucketSpec>>>;
}

function applyRateLimitHeaders(reply: FastifyReply, result: RateLimitConsumptionResult): void {
  reply.header('RateLimit-Limit', String(result.limit));
  reply.header('RateLimit-Remaining', String(result.remaining));
  reply.header('RateLimit-Reset', String(result.resetSec));
  if (!result.allowed) {
    reply.header('Retry-After', String(result.resetSec));
  }
}

function normalizeRouteRateLimit(
  raw: false | RateLimitBucketId | RouteRateLimitConfig | undefined,
): false | RouteRateLimitConfig {
  if (raw === false) {
    return false;
  }
  if (raw === undefined) {
    return { bucket: 'RATE_DEFAULT' };
  }
  if (typeof raw === 'string') {
    return { bucket: raw };
  }
  return raw;
}

const rateLimitPlugin = fp<RateLimitPluginOptions>(
  async (app: FastifyInstance, opts: RateLimitPluginOptions): Promise<void> => {
    const enabled = opts.enabled ?? true;
    const nowFn =
      opts.now ??
      (() => {
        const redisWithClock = app.redis as unknown as { nowMs?: () => number };
        if (typeof redisWithClock.nowMs === 'function') {
          return redisWithClock.nowMs();
        }
        return Date.now();
      });

    let seq = 0;

    const consumeRateLimit = async (
      input: ConsumeRateLimitInput,
    ): Promise<RateLimitConsumptionResult> => {
      const nowMs = nowFn();
      const windowMs = Math.max(1000, Math.round(input.windowSec * 1000));
      const limit = Math.max(1, Math.floor(input.limit));
      seq = (seq + 1) % 1_000_000;
      const member = `${nowMs}:${seq}:${crypto.randomBytes(4).toString('hex')}`;
      const redisKey = `rl:${input.bucket}:${input.identifier}`;

      const rawResult = await app.redis.eval(
        SLIDING_WINDOW_LUA_SCRIPT,
        1,
        redisKey,
        nowMs,
        windowMs,
        limit,
        member,
      );

      const tuple = Array.isArray(rawResult) ? rawResult : [1, limit - 1, windowMs];
      const allowed = Number(tuple[0] ?? 1) === 1;
      const remaining = Math.max(0, Number(tuple[1] ?? 0));
      const resetMs = Math.max(1, Number(tuple[2] ?? windowMs));
      const resetSec = Math.max(1, Math.ceil(resetMs / 1000));

      return {
        allowed,
        limit,
        remaining,
        resetSec,
      };
    };

    app.decorate('consumeRateLimit', consumeRateLimit);

    if (!enabled) {
      return;
    }

    // Runs in `preValidation` so `auth` `onRequest` has already populated `req.authUser`,
    // while excessive floods are rejected with 429 before expensive body validation/handlers.
    app.addHook('preValidation', async (req, reply) => {
      if (isTrustedWebRead(req, process.env['SELLOX_WEB_SSR_TOKEN'])) {
        return;
      }

      const routeCfg = normalizeRouteRateLimit(req.routeOptions.config?.rateLimit);
      if (routeCfg === false) {
        return;
      }

      const bucketId: RateLimitBucketId = routeCfg.bucket ?? 'RATE_DEFAULT';
      const baseSpec = RATE_BUCKETS[bucketId];
      const override = opts.bucketOverrides?.[bucketId];

      const windowSec = routeCfg.windowSec ?? override?.windowSec ?? baseSpec.windowSec;
      const authLimit =
        routeCfg.limit ?? routeCfg.authLimit ?? override?.authLimit ?? baseSpec.authLimit;
      const anonLimit =
        routeCfg.limit ?? routeCfg.anonLimit ?? override?.anonLimit ?? baseSpec.anonLimit;

      const authUser = req.authUser;
      const isAuthenticated = authUser !== null && authUser !== undefined;
      const effectiveLimit = isAuthenticated ? authLimit : anonLimit;
      const identifier = routeCfg.keyGenerator
        ? routeCfg.keyGenerator(req)
        : authUser
          ? `user:${authUser.userId}`
          : `ip:${req.ip || '127.0.0.1'}`;

      const result = await consumeRateLimit({
        bucket: bucketId,
        identifier,
        limit: effectiveLimit,
        windowSec,
      });

      applyRateLimitHeaders(reply, result);

      if (!result.allowed) {
        throw new ApiHttpError(
          'RATE_LIMITED',
          `Rate limit exceeded for ${bucketId}; retry in ${result.resetSec}s`,
          {
            headers: {
              'RateLimit-Limit': result.limit,
              'RateLimit-Remaining': 0,
              'RateLimit-Reset': result.resetSec,
              'Retry-After': result.resetSec,
            },
          },
        );
      }
    });
  },
  {
    name: 'sellox-rate-limit',
    dependencies: ['sellox-redis'],
  },
);

export default rateLimitPlugin;
