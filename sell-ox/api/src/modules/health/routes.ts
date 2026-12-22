import { HeadBucketCommand } from '@aws-sdk/client-s3';
import {
  HealthStatusDtoSchema,
  type ReadinessCheckItemDto,
  type ReadinessChecksDto,
  ReadinessStatusDtoSchema,
} from '@sellox/contracts';
import {
  type ApiErrorDetail,
  apiSuccessSchema,
} from '@sellox/contracts/core';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { DEFAULT_ERROR_MESSAGES } from '../../plugins/error-handler.js';

export interface HealthRoutesOptions {
  readonly skipRootHealth?: boolean;
  readonly probeTimeoutMs?: number;
  readonly serviceName?: string;
  readonly serviceVersion?: string;
}

const DEFAULT_PROBE_TIMEOUT_MS = 2_000;
const DEFAULT_SERVICE_NAME = 'sellox-api';
const DEFAULT_SERVICE_VERSION = '0.1.0';

async function withTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} readiness probe timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    timer.unref?.();
  });

  try {
    return await Promise.race([operation, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

function sanitizeProbeError(err: unknown, isProduction: boolean): string {
  if (isProduction) {
    return 'Dependency check failed';
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim().slice(0, 200);
  }
  return 'Dependency check failed';
}

async function runProbe(
  fn: () => Promise<void>,
  timeoutMs: number,
  label: string,
  isProduction: boolean,
): Promise<ReadinessCheckItemDto> {
  const start = performance.now();
  try {
    await withTimeout(fn(), timeoutMs, label);
    const latencyMs = Math.max(0, Math.round(performance.now() - start));
    return {
      ok: true,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.max(0, Math.round(performance.now() - start));
    return {
      ok: false,
      latencyMs,
      error: sanitizeProbeError(err, isProduction),
    };
  }
}

const healthRoutes: FastifyPluginAsync<HealthRoutesOptions> = async (
  app: FastifyInstance,
  opts: HealthRoutesOptions,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const timeoutMs = opts.probeTimeoutMs ?? DEFAULT_PROBE_TIMEOUT_MS;
  const serviceName = opts.serviceName ?? DEFAULT_SERVICE_NAME;
  const serviceVersion = opts.serviceVersion ?? DEFAULT_SERVICE_VERSION;
  const isProduction = app.config.NODE_ENV === 'production';

  const livenessResponseSchema = apiSuccessSchema(HealthStatusDtoSchema);

  const livenessHandler = async (req: { requestId: string }, reply: { header: (k: string, v: string) => unknown }) => {
    reply.header('Cache-Control', 'no-store');
    return {
      data: {
        status: 'ok' as const,
        service: serviceName,
        version: serviceVersion,
        uptimeSec: Math.max(0, Math.floor(process.uptime())),
        timestamp: new Date().toISOString(),
      },
      meta: {
        requestId: req.requestId,
      },
    };
  };

  if (!opts.skipRootHealth) {
    typed.route({
      method: 'GET',
      url: '/health',
      config: {
        rateLimit: false,
      },
      schema: {
        tags: ['Health'],
        summary: 'Liveness probe',
        response: {
          200: livenessResponseSchema,
        },
      },
      handler: livenessHandler,
    });
  }

  typed.route({
    method: 'GET',
    url: '/healthz',
    config: {
      rateLimit: false,
    },
    schema: {
      tags: ['Health'],
      summary: 'Kubernetes/container orchestrator liveness probe alias',
      response: {
        200: livenessResponseSchema,
      },
    },
    handler: livenessHandler,
  });

  typed.route({
    method: 'GET',
    url: '/readyz',
    config: {
      rateLimit: false,
    },
    schema: {
      tags: ['Health'],
      summary: 'Readiness probe checking PostgreSQL, Redis, and S3/MinIO object storage',
      response: {
        200: apiSuccessSchema(ReadinessStatusDtoSchema),
        503: z.unknown(),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');

      const [postgres, redis, storage] = await Promise.all([
        runProbe(
          async () => {
            await app.prisma.$queryRaw`SELECT 1 AS ok`;
          },
          timeoutMs,
          'postgres',
          isProduction,
        ),
        runProbe(
          async () => {
            const pong = await app.redis.ping();
            if (pong.toUpperCase() !== 'PONG') {
              throw new Error(`Unexpected Redis PING reply: ${pong}`);
            }
          },
          timeoutMs,
          'redis',
          isProduction,
        ),
        runProbe(
          async () => {
            if (app.s3.client !== null) {
              await app.s3.client.send(
                new HeadBucketCommand({
                  Bucket: app.s3.bucket,
                }),
              );
            } else {
              await app.s3.headObject('__readyz_probe__');
            }
          },
          timeoutMs,
          'storage',
          isProduction,
        ),
      ]);

      const checks: ReadinessChecksDto = {
        postgres,
        redis,
        storage,
      };

      const allReady = postgres.ok && redis.ok && storage.ok;
      if (allReady) {
        return {
          data: {
            status: 'ready' as const,
            checks,
          },
          meta: {
            requestId: req.requestId,
          },
        };
      }

      const failedDetails: ApiErrorDetail[] = [];
      for (const [component, result] of [
        ['postgres', postgres],
        ['redis', redis],
        ['storage', storage],
      ] as const) {
        if (!result.ok) {
          failedDetails.push({
            field: component,
            issue: 'not_ready',
            message: result.error ?? `${component} is unavailable`,
          });
        }
      }

      const message = 'One or more upstream dependencies are not ready';
      const localizedMessage =
        req.locale === 'ml' ? DEFAULT_ERROR_MESSAGES.UPSTREAM_UNAVAILABLE.ml : message;

      reply.header('Retry-After', '5');
      return reply
        .code(503)
        .type('application/json; charset=utf-8')
        .send({
          data: {
            status: 'not_ready' as const,
            checks,
          },
          error: {
            code: 'UPSTREAM_UNAVAILABLE',
            message,
            localizedMessage,
            details: failedDetails,
            requestId: req.requestId,
          },
          meta: {
            requestId: req.requestId,
          },
        } as never);
    },
  });
};

export default healthRoutes;
