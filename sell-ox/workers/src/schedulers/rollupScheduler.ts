import { type McpAuditRollupJobPayload, QUEUE_NAMES } from '@sellox/contracts/core';

/** Canonical `mcp.audit_rollup` cron expression: daily at `00:05 UTC` (`04 §5.2`, `03 §8.4`). */
export const MCP_AUDIT_ROLLUP_CRON_PATTERN = '5 0 * * *' as const;

/** Singleton BullMQ Job Scheduler ID preventing duplicate daily rollups across replicas. */
export const MCP_AUDIT_ROLLUP_SCHEDULER_ID = 'mcp-audit-rollup-singleton' as const;

export const MCP_AUDIT_ROLLUP_QUEUE_NAME = QUEUE_NAMES.MCP_AUDIT_ROLLUP;

export interface RollupSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: {
      readonly pattern: string;
      readonly tz?: string;
    },
    template: {
      readonly name: string;
      readonly data: McpAuditRollupJobPayload;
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

export interface RegisterRollupSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly retentionDays?: number;
  readonly now?: () => Date;
}

/**
 * Registers (idempotently upserts) the singleton BullMQ Job Scheduler for daily
 * `mcp.audit_rollup` at `00:05 UTC` (`5 0 * * *`).
 */
export async function registerRollupScheduler(
  queue: RollupSchedulerQueueLike,
  options: RegisterRollupSchedulerOptions = {},
): Promise<{
  readonly queueName: typeof MCP_AUDIT_ROLLUP_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}> {
  const schedulerId = options.schedulerId ?? MCP_AUDIT_ROLLUP_SCHEDULER_ID;
  const pattern = options.pattern ?? MCP_AUDIT_ROLLUP_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();
  const yesterdayUtc = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);

  const data: McpAuditRollupJobPayload = {
    utcDate: yesterdayUtc,
    retentionDays: options.retentionDays ?? 180,
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: MCP_AUDIT_ROLLUP_QUEUE_NAME,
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
    queueName: MCP_AUDIT_ROLLUP_QUEUE_NAME,
    schedulerId,
    pattern,
    tz,
  };
}
