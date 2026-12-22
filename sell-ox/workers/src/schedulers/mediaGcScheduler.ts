import { type MediaGcJobPayload, QUEUE_NAMES } from '@sellox/contracts/core';

/** Canonical `media.gc` cron expression: every 6 hours in UTC (`04 §3.5`, `04 §5.2`). */
export const MEDIA_GC_CRON_PATTERN = '0 */6 * * *' as const;

/** Singleton BullMQ Job Scheduler ID preventing duplicate schedules across replicas. */
export const MEDIA_GC_SCHEDULER_ID = 'media-gc-singleton' as const;

export const MEDIA_GC_QUEUE_NAME = QUEUE_NAMES.MEDIA_GC;

export interface MediaGcSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: {
      readonly pattern: string;
      readonly tz?: string;
    },
    template: {
      readonly name: string;
      readonly data: MediaGcJobPayload;
      readonly opts?: {
        readonly attempts?: number;
        readonly backoff?: {
          readonly type: 'exponential' | 'fixed';
          readonly delay: number;
        };
      };
    },
  ): Promise<unknown>;
}

export interface RegisterMediaGcSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly batchLimit?: number;
  readonly dryRun?: boolean;
  readonly now?: () => Date;
}

/**
 * Registers (idempotently upserts) the singleton BullMQ Job Scheduler for `media.gc`
 * running every 6 hours (cron: `0 <star>/6 * * *`).
 */
export async function registerMediaGcScheduler(
  queue: MediaGcSchedulerQueueLike,
  options: RegisterMediaGcSchedulerOptions = {},
): Promise<{
  readonly queueName: typeof MEDIA_GC_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}> {
  const schedulerId = options.schedulerId ?? MEDIA_GC_SCHEDULER_ID;
  const pattern = options.pattern ?? MEDIA_GC_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  const data: MediaGcJobPayload = {
    scheduledAtIso: now.toISOString(),
    batchLimit: options.batchLimit ?? 500,
    dryRun: options.dryRun ?? false,
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: MEDIA_GC_QUEUE_NAME,
      data,
      opts: {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 30_000,
        },
      },
    },
  );

  return {
    queueName: MEDIA_GC_QUEUE_NAME,
    schedulerId,
    pattern,
    tz,
  };
}
