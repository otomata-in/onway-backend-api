import { QUEUE_NAMES } from '@sellox/contracts/core';
import {
  ALERTS_DIGEST_QUEUE_NAME,
  DAILY_DIGEST_CRON_PATTERN,
  DAILY_DIGEST_SCHEDULER_ID,
  type DigestSchedulerQueueLike,
  type RegisterDigestSchedulerOptions,
  registerDailyDigestScheduler,
} from './digestScheduler.js';
import {
  type ExpirySchedulerQueueLike,
  LISTING_EXPIRE_CRON_PATTERN,
  LISTING_EXPIRE_QUEUE_NAME,
  LISTING_EXPIRE_SCHEDULER_ID,
  type RegisterExpirySchedulerOptions,
  registerExpiryScheduler,
} from './expiryScheduler.js';
import {
  MEDIA_GC_CRON_PATTERN,
  MEDIA_GC_QUEUE_NAME,
  MEDIA_GC_SCHEDULER_ID,
  type MediaGcSchedulerQueueLike,
  type RegisterMediaGcSchedulerOptions,
  registerMediaGcScheduler,
} from './mediaGcScheduler.js';
import {
  MCP_AUDIT_ROLLUP_CRON_PATTERN,
  MCP_AUDIT_ROLLUP_QUEUE_NAME,
  MCP_AUDIT_ROLLUP_SCHEDULER_ID,
  type RegisterRollupSchedulerOptions,
  type RollupSchedulerQueueLike,
  registerRollupScheduler,
} from './rollupScheduler.js';

export {
  ALERTS_DIGEST_QUEUE_NAME,
  DAILY_DIGEST_CRON_PATTERN,
  DAILY_DIGEST_SCHEDULER_ID,
  LISTING_EXPIRE_CRON_PATTERN,
  LISTING_EXPIRE_QUEUE_NAME,
  LISTING_EXPIRE_SCHEDULER_ID,
  MCP_AUDIT_ROLLUP_CRON_PATTERN,
  MCP_AUDIT_ROLLUP_QUEUE_NAME,
  MCP_AUDIT_ROLLUP_SCHEDULER_ID,
  MEDIA_GC_CRON_PATTERN,
  MEDIA_GC_QUEUE_NAME,
  MEDIA_GC_SCHEDULER_ID,
  registerDailyDigestScheduler,
  registerExpiryScheduler,
  registerMediaGcScheduler,
  registerRollupScheduler,
  type DigestSchedulerQueueLike,
  type ExpirySchedulerQueueLike,
  type MediaGcSchedulerQueueLike,
  type RegisterDigestSchedulerOptions,
  type RegisterExpirySchedulerOptions,
  type RegisterMediaGcSchedulerOptions,
  type RegisterRollupSchedulerOptions,
  type RollupSchedulerQueueLike,
};

export {
  INTEL_AGGREGATE_CRON_PATTERN,
  INTEL_AGGREGATE_QUEUE_NAME,
  INTEL_AGGREGATE_SCHEDULER_ID,
  registerIntelScheduler,
  type IntelSchedulerQueueLike,
  type RegisterIntelSchedulerOptions,
} from './intelScheduler.js';
export {
  AGENT_ACTIONS_EXPIRE_CRON_PATTERN,
  AGENT_ACTIONS_EXPIRE_QUEUE_NAME,
  AGENT_ACTIONS_EXPIRE_SCHEDULER_ID,
  OFFER_EXPIRE_CRON_PATTERN,
  OFFER_EXPIRE_QUEUE_NAME,
  OFFER_EXPIRE_SCHEDULER_ID,
  PHASE2_SCHEDULER_SPECS,
  WEEKLY_DIGEST_CRON_PATTERN,
  WEEKLY_DIGEST_QUEUE_NAME,
  WEEKLY_DIGEST_SCHEDULER_ID,
  registerAgentActionsExpireScheduler,
  registerAllPhase2Schedulers,
  registerOfferExpireScheduler,
  registerWeeklyDigestScheduler,
  type AgentActionsExpireSchedulerQueueLike,
  type AllPhase2SchedulerQueues,
  type OfferExpireSchedulerQueueLike,
  type Phase2SchedulerSpec,
  type SchedulerRegistrationResult,
} from './p2Schedulers.js';
export {
  KYC_RETENTION_CRON_PATTERN,
  KYC_RETENTION_QUEUE_NAME,
  KYC_RETENTION_SCHEDULER_ID,
  PHASE3_SCHEDULER_SPECS,
  VISIT_REMINDER_CRON_PATTERN,
  VISIT_REMINDER_QUEUE_NAME,
  VISIT_REMINDER_SCHEDULER_ID,
  registerAllPhase3Schedulers,
  registerKycRetentionScheduler,
  registerVisitReminderScheduler,
  type AllPhase3SchedulerQueues,
  type KycRetentionSchedulerQueueLike,
  type Phase3SchedulerSpec,
  type RegisterAllPhase3SchedulersOptions,
  type RegisterKycRetentionSchedulerOptions,
  type RegisterVisitReminderSchedulerOptions,
  type VisitReminderSchedulerQueueLike,
} from './p3Schedulers.js';

export interface Phase1SchedulerSpec {
  readonly queueName:
    | typeof MEDIA_GC_QUEUE_NAME
    | typeof LISTING_EXPIRE_QUEUE_NAME
    | typeof ALERTS_DIGEST_QUEUE_NAME
    | typeof MCP_AUDIT_ROLLUP_QUEUE_NAME;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
  readonly description: string;
}

/**
 * Canonical Phase 1 singleton BullMQ Job Scheduler definitions (`00 §10`, `04 §5.2`, `P1-WRK-06`).
 */
export const PHASE1_SCHEDULER_SPECS: readonly Phase1SchedulerSpec[] = Object.freeze([
  {
    queueName: MEDIA_GC_QUEUE_NAME,
    schedulerId: MEDIA_GC_SCHEDULER_ID,
    pattern: MEDIA_GC_CRON_PATTERN,
    tz: 'UTC',
    description: 'Stale uploading media garbage collection every 6 hours',
  },
  {
    queueName: LISTING_EXPIRE_QUEUE_NAME,
    schedulerId: LISTING_EXPIRE_SCHEDULER_ID,
    pattern: LISTING_EXPIRE_CRON_PATTERN,
    tz: 'UTC',
    description: 'Hourly listing expiry and renewal reminder sweep',
  },
  {
    queueName: ALERTS_DIGEST_QUEUE_NAME,
    schedulerId: DAILY_DIGEST_SCHEDULER_ID,
    pattern: DAILY_DIGEST_CRON_PATTERN,
    tz: 'UTC',
    description: 'Daily saved-search alerts digest at 08:00 IST (02:30 UTC)',
  },
  {
    queueName: MCP_AUDIT_ROLLUP_QUEUE_NAME,
    schedulerId: MCP_AUDIT_ROLLUP_SCHEDULER_ID,
    pattern: MCP_AUDIT_ROLLUP_CRON_PATTERN,
    tz: 'UTC',
    description: 'Daily MCP audit log rollup and retention purge at 00:05 UTC',
  },
]);

export interface AllPhase1SchedulerQueues {
  readonly [QUEUE_NAMES.MEDIA_GC]: MediaGcSchedulerQueueLike;
  readonly [QUEUE_NAMES.LISTING_EXPIRE]: ExpirySchedulerQueueLike;
  readonly [QUEUE_NAMES.ALERTS_DIGEST]: DigestSchedulerQueueLike;
  readonly [QUEUE_NAMES.MCP_AUDIT_ROLLUP]: RollupSchedulerQueueLike;
}

export interface RegisterAllPhase1SchedulersOptions {
  readonly now?: () => Date;
  readonly mediaGc?: RegisterMediaGcSchedulerOptions;
  readonly listingExpire?: RegisterExpirySchedulerOptions;
  readonly alertsDigest?: RegisterDigestSchedulerOptions;
  readonly mcpAuditRollup?: RegisterRollupSchedulerOptions;
}

export interface RegisteredSchedulerSummary {
  readonly queueName: string;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}

/**
 * Idempotently upserts all 4 Phase 1 singleton BullMQ Job Schedulers (`media.gc`,
 * `listing.expire`, `alerts.digest`, `mcp.audit_rollup`) (`P1-WRK-06`).
 */
export async function registerAllPhase1Schedulers(
  queues: AllPhase1SchedulerQueues,
  options: RegisterAllPhase1SchedulersOptions = {},
): Promise<readonly RegisteredSchedulerSummary[]> {
  const sharedNow = options.now;

  const [mediaGc, listingExpire, alertsDigest, mcpAuditRollup] = await Promise.all([
    registerMediaGcScheduler(queues[QUEUE_NAMES.MEDIA_GC], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.mediaGc,
    }),
    registerExpiryScheduler(queues[QUEUE_NAMES.LISTING_EXPIRE], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.listingExpire,
    }),
    registerDailyDigestScheduler(queues[QUEUE_NAMES.ALERTS_DIGEST], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.alertsDigest,
    }),
    registerRollupScheduler(queues[QUEUE_NAMES.MCP_AUDIT_ROLLUP], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.mcpAuditRollup,
    }),
  ]);

  return [mediaGc, listingExpire, alertsDigest, mcpAuditRollup];
}

