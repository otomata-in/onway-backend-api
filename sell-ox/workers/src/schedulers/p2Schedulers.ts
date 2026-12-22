import {
  type AgentActionsExpireJobPayload,
  type AlertsDigestJobPayload,
  type OfferExpireJobPayload,
  QUEUE_NAMES,
} from '@sellox/contracts/core';
import type { DigestSchedulerQueueLike } from './digestScheduler.js';

// Canonical `offer.expire` periodic sweep cron (`*/15 * * * *` UTC).
export const OFFER_EXPIRE_CRON_PATTERN = '*/15 * * * *' as const;
export const OFFER_EXPIRE_SCHEDULER_ID = 'offer-expire-singleton' as const;
export const OFFER_EXPIRE_QUEUE_NAME = QUEUE_NAMES.OFFER_EXPIRE;

// Canonical `agent_actions.expire` cron (`*/15 * * * *` UTC).
export const AGENT_ACTIONS_EXPIRE_CRON_PATTERN = '*/15 * * * *' as const;
export const AGENT_ACTIONS_EXPIRE_SCHEDULER_ID = 'agent-actions-expire-singleton' as const;
export const AGENT_ACTIONS_EXPIRE_QUEUE_NAME = QUEUE_NAMES.AGENT_ACTIONS_EXPIRE;

/**
 * Canonical weekly `alerts.digest` cron: Monday `08:00 IST` (`30 2 * * 1` UTC).
 */
export const WEEKLY_DIGEST_CRON_PATTERN = '30 2 * * 1' as const;
export const WEEKLY_DIGEST_SCHEDULER_ID = 'alerts-digest-weekly-singleton' as const;
export const WEEKLY_DIGEST_QUEUE_NAME = QUEUE_NAMES.ALERTS_DIGEST;

export interface OfferExpireSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: { readonly pattern: string; readonly tz?: string },
    template: {
      readonly name: string;
      readonly data: OfferExpireJobPayload;
      readonly opts?: {
        readonly attempts?: number;
        readonly backoff?: { readonly type: 'exponential' | 'fixed'; readonly delay: number };
      };
    },
  ): Promise<unknown>;
}

export interface AgentActionsExpireSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: { readonly pattern: string; readonly tz?: string },
    template: {
      readonly name: string;
      readonly data: AgentActionsExpireJobPayload;
      readonly opts?: {
        readonly attempts?: number;
        readonly backoff?: { readonly type: 'exponential' | 'fixed'; readonly delay: number };
      };
    },
  ): Promise<unknown>;
}

export interface SchedulerRegistrationResult {
  readonly queueName: string;
  readonly schedulerId: string;
  readonly pattern: string;
  readonly tz: string;
}

export interface Phase2SchedulerSpec extends SchedulerRegistrationResult {
  readonly description: string;
}

export const PHASE2_SCHEDULER_SPECS: readonly Phase2SchedulerSpec[] = Object.freeze([
  {
    queueName: OFFER_EXPIRE_QUEUE_NAME,
    schedulerId: OFFER_EXPIRE_SCHEDULER_ID,
    pattern: OFFER_EXPIRE_CRON_PATTERN,
    tz: 'UTC',
    description: 'Sweep expired PENDING offers (48h TTL) every 15 minutes',
  },
  {
    queueName: AGENT_ACTIONS_EXPIRE_QUEUE_NAME,
    schedulerId: AGENT_ACTIONS_EXPIRE_SCHEDULER_ID,
    pattern: AGENT_ACTIONS_EXPIRE_CRON_PATTERN,
    tz: 'UTC',
    description: 'Sweep expired PENDING AgentAction rows (> 24h) every 15 minutes',
  },
  {
    queueName: WEEKLY_DIGEST_QUEUE_NAME,
    schedulerId: WEEKLY_DIGEST_SCHEDULER_ID,
    pattern: WEEKLY_DIGEST_CRON_PATTERN,
    tz: 'UTC',
    description: 'Weekly saved-search alerts digest on Monday 08:00 IST (02:30 UTC)',
  },
]);

export async function registerOfferExpireScheduler(
  queue: OfferExpireSchedulerQueueLike,
  options: { readonly schedulerId?: string; readonly pattern?: string; readonly tz?: string; readonly now?: () => Date } = {},
): Promise<SchedulerRegistrationResult> {
  const schedulerId = options.schedulerId ?? OFFER_EXPIRE_SCHEDULER_ID;
  const pattern = options.pattern ?? OFFER_EXPIRE_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: OFFER_EXPIRE_QUEUE_NAME,
      data: { sweepScheduledAtIso: now.toISOString() },
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 15_000 },
      },
    },
  );

  return { queueName: OFFER_EXPIRE_QUEUE_NAME, schedulerId, pattern, tz };
}

export async function registerAgentActionsExpireScheduler(
  queue: AgentActionsExpireSchedulerQueueLike,
  options: {
    readonly schedulerId?: string;
    readonly pattern?: string;
    readonly tz?: string;
    readonly batchLimit?: number;
    readonly now?: () => Date;
  } = {},
): Promise<SchedulerRegistrationResult> {
  const schedulerId = options.schedulerId ?? AGENT_ACTIONS_EXPIRE_SCHEDULER_ID;
  const pattern = options.pattern ?? AGENT_ACTIONS_EXPIRE_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: AGENT_ACTIONS_EXPIRE_QUEUE_NAME,
      data: {
        scheduledAtIso: now.toISOString(),
        batchLimit: options.batchLimit ?? 500,
      },
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 15_000 },
      },
    },
  );

  return { queueName: AGENT_ACTIONS_EXPIRE_QUEUE_NAME, schedulerId, pattern, tz };
}

export async function registerWeeklyDigestScheduler(
  queue: DigestSchedulerQueueLike,
  options: { readonly schedulerId?: string; readonly pattern?: string; readonly tz?: string; readonly now?: () => Date } = {},
): Promise<SchedulerRegistrationResult> {
  const schedulerId = options.schedulerId ?? WEEKLY_DIGEST_SCHEDULER_ID;
  const pattern = options.pattern ?? WEEKLY_DIGEST_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();
  const windowStart = new Date(now.getTime() - 7 * 24 * 3_600_000);

  const data: AlertsDigestJobPayload = {
    frequency: 'WEEKLY',
    windowStartIso: windowStart.toISOString(),
    windowEndIso: now.toISOString(),
  };

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: WEEKLY_DIGEST_QUEUE_NAME,
      data,
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 15_000 },
      },
    },
  );

  return { queueName: WEEKLY_DIGEST_QUEUE_NAME, schedulerId, pattern, tz };
}

export interface AllPhase2SchedulerQueues {
  readonly [QUEUE_NAMES.OFFER_EXPIRE]: OfferExpireSchedulerQueueLike;
  readonly [QUEUE_NAMES.AGENT_ACTIONS_EXPIRE]: AgentActionsExpireSchedulerQueueLike;
  readonly [QUEUE_NAMES.ALERTS_DIGEST]: DigestSchedulerQueueLike;
}

export async function registerAllPhase2Schedulers(
  queues: AllPhase2SchedulerQueues,
  options: { readonly now?: () => Date } = {},
): Promise<readonly SchedulerRegistrationResult[]> {
  const [offerExpire, agentActionsExpire, weeklyDigest] = await Promise.all([
    registerOfferExpireScheduler(queues[QUEUE_NAMES.OFFER_EXPIRE], options),
    registerAgentActionsExpireScheduler(queues[QUEUE_NAMES.AGENT_ACTIONS_EXPIRE], options),
    registerWeeklyDigestScheduler(queues[QUEUE_NAMES.ALERTS_DIGEST], options),
  ]);
  return [offerExpire, agentActionsExpire, weeklyDigest];
}
