import { fileURLToPath } from 'node:url';
import {
  type Logger,
  type WorkersEnv,
  createLogger,
  parseEnv,
} from '@sellox/config';
import {
  type QueueName,
  QueueNameSchema,
  type QueuePayloadMap,
  parseQueueJobPayload,
} from '@sellox/contracts/core';
import {
  type ConnectionOptions,
  type Job,
  type JobsOptions,
  type Processor,
  Worker,
  type WorkerOptions,
} from 'bullmq';
import {
  type WorkerJobTraceContext,
  createJobLogger,
} from './lib/otel.js';
import {
  type WorkerRedisClientLike,
  buildWorkerRedisOptions,
  createWorkerRedisConnection,
} from './lib/redis.js';
import {
  type WorkerS3Adapter,
  createWorkerS3Adapter,
} from './lib/s3.js';
import { RealtimeSocketEmitter } from './lib/socket-emitter.js';

export * from './lib/redis.js';
export * from './lib/socket-emitter.js';
export * from './lib/s3.js';
export * from './lib/otel.js';

/** Canonical 7-day failed job / dead-letter retention in Redis (`02 §4.2`, `04 §5.1`). */
export const WORKER_DLQ_RETENTION_SECONDS = 7 * 86_400; // 604,800s (7 days)
export const WORKER_DLQ_MAX_COUNT = 5_000;

/** Canonical 24-hour completed job retention in Redis (`04 §5.1`, `13 §6.5 RB-2`). */
export const WORKER_COMPLETED_RETENTION_SECONDS = 86_400;
export const WORKER_COMPLETED_MAX_COUNT = 1_000;

/**
 * Bounded `25s` graceful `SIGTERM` drain timeout (`04 §5.1`, `13 §5.2`):
 * Gives active `sharp` / Gemini / FCM jobs up to 25 seconds to finish cleanly
 * before Render's 30-second `SIGKILL` deadline.
 */
export const WORKER_DRAIN_TIMEOUT_MS = 25_000;

export const DEFAULT_WORKER_JOB_OPTIONS: Readonly<JobsOptions> = Object.freeze({
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2_000,
  },
  removeOnComplete: {
    age: WORKER_COMPLETED_RETENTION_SECONDS,
    count: WORKER_COMPLETED_MAX_COUNT,
  },
  removeOnFail: {
    age: WORKER_DLQ_RETENTION_SECONDS,
    count: WORKER_DLQ_MAX_COUNT,
  },
});

export interface ManagedWorkerLike {
  readonly name: string;
  close(force?: boolean): Promise<void>;
  on?(event: string, listener: (...args: unknown[]) => void): unknown;
}

export interface JobExecutionContext<TName extends QueueName = QueueName> {
  readonly queueName: TName;
  readonly job: Job<QueuePayloadMap[TName]>;
  readonly logger: Logger;
  readonly trace: WorkerJobTraceContext;
}

export type TypedQueueHandler<TName extends QueueName, TResult = unknown> = (
  payload: QueuePayloadMap[TName],
  ctx: JobExecutionContext<TName>,
) => Promise<TResult>;

export interface DlqMetricsSnapshot {
  readonly totalFailedEvents: number;
  readonly totalDlqExhausted: number;
  readonly dlqByQueue: Readonly<Record<string, number>>;
}

export interface WorkerDrainResult {
  readonly drained: boolean;
  readonly timedOut: boolean;
  readonly durationMs: number;
  readonly closedWorkers: number;
  readonly reason: string;
}

export interface SignalTargetLike {
  on(event: 'SIGTERM' | 'SIGINT', listener: () => void): unknown;
  off?(event: 'SIGTERM' | 'SIGINT', listener: () => void): unknown;
  removeListener?(event: 'SIGTERM' | 'SIGINT', listener: () => void): unknown;
}

export interface WorkerHostOptions {
  readonly logger?: Logger;
  readonly redisUrl?: string;
  readonly emitterRedis?: WorkerRedisClientLike;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly s3?: WorkerS3Adapter;
  readonly drainTimeoutMs?: number;
  readonly onCleanup?: () => Promise<void> | void;
}

/**
 * Central BullMQ `Worker` registry managing queue consumers, 7-day DLQ exhaustion
 * telemetry, and bounded 25-second `SIGTERM`/`SIGINT` graceful shutdown (`02 §4.2`, `04 §5.1`).
 */
export class WorkerHost {
  public readonly logger: Logger;
  public readonly drainTimeoutMs: number;
  public readonly socketEmitter: RealtimeSocketEmitter | null;
  public readonly s3: WorkerS3Adapter | null;

  private readonly redisUrl: string | undefined;
  private readonly emitterRedis: WorkerRedisClientLike | undefined;
  private readonly ownsEmitterRedis: boolean;
  private readonly onCleanup: (() => Promise<void> | void) | undefined;

  private readonly workers = new Map<string, ManagedWorkerLike>();
  private totalFailedEvents = 0;
  private totalDlqExhausted = 0;
  private readonly dlqByQueue = new Map<string, number>();

  private drainPromise: Promise<WorkerDrainResult> | null = null;
  private detachSignalsFn: (() => void) | null = null;

  constructor(options: WorkerHostOptions = {}) {
    this.logger = options.logger ?? createLogger({ service: 'sellox-workers' });
    this.drainTimeoutMs = options.drainTimeoutMs ?? WORKER_DRAIN_TIMEOUT_MS;
    this.redisUrl = options.redisUrl;
    this.s3 = options.s3 ?? null;
    this.onCleanup = options.onCleanup;

    if (options.socketEmitter) {
      this.socketEmitter = options.socketEmitter;
      this.emitterRedis = options.emitterRedis;
      this.ownsEmitterRedis = false;
    } else if (options.emitterRedis) {
      this.emitterRedis = options.emitterRedis;
      this.socketEmitter = new RealtimeSocketEmitter({ redis: options.emitterRedis });
      this.ownsEmitterRedis = false;
    } else if (options.redisUrl) {
      this.emitterRedis = createWorkerRedisConnection({
        redisUrl: options.redisUrl,
        connectionName: 'sellox-workers-emitter',
        lazyConnect: true,
      });
      this.socketEmitter = new RealtimeSocketEmitter({ redis: this.emitterRedis });
      this.ownsEmitterRedis = true;
    } else {
      this.socketEmitter = null;
      this.emitterRedis = undefined;
      this.ownsEmitterRedis = false;
    }
  }

  public get isDraining(): boolean {
    return this.drainPromise !== null;
  }

  public listRegisteredQueues(): readonly string[] {
    return Array.from(this.workers.keys());
  }

  public getDlqMetrics(): DlqMetricsSnapshot {
    return {
      totalFailedEvents: this.totalFailedEvents,
      totalDlqExhausted: this.totalDlqExhausted,
      dlqByQueue: Object.freeze(Object.fromEntries(this.dlqByQueue.entries())),
    };
  }

  /**
   * Registers a pre-built BullMQ `Worker` (or test `ManagedWorkerLike`) under `queueName`,
   * wiring failed-job & 7-day DLQ exhaustion logging automatically.
   */
  public registerWorker(queueName: QueueName | string, worker: ManagedWorkerLike): ManagedWorkerLike {
    if (this.drainPromise !== null) {
      throw new Error(`Cannot register worker "${queueName}" while WorkerHost is draining`);
    }
    if (this.workers.has(queueName)) {
      throw new Error(`Worker for queue "${queueName}" is already registered`);
    }

    this.workers.set(queueName, worker);
    this.attachWorkerTelemetry(queueName, worker);

    this.logger.info(
      {
        queueName,
        dlqRetentionSeconds: WORKER_DLQ_RETENTION_SECONDS,
        dlqMaxCount: WORKER_DLQ_MAX_COUNT,
      },
      'Registered BullMQ worker',
    );

    return worker;
  }

  /**
   * Creates and registers a live BullMQ `Worker` for a canonical `QueueName` with
   * Upstash-compatible Redis options (`maxRetriesPerRequest: null`, `enableReadyCheck: false`),
   * 7-day DLQ retention, Zod payload validation, and OTel child logger propagation.
   */
  public registerQueueProcessor<TName extends QueueName, TResult = unknown>(
    queueName: TName,
    handler: TypedQueueHandler<TName, TResult>,
    workerOptions?: Omit<WorkerOptions, 'connection' | 'removeOnComplete' | 'removeOnFail'> & {
      readonly removeOnComplete?: WorkerOptions['removeOnComplete'];
      readonly removeOnFail?: WorkerOptions['removeOnFail'];
    },
  ): Worker<QueuePayloadMap[TName], TResult> {
    const validatedQueue = QueueNameSchema.parse(queueName) as TName;
    if (!this.redisUrl) {
      throw new Error(
        `WorkerHost requires options.redisUrl to instantiate BullMQ Worker for "${validatedQueue}"`,
      );
    }

    const connection = buildWorkerRedisOptions(this.redisUrl, {
      connectionName: `sellox-worker:${validatedQueue}`,
      lazyConnect: false,
    }) as unknown as ConnectionOptions;

    const processor: Processor<QueuePayloadMap[TName], TResult> = async (job) => {
      const { logger: jobLogger, trace } = createJobLogger(this.logger, job, validatedQueue);
      const startedAt = Date.now();
      const validatedPayload = parseQueueJobPayload(validatedQueue, job.data);

      jobLogger.info('Starting BullMQ job execution');
      const result = await handler(validatedPayload, {
        queueName: validatedQueue,
        job,
        logger: jobLogger,
        trace,
      });
      jobLogger.info({ durationMs: Date.now() - startedAt }, 'Completed BullMQ job execution');
      return result;
    };

    const bullWorker = new Worker<QueuePayloadMap[TName], TResult>(validatedQueue, processor, {
      ...workerOptions,
      connection,
      removeOnComplete: workerOptions?.removeOnComplete ?? {
        age: WORKER_COMPLETED_RETENTION_SECONDS,
        count: WORKER_COMPLETED_MAX_COUNT,
      },
      removeOnFail: workerOptions?.removeOnFail ?? {
        age: WORKER_DLQ_RETENTION_SECONDS,
        count: WORKER_DLQ_MAX_COUNT,
      },
    });

    this.registerWorker(validatedQueue, bullWorker);
    return bullWorker;
  }

  private attachWorkerTelemetry(queueName: string, worker: ManagedWorkerLike): void {
    if (typeof worker.on !== 'function') {
      return;
    }

    worker.on('failed', (rawJob: unknown, rawErr: unknown) => {
      this.totalFailedEvents += 1;

      const jobLike =
        typeof rawJob === 'object' && rawJob !== null
          ? (rawJob as {
              id?: string;
              name?: string;
              attemptsMade?: number;
              data?: unknown;
              opts?: { attempts?: number };
            })
          : undefined;

      const attemptsMade = jobLike?.attemptsMade ?? 1;
      const maxAttempts = jobLike?.opts?.attempts ?? DEFAULT_WORKER_JOB_OPTIONS.attempts ?? 3;
      const exhaustedToDlq = attemptsMade >= maxAttempts;

      const { logger: failLogger } = createJobLogger(
        this.logger,
        {
          id: jobLike?.id,
          name: jobLike?.name,
          queueName,
          attemptsMade: Math.max(0, attemptsMade - 1),
          data: jobLike?.data,
        },
        queueName,
      );

      const errMessage =
        rawErr instanceof Error ? rawErr.message : String(rawErr ?? 'Unknown worker job error');

      if (exhaustedToDlq) {
        this.totalDlqExhausted += 1;
        this.dlqByQueue.set(queueName, (this.dlqByQueue.get(queueName) ?? 0) + 1);
        failLogger.error(
          {
            event: 'bullmq_dlq_exhausted',
            attemptsMade,
            maxAttempts,
            dlqRetentionSeconds: WORKER_DLQ_RETENTION_SECONDS,
            errMessage,
          },
          'BullMQ job exhausted all retries and entered 7d DLQ retention',
        );
      } else {
        failLogger.warn(
          {
            event: 'bullmq_job_retry_scheduled',
            attemptsMade,
            maxAttempts,
            errMessage,
          },
          'BullMQ job attempt failed; retry scheduled',
        );
      }
    });

    worker.on('error', (rawErr: unknown) => {
      const errMessage =
        rawErr instanceof Error ? rawErr.message : String(rawErr ?? 'Unknown worker error');
      this.logger.error({ queueName, errMessage }, 'BullMQ worker connection/runtime error');
    });
  }

  /**
   * Attaches idempotent `SIGTERM` and `SIGINT` handlers that drain all registered
   * BullMQ workers within `drainTimeoutMs` (`25s`).
   */
  public attachSignalHandlers(
    target: SignalTargetLike = process,
    onShutdownComplete?: (result: WorkerDrainResult) => void,
  ): () => void {
    if (this.detachSignalsFn) {
      return this.detachSignalsFn;
    }

    const onSigTerm = (): void => {
      void this.shutdown('SIGTERM').then((res) => onShutdownComplete?.(res));
    };
    const onSigInt = (): void => {
      void this.shutdown('SIGINT').then((res) => onShutdownComplete?.(res));
    };

    target.on('SIGTERM', onSigTerm);
    target.on('SIGINT', onSigInt);

    this.detachSignalsFn = (): void => {
      if (typeof target.off === 'function') {
        target.off('SIGTERM', onSigTerm);
        target.off('SIGINT', onSigInt);
      } else if (typeof target.removeListener === 'function') {
        target.removeListener('SIGTERM', onSigTerm);
        target.removeListener('SIGINT', onSigInt);
      }
      this.detachSignalsFn = null;
    };

    return this.detachSignalsFn;
  }

  /**
   * Gracefully closes all registered workers concurrently, bounded by `drainTimeoutMs` (`25s`).
   * Safe to call multiple times (returns the single-flight drain promise).
   */
  public shutdown(reason = 'manual'): Promise<WorkerDrainResult> {
    if (this.drainPromise !== null) {
      return this.drainPromise;
    }

    this.drainPromise = this.executeDrain(reason);
    return this.drainPromise;
  }

  public close(): Promise<WorkerDrainResult> {
    return this.shutdown('close');
  }

  private async executeDrain(reason: string): Promise<WorkerDrainResult> {
    const startedAt = Date.now();
    const activeWorkers = Array.from(this.workers.values());
    this.workers.clear();

    if (this.detachSignalsFn) {
      this.detachSignalsFn();
    }

    this.logger.info(
      {
        reason,
        workerCount: activeWorkers.length,
        drainTimeoutMs: this.drainTimeoutMs,
      },
      'Initiating bounded graceful BullMQ worker drain',
    );

    let timedOut = false;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const closeAllPromise = Promise.allSettled(
      activeWorkers.map(async (w) => {
        await w.close(false);
      }),
    );

    const timeoutPromise = new Promise<'TIMEOUT'>((resolve) => {
      timeoutHandle = setTimeout(() => {
        resolve('TIMEOUT');
      }, this.drainTimeoutMs);
      if (typeof timeoutHandle.unref === 'function') {
        timeoutHandle.unref();
      }
    });

    const winner = await Promise.race([
      closeAllPromise.then(() => 'DRAINED' as const),
      timeoutPromise,
    ]);

    if (timeoutHandle !== undefined) {
      clearTimeout(timeoutHandle);
    }

    if (winner === 'TIMEOUT') {
      timedOut = true;
      this.logger.error(
        {
          reason,
          drainTimeoutMs: this.drainTimeoutMs,
          workerCount: activeWorkers.length,
        },
        'BullMQ worker drain hit timeout ceiling; forcing shutdown of remaining workers',
      );
      await Promise.allSettled(
        activeWorkers.map(async (w) => {
          try {
            await w.close(true);
          } catch {
            // Ignore force-close errors during timeout teardown
          }
        }),
      );
    }

    if (this.ownsEmitterRedis && this.emitterRedis) {
      try {
        await this.emitterRedis.quit();
      } catch {
        this.emitterRedis.disconnect();
      }
    }

    if (this.s3) {
      this.s3.destroy();
    }

    if (this.onCleanup) {
      await this.onCleanup();
    }

    const durationMs = Date.now() - startedAt;
    const result: WorkerDrainResult = {
      drained: !timedOut,
      timedOut,
      durationMs,
      closedWorkers: activeWorkers.length,
      reason,
    };

    this.logger.info(result, 'WorkerHost shutdown complete');
    return result;
  }
}

export interface BootstrappedWorkerRuntime {
  readonly env: WorkersEnv;
  readonly logger: Logger;
  readonly s3: WorkerS3Adapter;
  readonly emitterRedis: WorkerRedisClientLike;
  readonly socketEmitter: RealtimeSocketEmitter;
  readonly host: WorkerHost;
}

/**
 * Bootstraps the `sellox-workers` runtime (`parseEnv(rawEnv, 'workers')`), S3 adapter,
 * Redis Socket.IO `/rt` emitter, and `WorkerHost` with `25s` `SIGTERM`/`SIGINT` drain.
 */
export function bootstrapWorkerRuntime(
  rawEnv: NodeJS.ProcessEnv = process.env,
): BootstrappedWorkerRuntime {
  const env = parseEnv(rawEnv, 'workers');
  const logger = createLogger({
    service: env.OTEL_SERVICE_NAME === 'sellox' ? 'sellox-workers' : env.OTEL_SERVICE_NAME,
    env: env.NODE_ENV,
    level: env.LOG_LEVEL,
  });

  const emitterRedis = createWorkerRedisConnection({
    redisUrl: env.REDIS_URL,
    connectionName: 'sellox-workers-emitter',
    lazyConnect: true,
  });

  const socketEmitter = new RealtimeSocketEmitter({
    redis: emitterRedis,
  });

  const s3 = createWorkerS3Adapter({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    cdnBaseUrl: env.CDN_BASE_URL,
  });

  const host = new WorkerHost({
    logger,
    redisUrl: env.REDIS_URL,
    emitterRedis,
    socketEmitter,
    s3,
    drainTimeoutMs: WORKER_DRAIN_TIMEOUT_MS,
    onCleanup: async () => {
      try {
        await emitterRedis.quit();
      } catch {
        emitterRedis.disconnect();
      }
    },
  });

  host.attachSignalHandlers(process, (res) => {
    process.exitCode = res.timedOut ? 1 : 0;
  });

  logger.info(
    {
      drainTimeoutMs: WORKER_DRAIN_TIMEOUT_MS,
      dlqRetentionSeconds: WORKER_DLQ_RETENTION_SECONDS,
    },
    'sellox-workers runtime bootstrapped and awaiting queue registrations',
  );

  return {
    env,
    logger,
    s3,
    emitterRedis,
    socketEmitter,
    host,
  };
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  bootstrapWorkerRuntime();
}
