import { type IntelAggregateJobPayload, QUEUE_NAMES } from '@sellox/contracts/core';

/**
 * Canonical `intel.aggregate` cron expression: `30 20 * * *` UTC = `02:00 IST` (`Asia/Kolkata`)
 * (`04 §5.2`, `P2-WRK-02`).
 */
export const INTEL_AGGREGATE_CRON_PATTERN = '30 20 * * *' as const;

/** Singleton BullMQ Job Scheduler ID preventing duplicate nightly intel rollups across replicas. */
export const INTEL_AGGREGATE_SCHEDULER_ID = 'intel-aggregate-nightly-singleton' as const;

export const INTEL_AGGREGATE_QUEUE_NAME = QUEUE_NAMES.INTEL_AGGREGATE;

export interface IntelSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: {
      readonly pattern: string;
      readonly tz?: string;
    },
    template: {
      readonly name: string;
      readonly data: IntelAggregateJobPayload;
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

export interface RegisterIntelSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly rebuildHeatmaps?: boolean;
  readonly now?: () => Date;
}

/**
 * Registers (idempotently upserts) the singleton BullMQ Job Scheduler for nightly
 * `intel.aggregate` at `02:00 IST` (`30 20 * * *` UTC).
 */
export async function registerIntelScheduler(
  queue: IntelSchedulerQueueLike,
  options: RegisterIntelSchedulerOptions = {},
): Promise<{
  readonly queueName: typeof INTEL_AGGREGATE_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}> {
  const schedulerId = options.schedulerId ?? INTEL_AGGREGATE_SCHEDULER_ID;
  const pattern = options.pattern ?? INTEL_AGGREGATE_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();
  const targetDateIso = now.toISOString().slice(0, 10);

  const data: IntelAggregateJobPayload = {
    targetDateIso,
    rebuildHeatmaps: options.rebuildHeatmaps ?? true,
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: INTEL_AGGREGATE_QUEUE_NAME,
      data,
      opts: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 30_000,
        },
      },
    },
  );

  return {
    queueName: INTEL_AGGREGATE_QUEUE_NAME,
    schedulerId,
    pattern,
    tz,
  };
}
