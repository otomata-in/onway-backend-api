import { type ListingExpireJobPayload, QUEUE_NAMES } from '@sellox/contracts/core';

/** Canonical `listing.expire` cron expression: hourly at minute 0 (`0 * * * *`, `04 §5.2`). */
export const LISTING_EXPIRE_CRON_PATTERN = '0 * * * *' as const;

/** Singleton BullMQ Job Scheduler ID preventing duplicate expiry sweeps across replicas. */
export const LISTING_EXPIRE_SCHEDULER_ID = 'listing-expire-singleton' as const;

export const LISTING_EXPIRE_QUEUE_NAME = QUEUE_NAMES.LISTING_EXPIRE;

export interface ExpirySchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: {
      readonly pattern: string;
      readonly tz?: string;
    },
    template: {
      readonly name: string;
      readonly data: ListingExpireJobPayload;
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

export interface RegisterExpirySchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly reminderLeadDays?: number;
  readonly batchLimit?: number;
  readonly now?: () => Date;
}

/**
 * Registers (idempotently upserts) the singleton BullMQ Job Scheduler for hourly
 * `listing.expire` (`0 * * * *` UTC).
 */
export async function registerExpiryScheduler(
  queue: ExpirySchedulerQueueLike,
  options: RegisterExpirySchedulerOptions = {},
): Promise<{
  readonly queueName: typeof LISTING_EXPIRE_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}> {
  const schedulerId = options.schedulerId ?? LISTING_EXPIRE_SCHEDULER_ID;
  const pattern = options.pattern ?? LISTING_EXPIRE_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  const data: ListingExpireJobPayload = {
    scheduledAtIso: now.toISOString(),
    reminderLeadDays: options.reminderLeadDays ?? 3,
    batchLimit: options.batchLimit ?? 500,
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: LISTING_EXPIRE_QUEUE_NAME,
      data,
      opts: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 15_000,
        },
      },
    },
  );

  return {
    queueName: LISTING_EXPIRE_QUEUE_NAME,
    schedulerId,
    pattern,
    tz,
  };
}
