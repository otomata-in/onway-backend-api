import crypto from 'node:crypto';
import { TTLS } from '@sellox/config';
import type { IdempotencyStatus } from '@sellox/contracts/core';
import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import fp from 'fastify-plugin';
import { ApiHttpError } from './error-handler.js';

export interface RouteIdempotencyOptions {
  readonly required?: boolean;
  readonly ttlSec?: number;
  readonly inProgressTtlSec?: number;
}

export type RouteIdempotencyConfig = boolean | 'required' | RouteIdempotencyOptions;

interface StoredIdempotencyRecord {
  readonly status: IdempotencyStatus;
  readonly hash: string;
  readonly statusCode?: number;
  readonly payload?: string;
  readonly contentType?: string;
  readonly createdAt: string;
}

interface ActiveIdempotencyContext {
  readonly redisKey: string;
  readonly hash: string;
  readonly ttlSec: number;
  replayed: boolean;
}

const kIdempotencyCtx = Symbol('sellox.idempotencyContext');
const IDEMPOTENCY_KEY_RE = /^[\x21-\x7E]{1,64}$/;
const DEFAULT_IN_PROGRESS_TTL_SEC = 120;

interface RequestWithIdempotency extends FastifyRequest {
  [kIdempotencyCtx]?: ActiveIdempotencyContext;
}

declare module 'fastify' {
  interface FastifyRequest {
    rawBody: string;
  }

  interface FastifyContextConfig {
    idempotency?: RouteIdempotencyConfig;
  }

  interface FastifyInstance {
    idempotency: preHandlerAsyncHookHandler;
    requireIdempotency: preHandlerAsyncHookHandler;
  }
}

export function computeIdempotencyRequestHash(input: {
  readonly actorScope: string;
  readonly method: string;
  readonly url: string;
  readonly rawBody: string;
}): string {
  return crypto
    .createHash('sha256')
    .update(`${input.actorScope}\n${input.method.toUpperCase()}\n${input.url}\n${input.rawBody}`)
    .digest('hex');
}

function normalizeIdempotencyConfig(cfg: RouteIdempotencyConfig | undefined): {
  enabled: boolean;
  required: boolean;
  ttlSec: number;
  inProgressTtlSec: number;
} {
  if (!cfg) {
    return {
      enabled: false,
      required: false,
      ttlSec: TTLS.IDEMPOTENCY_TTL_SEC,
      inProgressTtlSec: DEFAULT_IN_PROGRESS_TTL_SEC,
    };
  }
  if (cfg === true) {
    return {
      enabled: true,
      required: false,
      ttlSec: TTLS.IDEMPOTENCY_TTL_SEC,
      inProgressTtlSec: DEFAULT_IN_PROGRESS_TTL_SEC,
    };
  }
  if (cfg === 'required') {
    return {
      enabled: true,
      required: true,
      ttlSec: TTLS.IDEMPOTENCY_TTL_SEC,
      inProgressTtlSec: DEFAULT_IN_PROGRESS_TTL_SEC,
    };
  }
  return {
    enabled: true,
    required: cfg.required ?? false,
    ttlSec: cfg.ttlSec ?? TTLS.IDEMPOTENCY_TTL_SEC,
    inProgressTtlSec: cfg.inProgressTtlSec ?? DEFAULT_IN_PROGRESS_TTL_SEC,
  };
}

export interface IdempotencyPluginOptions {
  readonly defaultTtlSec?: number;
  readonly inProgressTtlSec?: number;
}

const idempotencyPlugin = fp<IdempotencyPluginOptions>(
  async (app: FastifyInstance, opts: IdempotencyPluginOptions): Promise<void> => {
    const defaultTtlSec = opts.defaultTtlSec ?? TTLS.IDEMPOTENCY_TTL_SEC;
    const defaultInProgressTtlSec = opts.inProgressTtlSec ?? DEFAULT_IN_PROGRESS_TTL_SEC;

    app.decorateRequest('rawBody', '');

    // Preserve exact wire UTF-8 JSON bytes on `req.rawBody` for SHA-256 idempotency hashing
    // and Phase 2 webhook HMAC verification (`04 §1.2`).
    if (app.hasContentTypeParser('application/json')) {
      app.removeContentTypeParser('application/json');
    }
    app.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
      const raw = String(body);
      req.rawBody = raw;

      if (raw.trim().length === 0) {
        done(null, undefined);
        return;
      }

      try {
        const parsed: unknown = JSON.parse(raw);
        done(null, parsed);
      } catch (err) {
        done(new ApiHttpError('VALIDATION_ERROR', 'Malformed JSON request body', { cause: err }));
      }
    });

    const buildGuard = (options: {
      readonly required: boolean;
      readonly ttlSec: number;
      readonly inProgressTtlSec: number;
    }): preHandlerAsyncHookHandler => {
      return async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
        // Avoid double execution if a route enables both `config.idempotency` and `preHandler`
        const reqWithCtx = req as RequestWithIdempotency;
        if (reqWithCtx[kIdempotencyCtx]) {
          return;
        }

        const rawHeader = req.headers['idempotency-key'];
        const keyHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
        const trimmedKey = typeof keyHeader === 'string' ? keyHeader.trim() : '';

        if (trimmedKey.length === 0) {
          if (options.required) {
            throw new ApiHttpError('VALIDATION_ERROR', 'Idempotency-Key header is required', {
              details: [
                {
                  field: 'Idempotency-Key',
                  issue: 'required',
                  message: 'Idempotency-Key header is required for this endpoint',
                },
              ],
            });
          }
          return;
        }

        if (!IDEMPOTENCY_KEY_RE.test(trimmedKey)) {
          throw new ApiHttpError(
            'VALIDATION_ERROR',
            'Idempotency-Key must be 1 to 64 printable ASCII characters without whitespace',
            {
              details: [
                {
                  field: 'Idempotency-Key',
                  issue: 'invalid_string',
                  message: 'Idempotency-Key must be 1 to 64 printable ASCII characters',
                },
              ],
            },
          );
        }

        const actorScope =
          req.authUser?.userId ?? req.internalActorUserId ?? `anon:${req.ip || '127.0.0.1'}`;
        const method = req.method.toUpperCase();
        const routePattern = req.routeOptions.url ?? req.url;
        const rawBody =
          req.rawBody.length > 0
            ? req.rawBody
            : req.body !== undefined
              ? JSON.stringify(req.body)
              : '';

        const hash = computeIdempotencyRequestHash({
          actorScope,
          method,
          url: req.url,
          rawBody,
        });

        const redisKey = `idemp:${actorScope}:${method}:${routePattern}:${trimmedKey}`;
        const initialRecord: StoredIdempotencyRecord = {
          status: 'IN_PROGRESS',
          hash,
          createdAt: new Date().toISOString(),
        };

        const acquired = await app.redis.set(
          redisKey,
          JSON.stringify(initialRecord),
          'EX',
          options.inProgressTtlSec,
          'NX',
        );

        if (acquired === 'OK') {
          reqWithCtx[kIdempotencyCtx] = {
            redisKey,
            hash,
            ttlSec: options.ttlSec,
            replayed: false,
          };
          return;
        }

        const existingRaw = await app.redis.get(redisKey);
        if (!existingRaw) {
          // Expired between NX check and GET; attempt once more
          const retryAcquired = await app.redis.set(
            redisKey,
            JSON.stringify(initialRecord),
            'EX',
            options.inProgressTtlSec,
            'NX',
          );
          if (retryAcquired === 'OK') {
            reqWithCtx[kIdempotencyCtx] = {
              redisKey,
              hash,
              ttlSec: options.ttlSec,
              replayed: false,
            };
            return;
          }
          throw new ApiHttpError(
            'CONFLICT',
            'Request with this Idempotency-Key is currently in flight',
          );
        }

        let existing: StoredIdempotencyRecord;
        try {
          existing = JSON.parse(existingRaw) as StoredIdempotencyRecord;
        } catch {
          throw new ApiHttpError('CONFLICT', 'Conflicting Idempotency-Key state');
        }

        if (existing.hash !== hash) {
          throw new ApiHttpError(
            'CONFLICT',
            'Idempotency-Key has already been used with a different request payload',
          );
        }

        if (existing.status === 'IN_PROGRESS') {
          throw new ApiHttpError(
            'CONFLICT',
            'Request with this Idempotency-Key is currently in flight',
          );
        }

        if (existing.status === 'COMPLETED' && existing.payload !== undefined) {
          let replayBody: unknown = existing.payload;
          try {
            replayBody = JSON.parse(existing.payload);
          } catch {
            replayBody = existing.payload;
          }

          reply.header('X-Idempotency-Replayed', 'true');
          reply.code(existing.statusCode ?? 200);
          if (existing.contentType) {
            reply.type(existing.contentType);
          }
          await reply.send(replayBody);
          return;
        }

        throw new ApiHttpError('CONFLICT', 'Request with this Idempotency-Key cannot be replayed');
      };
    };

    const optionalGuard = buildGuard({
      required: false,
      ttlSec: defaultTtlSec,
      inProgressTtlSec: defaultInProgressTtlSec,
    });
    const requiredGuard = buildGuard({
      required: true,
      ttlSec: defaultTtlSec,
      inProgressTtlSec: defaultInProgressTtlSec,
    });

    app.decorate('idempotency', optionalGuard);
    app.decorate('requireIdempotency', requiredGuard);

    // Automatically attach the idempotency preHandler at the end of route preHandlers
    // (after `authenticate` / `requireRole`) when a route sets `config: { idempotency: ... }`.
    app.addHook('onRoute', (routeOptions) => {
      const normalized = normalizeIdempotencyConfig(routeOptions.config?.idempotency);
      if (!normalized.enabled) {
        return;
      }

      const routeGuard = buildGuard({
        required: normalized.required,
        ttlSec: normalized.ttlSec || defaultTtlSec,
        inProgressTtlSec: normalized.inProgressTtlSec || defaultInProgressTtlSec,
      });

      const existingPreHandler = routeOptions.preHandler;
      if (!existingPreHandler) {
        routeOptions.preHandler = [routeGuard];
      } else if (Array.isArray(existingPreHandler)) {
        routeOptions.preHandler = [...existingPreHandler, routeGuard];
      } else {
        routeOptions.preHandler = [existingPreHandler, routeGuard];
      }
    });

    app.addHook('onSend', async (req, reply, payload) => {
      const ctx = (req as RequestWithIdempotency)[kIdempotencyCtx];
      if (!ctx || ctx.replayed) {
        return payload;
      }

      if (reply.statusCode >= 200 && reply.statusCode < 300) {
        const serializedPayload =
          typeof payload === 'string'
            ? payload
            : Buffer.isBuffer(payload)
              ? payload.toString('utf8')
              : JSON.stringify(payload ?? null);

        const contentTypeHeader = reply.getHeader('content-type');
        const contentType =
          typeof contentTypeHeader === 'string'
            ? contentTypeHeader
            : 'application/json; charset=utf-8';

        const completedRecord: StoredIdempotencyRecord = {
          status: 'COMPLETED',
          hash: ctx.hash,
          statusCode: reply.statusCode,
          payload: serializedPayload,
          contentType,
          createdAt: new Date().toISOString(),
        };

        await app.redis.set(ctx.redisKey, JSON.stringify(completedRecord), 'EX', ctx.ttlSec);
      } else if (reply.statusCode >= 400) {
        await app.redis.del(ctx.redisKey);
      }

      return payload;
    });
  },
  {
    name: 'sellox-idempotency',
    dependencies: ['sellox-redis'],
  },
);

export default idempotencyPlugin;
