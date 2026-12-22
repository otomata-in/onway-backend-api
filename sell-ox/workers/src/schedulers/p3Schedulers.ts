import {
  KYC_DEFAULT_BATCH_LIMIT,
  KYC_DEFAULT_RETENTION_DAYS,
  KYC_RETENTION_QUEUE_NAME,
  type ParsedKycRetentionJobPayload,
} from '../processors/kycRetention.js';
import {
  type ParsedVisitReminderJobPayload,
  VISIT_REMINDER_DEFAULT_BATCH_LIMIT,
  VISIT_REMINDER_DEFAULT_LEAD_MINUTES,
  VISIT_REMINDER_QUEUE_NAME,
} from '../processors/visitReminder.js';
import type { SchedulerRegistrationResult } from './p2Schedulers.js';

export { KYC_RETENTION_QUEUE_NAME, VISIT_REMINDER_QUEUE_NAME };

// Canonical `visit.reminder` (-2h CONFIRMED visit push sweep) cron (`*/10 * * * *` UTC).
export const VISIT_REMINDER_CRON_PATTERN = '*/10 * * * *' as const;
export const VISIT_REMINDER_SCHEDULER_ID = 'visit-reminder-singleton' as const;

/**
 * Canonical `kyc.retention` DPDP KYC session & deleted-account retention sweep cron:
 * Daily at `03:30 IST` (`0 22 * * *` UTC).
 */
export const KYC_RETENTION_CRON_PATTERN = '0 22 * * *' as const;
export const KYC_RETENTION_SCHEDULER_ID = 'kyc-retention-singleton' as const;

export interface VisitReminderSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: { readonly pattern: string; readonly tz?: string },
    template: {
      readonly name: string;
      readonly data: ParsedVisitReminderJobPayload;
      readonly opts?: {
        readonly attempts?: number;
        readonly backoff?: { readonly type: 'exponential' | 'fixed'; readonly delay: number };
      };
    },
  ): Promise<unknown>;
}

export interface KycRetentionSchedulerQueueLike {
  upsertJobScheduler(
    schedulerId: string,
    repeat: { readonly pattern: string; readonly tz?: string },
    template: {
      readonly name: string;
      readonly data: ParsedKycRetentionJobPayload;
      readonly opts?: {
        readonly attempts?: number;
        readonly backoff?: { readonly type: 'exponential' | 'fixed'; readonly delay: number };
      };
    },
  ): Promise<unknown>;
}

export interface Phase3SchedulerSpec extends SchedulerRegistrationResult {
  readonly description: string;
}

export const PHASE3_SCHEDULER_SPECS: readonly Phase3SchedulerSpec[] = Object.freeze([
  {
    queueName: VISIT_REMINDER_QUEUE_NAME,
    schedulerId: VISIT_REMINDER_SCHEDULER_ID,
    pattern: VISIT_REMINDER_CRON_PATTERN,
    tz: 'UTC',
    description: 'Deliver -2h VISIT_REMINDER notifications for upcoming CONFIRMED visits every 10 minutes',
  },
  {
    queueName: KYC_RETENTION_QUEUE_NAME,
    schedulerId: KYC_RETENTION_SCHEDULER_ID,
    pattern: KYC_RETENTION_CRON_PATTERN,
    tz: 'UTC',
    description: 'Daily DPDP KYC session (> 30d) & deleted-account retention purge at 03:30 IST (22:00 UTC)',
  },
]);

export interface RegisterVisitReminderSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly leadMinutes?: number;
  readonly batchLimit?: number;
  readonly now?: () => Date;
}

export async function registerVisitReminderScheduler(
  queue: VisitReminderSchedulerQueueLike,
  options: RegisterVisitReminderSchedulerOptions = {},
): Promise<SchedulerRegistrationResult> {
  const schedulerId = options.schedulerId ?? VISIT_REMINDER_SCHEDULER_ID;
  const pattern = options.pattern ?? VISIT_REMINDER_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: VISIT_REMINDER_QUEUE_NAME,
      data: {
        scheduledAtIso: now.toISOString(),
        leadMinutes: options.leadMinutes ?? VISIT_REMINDER_DEFAULT_LEAD_MINUTES,
        batchLimit: options.batchLimit ?? VISIT_REMINDER_DEFAULT_BATCH_LIMIT,
      },
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 15_000 },
      },
    },
  );

  return { queueName: VISIT_REMINDER_QUEUE_NAME, schedulerId, pattern, tz };
}

export interface RegisterKycRetentionSchedulerOptions {
  readonly schedulerId?: string;
  readonly pattern?: string;
  readonly tz?: string;
  readonly retentionDays?: number;
  readonly batchLimit?: number;
  readonly dryRun?: boolean;
  readonly now?: () => Date;
}

export async function registerKycRetentionScheduler(
  queue: KycRetentionSchedulerQueueLike,
  options: RegisterKycRetentionSchedulerOptions = {},
): Promise<SchedulerRegistrationResult> {
  const schedulerId = options.schedulerId ?? KYC_RETENTION_SCHEDULER_ID;
  const pattern = options.pattern ?? KYC_RETENTION_CRON_PATTERN;
  const tz = options.tz ?? 'UTC';
  const now = options.now ? options.now() : new Date();

  await queue.upsertJobScheduler(
    schedulerId,
    { pattern, tz },
    {
      name: KYC_RETENTION_QUEUE_NAME,
      data: {
        scheduledAtIso: now.toISOString(),
        retentionDays: options.retentionDays ?? KYC_DEFAULT_RETENTION_DAYS,
        batchLimit: options.batchLimit ?? KYC_DEFAULT_BATCH_LIMIT,
        dryRun: options.dryRun ?? false,
      },
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30_000 },
      },
    },
  );

  return { queueName: KYC_RETENTION_QUEUE_NAME, schedulerId, pattern, tz };
}

export interface AllPhase3SchedulerQueues {
  readonly [VISIT_REMINDER_QUEUE_NAME]: VisitReminderSchedulerQueueLike;
  readonly [KYC_RETENTION_QUEUE_NAME]: KycRetentionSchedulerQueueLike;
}

export interface RegisterAllPhase3SchedulersOptions {
  readonly now?: () => Date;
  readonly visitReminder?: RegisterVisitReminderSchedulerOptions;
  readonly kycRetention?: RegisterKycRetentionSchedulerOptions;
}

export async function registerAllPhase3Schedulers(
  queues: AllPhase3SchedulerQueues,
  options: RegisterAllPhase3SchedulersOptions = {},
): Promise<readonly SchedulerRegistrationResult[]> {
  const sharedNow = options.now;

  const [visitReminder, kycRetention] = await Promise.all([
    registerVisitReminderScheduler(queues[VISIT_REMINDER_QUEUE_NAME], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.visitReminder,
    }),
    registerKycRetentionScheduler(queues[KYC_RETENTION_QUEUE_NAME], {
      ...(sharedNow ? { now: sharedNow } : {}),
      ...options.kycRetention,
    }),
  ]);

  return [visitReminder, kycRetention];
}
