import { type AlertsDigestJobPayload, QUEUE_NAMES } from '@sellox/contracts/core';

/**
 * Canonical `alerts.digest` cron expression: `30 2 * * *` UTC = `08:00 IST` (`Asia/Kolkata`)
 * (`04 §5.2–5.3`, `15_WORK_BREAKDOWN.md P1-WRK-03`).
 */
export const DAILY_DIGEST_CRON_PATTERN = '30 2 * * *' as const;

/** Singleton BullMQ Job Scheduler ID preventing duplicate daily digests across replicas. */
export const DAILY_DIGEST_SCHEDULER_ID = 'alerts-digest-daily-singleton' as const;

export const ALERTS_DIGEST_QUEUE_NAME = QUEUE_NAMES.ALERTS_DIGEST;

export interface DigestSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: {
      readonly pattern: string;
      readonly tz?: string;
    },
    template: {
      readonly name: string;
      readonly data: AlertsDigestJobPayload;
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

export interface RegisterDigestSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly now?: () => Date;
}

/**
 * Registers (idempotently upserts) the singleton BullMQ Job Scheduler for daily
 * `alerts.digest` at `08:00 IST` (`30 2 * * *` UTC).
 */
export async function registerDailyDigestScheduler(
  queue: DigestSchedulerQueueLike,
  options: RegisterDigestSchedulerOptions = {},
): Promise<{
  readonly queueName: typeof ALERTS_DIGEST_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}> {
  const schedulerId = options.schedulerId ?? DAILY_DIGEST_SCHEDULER_ID;
  const pattern = options.pattern ?? DAILY_DIGEST_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();
  const windowStart = new Date(now.getTime() - 24 * 3_600_000);

  const data: AlertsDigestJobPayload = {
    frequency: 'DAILY',
    windowStartIso: windowStart.toISOString(),
    windowEndIso: now.toISOString(),
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: ALERTS_DIGEST_QUEUE_NAME,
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
    queueName: ALERTS_DIGEST_QUEUE_NAME,
    schedulerId,
    pattern,
    tz,
  };
}
