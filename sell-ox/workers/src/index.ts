import { fileURLToPath } from 'node:url';
import {
  type Logger,
  type WorkersEnv,
  createLogger,
  parseEnv,
} from '@sellox/config';
import {
  QUEUE_NAMES,
  type QueueName,
  QueueNameSchema,
  type QueuePayloadMap,
  parseQueueJobPayload,
} from '@sellox/contracts/core';
import { disconnectDb, getPrismaClient } from '@sellox/db';
import {
  type ConnectionOptions,
  type Job,
  type JobsOptions,
  type Processor,
  Worker,
  type WorkerOptions,
} from 'bullmq';
import {
  type WorkerHealthServerInstance,
  createWorkerHealthServer,
} from './health.js';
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
import {
  type AgentActionsExpireDeps,
  processAgentActionsExpireJob,
} from './processors/agentActionsExpire.js';
import {
  type AiListingDraftDeps,
  processAiListingDraftJob,
} from './processors/aiListingDraft.js';
import {
  type AlertsDigestDeps,
  processAlertsDigestJob,
} from './processors/alertsDigest.js';
import {
  type AlertsMatchDeps,
  processAlertsMatchJob,
} from './processors/alertsMatch.js';
import {
  type ChatRiskScanDeps,
  processChatRiskScanJob,
} from './processors/chatRiskScan.js';
import {
  type DpdpPurgeDeps,
  processDpdpPurgeJob,
} from './processors/dpdpPurge.js';
import {
  type IntelAggregateDeps,
  processIntelAggregateJob,
} from './processors/intelAggregate.js';
import {
  type ListingEmbedDeps,
  processListingEmbedJob,
} from './processors/listingEmbed.js';
import {
  type ListingExpireDeps,
  processListingExpireJob,
} from './processors/listingExpire.js';
import {
  type ListingPriceEvalDeps,
  processListingPriceEvalJob,
} from './processors/listingPriceEval.js';
import {
  type ListingRiskScanDeps,
  processListingRiskScanJob,
} from './processors/listingRiskScan.js';
import {
  type McpAuditRollupDeps,
  processMcpAuditRollupJob,
} from './processors/mcpAuditRollup.js';
import {
  type MediaGcDeps,
  processMediaGcJob,
} from './processors/mediaGc.js';
import {
  type MediaProcessDeps,
  processMediaJob,
} from './processors/mediaProcess.js';
import {
  type NotificationsPushDeps,
  processNotificationsPushJob,
} from './processors/notificationsPush.js';
import {
  type OfferExpireDeps,
  processOfferExpireJob,
} from './processors/offerExpire.js';
import {
  AUTO_ANSWER_QA_QUEUE_NAME,
  type AutoAnswerQaDeps,
  AutoAnswerQaJobPayloadSchema,
  processAutoAnswerQaJob,
} from './processors/autoAnswerQa.js';
import {
  KYC_RETENTION_QUEUE_NAME,
  type KycRetentionDeps,
  KycRetentionJobPayloadSchema,
  processKycRetentionJob,
} from './processors/kycRetention.js';
import {
  VISIT_REMINDER_QUEUE_NAME,
  type VisitReminderDeps,
  VisitReminderJobPayloadSchema,
  processVisitReminderJob,
} from './processors/visitReminder.js';
import {
  type ProductionWorkerDepsBundle,
  buildProductionWorkerDeps,
} from './repositories/prismaWorkerRepos.js';

export * from './lib/redis.js';
export * from './lib/socket-emitter.js';
export * from './lib/s3.js';
export * from './lib/otel.js';
export * from './health.js';
export * from './schedulers/index.js';
export * from './repositories/prismaWorkerRepos.js';
export {
  type AgentActionsExpireDeps,
  processAgentActionsExpireJob,
  type AiListingDraftDeps,
  processAiListingDraftJob,
  type AlertsDigestDeps,
  processAlertsDigestJob,
  type AlertsMatchDeps,
  processAlertsMatchJob,
  AUTO_ANSWER_QA_QUEUE_NAME,
  type AutoAnswerQaDeps,
  processAutoAnswerQaJob,
  type ChatRiskScanDeps,
  processChatRiskScanJob,
  type DpdpPurgeDeps,
  processDpdpPurgeJob,
  type IntelAggregateDeps,
  processIntelAggregateJob,
  KYC_RETENTION_QUEUE_NAME,
  type KycRetentionDeps,
  processKycRetentionJob,
  type ListingEmbedDeps,
  processListingEmbedJob,
  type ListingExpireDeps,
  processListingExpireJob,
  type ListingPriceEvalDeps,
  processListingPriceEvalJob,
  type ListingRiskScanDeps,
  processListingRiskScanJob,
  type McpAuditRollupDeps,
  processMcpAuditRollupJob,
  type MediaGcDeps,
  processMediaGcJob,
  type MediaProcessDeps,
  processMediaJob,
  type NotificationsPushDeps,
  processNotificationsPushJob,
  type OfferExpireDeps,
  processOfferExpireJob,
  VISIT_REMINDER_QUEUE_NAME,
  type VisitReminderDeps,
  processVisitReminderJob,
};

/** Canonical Phase 1 BullMQ processor registry specs (`00 §10`, `02 §4.2`, `04 §5.1`, `P1-WRK-06`). */
export interface Phase1ProcessorSpec {
  readonly queueName:
    | typeof QUEUE_NAMES.MEDIA_PROCESS
    | typeof QUEUE_NAMES.MEDIA_GC
    | typeof QUEUE_NAMES.ALERTS_MATCH
    | typeof QUEUE_NAMES.ALERTS_DIGEST
    | typeof QUEUE_NAMES.LISTING_EXPIRE
    | typeof QUEUE_NAMES.NOTIFICATIONS_PUSH
    | typeof QUEUE_NAMES.LISTING_RISK_SCAN
    | typeof QUEUE_NAMES.MCP_AUDIT_ROLLUP
    | typeof QUEUE_NAMES.MEDIA_PURGE;
  readonly concurrency: number;
  readonly description: string;
}

export const PHASE1_PROCESSOR_SPECS: readonly Phase1ProcessorSpec[] = Object.freeze([
  { queueName: QUEUE_NAMES.MEDIA_PROCESS, concurrency: 4, description: 'Sharp EXIF-strip, WebP variants & DCT pHash' },
  { queueName: QUEUE_NAMES.MEDIA_GC, concurrency: 1, description: 'Stale uploading media garbage collector' },
  { queueName: QUEUE_NAMES.ALERTS_MATCH, concurrency: 4, description: 'PostGIS saved-search alert matcher' },
  { queueName: QUEUE_NAMES.ALERTS_DIGEST, concurrency: 1, description: 'Daily 08:00 IST saved-search digest sender' },
  { queueName: QUEUE_NAMES.LISTING_EXPIRE, concurrency: 1, description: 'Hourly listing expiry & reminder sweep' },
  { queueName: QUEUE_NAMES.NOTIFICATIONS_PUSH, concurrency: 8, description: 'FCM push notification dispatcher' },
  { queueName: QUEUE_NAMES.LISTING_RISK_SCAN, concurrency: 4, description: 'Automated listing risk scoring & quarantine' },
  { queueName: QUEUE_NAMES.MCP_AUDIT_ROLLUP, concurrency: 1, description: 'Daily MCP audit rollup & retention cleanup' },
  { queueName: QUEUE_NAMES.MEDIA_PURGE, concurrency: 2, description: 'DPDP account erasure media & Redis purge' },
]);

export interface Phase1ProcessorDeps {
  readonly mediaProcess: MediaProcessDeps;
  readonly mediaGc: MediaGcDeps;
  readonly alertsMatch: AlertsMatchDeps;
  readonly alertsDigest: AlertsDigestDeps;
  readonly listingExpire: ListingExpireDeps;
  readonly notificationsPush: NotificationsPushDeps;
  readonly listingRiskScan: ListingRiskScanDeps;
  readonly mcpAuditRollup: McpAuditRollupDeps;
  readonly dpdpPurge: DpdpPurgeDeps;
}

/**
 * Registers all 9 Phase 1 BullMQ processors on `host` with spec-defined concurrencies,
 * Zod payload validation, OTel child logger propagation, and 7-day DLQ retention (`P1-WRK-06`).
 */
export function registerPhase1Processors(
  host: WorkerHost,
  deps: Phase1ProcessorDeps,
): readonly string[] {
  const concurrencyByQueue = new Map<string, number>(
    PHASE1_PROCESSOR_SPECS.map((s) => [s.queueName, s.concurrency]),
  );

  registerMediaProcessor(host, deps.mediaProcess);

  host.registerQueueProcessor(
    QUEUE_NAMES.MEDIA_GC,
    (payload, ctx) => processMediaGcJob(payload, { ...deps.mediaGc, logger: deps.mediaGc.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.MEDIA_GC) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.ALERTS_MATCH,
    (payload, ctx) => processAlertsMatchJob(payload, { ...deps.alertsMatch, logger: deps.alertsMatch.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.ALERTS_MATCH) ?? 4 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.ALERTS_DIGEST,
    (payload, ctx) => processAlertsDigestJob(payload, { ...deps.alertsDigest, logger: deps.alertsDigest.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.ALERTS_DIGEST) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.LISTING_EXPIRE,
    (payload, ctx) => processListingExpireJob(payload, { ...deps.listingExpire, logger: deps.listingExpire.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.LISTING_EXPIRE) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.NOTIFICATIONS_PUSH,
    (payload, ctx) => processNotificationsPushJob(payload, { ...deps.notificationsPush, logger: deps.notificationsPush.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.NOTIFICATIONS_PUSH) ?? 8 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.LISTING_RISK_SCAN,
    (payload, ctx) => processListingRiskScanJob(payload, { ...deps.listingRiskScan, logger: deps.listingRiskScan.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.LISTING_RISK_SCAN) ?? 4 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.MCP_AUDIT_ROLLUP,
    (payload, ctx) => processMcpAuditRollupJob(payload, { ...deps.mcpAuditRollup, logger: deps.mcpAuditRollup.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.MCP_AUDIT_ROLLUP) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.MEDIA_PURGE,
    (payload, ctx) => processDpdpPurgeJob(payload, { ...deps.dpdpPurge, logger: deps.dpdpPurge.logger ?? ctx.logger }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.MEDIA_PURGE) ?? 2 },
  );

  return PHASE1_PROCESSOR_SPECS.map((s) => s.queueName);
}

/**
 * Registers the photo pipeline (`media.process`) that moves uploads from `PROCESSING` to `READY`,
 * which publishing a listing depends on. When the last retry fails the photo is marked `FAILED`.
 */
export function registerMediaProcessor(host: WorkerHost, deps: MediaProcessDeps): void {
  const spec = PHASE1_PROCESSOR_SPECS.find((s) => s.queueName === QUEUE_NAMES.MEDIA_PROCESS);
  host.registerQueueProcessor(
    QUEUE_NAMES.MEDIA_PROCESS,
    async (payload, ctx) => {
      const logger = deps.logger ?? ctx.logger;
      try {
        const result = await processMediaJob(payload, { ...deps, logger }, ctx.trace);
        // BullMQ stores the result as JSON, which cannot hold the bigint `phash` (`phashHex` stays).
        return result.status === 'READY' ? { ...result, phash: undefined } : result;
      } catch (err) {
        const attempts = ctx.job?.opts?.attempts ?? 1;
        const attemptsMade = ctx.job?.attemptsMade ?? 0;
        if (attemptsMade + 1 >= attempts) {
          await deps.repo.markFailed?.(payload.mediaId).catch((markErr: unknown) => {
            logger.warn(
              { mediaId: payload.mediaId, err: markErr },
              'Could not mark media FAILED after exhausted retries',
            );
          });
        }
        throw err;
      }
    },
    { concurrency: spec?.concurrency ?? 4 },
  );
}

/** Canonical Phase 2 BullMQ processor registry specs (`00 §10`, `04 §5.2`). */
export interface Phase2ProcessorSpec {
  readonly queueName:
    | typeof QUEUE_NAMES.LISTING_EMBED
    | typeof QUEUE_NAMES.AI_LISTING_DRAFT
    | typeof QUEUE_NAMES.CHAT_RISK_SCAN
    | typeof QUEUE_NAMES.LISTING_PRICE_EVAL
    | typeof QUEUE_NAMES.INTEL_AGGREGATE
    | typeof QUEUE_NAMES.OFFER_EXPIRE
    | typeof QUEUE_NAMES.AGENT_ACTIONS_EXPIRE;
  readonly concurrency: number;
  readonly description: string;
}

export const PHASE2_PROCESSOR_SPECS: readonly Phase2ProcessorSpec[] = Object.freeze([
  { queueName: QUEUE_NAMES.LISTING_EMBED, concurrency: 4, description: '768-dim text & image pgvector embedding indexer' },
  { queueName: QUEUE_NAMES.AI_LISTING_DRAFT, concurrency: 2, description: 'Photo-assisted bilingual AI listing draft generator' },
  { queueName: QUEUE_NAMES.CHAT_RISK_SCAN, concurrency: 4, description: 'Async bilingual chat scam & velocity risk scanner' },
  { queueName: QUEUE_NAMES.LISTING_PRICE_EVAL, concurrency: 4, description: 'Fair-price IQR peer valuation evaluator' },
  { queueName: QUEUE_NAMES.INTEL_AGGREGATE, concurrency: 1, description: 'Nightly market segment & k-anonymous heatmap rollup' },
  { queueName: QUEUE_NAMES.OFFER_EXPIRE, concurrency: 1, description: 'Expired PENDING offer sweep & RT notifier' },
  { queueName: QUEUE_NAMES.AGENT_ACTIONS_EXPIRE, concurrency: 1, description: 'Expired PENDING HITL agent action sweep' },
]);

export interface Phase2ProcessorDeps {
  readonly listingEmbed: ListingEmbedDeps;
  readonly aiListingDraft: AiListingDraftDeps;
  readonly chatRiskScan: ChatRiskScanDeps;
  readonly listingPriceEval: ListingPriceEvalDeps;
  readonly intelAggregate: IntelAggregateDeps;
  readonly offerExpire: OfferExpireDeps;
  readonly agentActionsExpire: AgentActionsExpireDeps;
}

/**
 * Registers all 7 Phase 2 BullMQ processors on `host` with spec-defined concurrencies,
 * Zod payload validation, OTel child logger propagation, and 7-day DLQ retention.
 */
export function registerPhase2Processors(
  host: WorkerHost,
  deps: Phase2ProcessorDeps,
): readonly string[] {
  const concurrencyByQueue = new Map<string, number>(
    PHASE2_PROCESSOR_SPECS.map((s) => [s.queueName, s.concurrency]),
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.LISTING_EMBED,
    (payload, ctx) =>
      processListingEmbedJob(payload, {
        ...deps.listingEmbed,
        logger: deps.listingEmbed.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.LISTING_EMBED) ?? 4 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.AI_LISTING_DRAFT,
    (payload, ctx) =>
      processAiListingDraftJob(payload, {
        ...deps.aiListingDraft,
        logger: deps.aiListingDraft.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.AI_LISTING_DRAFT) ?? 2 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.CHAT_RISK_SCAN,
    (payload, ctx) =>
      processChatRiskScanJob(payload, {
        ...deps.chatRiskScan,
        logger: deps.chatRiskScan.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.CHAT_RISK_SCAN) ?? 4 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.LISTING_PRICE_EVAL,
    (payload, ctx) =>
      processListingPriceEvalJob(payload, {
        ...deps.listingPriceEval,
        logger: deps.listingPriceEval.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.LISTING_PRICE_EVAL) ?? 4 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.INTEL_AGGREGATE,
    (payload, ctx) =>
      processIntelAggregateJob(payload, {
        ...deps.intelAggregate,
        logger: deps.intelAggregate.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.INTEL_AGGREGATE) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.OFFER_EXPIRE,
    (payload, ctx) =>
      processOfferExpireJob(payload, {
        ...deps.offerExpire,
        logger: deps.offerExpire.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.OFFER_EXPIRE) ?? 1 },
  );

  host.registerQueueProcessor(
    QUEUE_NAMES.AGENT_ACTIONS_EXPIRE,
    (payload, ctx) =>
      processAgentActionsExpireJob(payload, {
        ...deps.agentActionsExpire,
        logger: deps.agentActionsExpire.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(QUEUE_NAMES.AGENT_ACTIONS_EXPIRE) ?? 1 },
  );

  return PHASE2_PROCESSOR_SPECS.map((s) => s.queueName);
}

/** Canonical Phase 3 BullMQ processor registry specs (`P3-WRK-01`). */
export interface Phase3ProcessorSpec {
  readonly queueName:
    | typeof VISIT_REMINDER_QUEUE_NAME
    | typeof AUTO_ANSWER_QA_QUEUE_NAME
    | typeof KYC_RETENTION_QUEUE_NAME;
  readonly concurrency: number;
  readonly description: string;
}

export const PHASE3_PROCESSOR_SPECS: readonly Phase3ProcessorSpec[] = Object.freeze([
  { queueName: VISIT_REMINDER_QUEUE_NAME, concurrency: 2, description: '-2h CONFIRMED visit reminder localized push dispatcher' },
  { queueName: AUTO_ANSWER_QA_QUEUE_NAME, concurrency: 4, description: 'Grounded listing-attribute seller Q&A auto-answer agent' },
  { queueName: KYC_RETENTION_QUEUE_NAME, concurrency: 1, description: 'DPDP KYC session retention & zero-raw-ID compliance sweep' },
]);

export interface Phase3ProcessorDeps {
  readonly visitReminder: VisitReminderDeps;
  readonly autoAnswerQa: AutoAnswerQaDeps;
  readonly kycRetention: KycRetentionDeps;
}

export type RawQueueRegistrarFn = (
  queueName: string,
  handler: (payload: unknown, ctx: { readonly logger: Logger }) => Promise<unknown>,
  opts: { readonly concurrency: number },
) => void;

export interface RawQueueRegistrarHostLike {
  registerRawQueueProcessor(
    queueName: string,
    handler: (payload: unknown, ctx: { readonly logger: Logger }) => Promise<unknown>,
    workerOptions?: { readonly concurrency?: number },
  ): unknown;
}

/** Registers all 3 Phase 3 BullMQ processors on `WorkerHost` or a custom queue registrar (`P3-WRK-01`). */
export function registerPhase3Processors(
  hostOrRegister: RawQueueRegistrarHostLike | RawQueueRegistrarFn,
  deps: Phase3ProcessorDeps,
): readonly string[] {
  const register: RawQueueRegistrarFn =
    typeof hostOrRegister === 'function'
      ? hostOrRegister
      : (queueName, handler, opts) => {
          hostOrRegister.registerRawQueueProcessor(queueName, handler, opts);
        };
  const concurrencyByQueue = new Map<string, number>(
    PHASE3_PROCESSOR_SPECS.map((s) => [s.queueName, s.concurrency]),
  );

  register(
    VISIT_REMINDER_QUEUE_NAME,
    (payload, ctx) =>
      processVisitReminderJob(VisitReminderJobPayloadSchema.parse(payload ?? {}), {
        ...deps.visitReminder,
        logger: deps.visitReminder.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(VISIT_REMINDER_QUEUE_NAME) ?? 2 },
  );
  register(
    AUTO_ANSWER_QA_QUEUE_NAME,
    (payload, ctx) =>
      processAutoAnswerQaJob(AutoAnswerQaJobPayloadSchema.parse(payload), {
        ...deps.autoAnswerQa,
        logger: deps.autoAnswerQa.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(AUTO_ANSWER_QA_QUEUE_NAME) ?? 4 },
  );
  register(
    KYC_RETENTION_QUEUE_NAME,
    (payload, ctx) =>
      processKycRetentionJob(KycRetentionJobPayloadSchema.parse(payload ?? {}), {
        ...deps.kycRetention,
        logger: deps.kycRetention.logger ?? ctx.logger,
      }),
    { concurrency: concurrencyByQueue.get(KYC_RETENTION_QUEUE_NAME) ?? 1 },
  );
  return PHASE3_PROCESSOR_SPECS.map((s) => s.queueName);
}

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

  /**
   * Creates and registers a live BullMQ `Worker` for custom/Phase 3 queue names whose
   * Zod payload validation runs inside the processor handler (`visit.reminder`,
   * `qa.auto_answer`, `kyc.retention`), preserving Upstash Redis settings, 7-day DLQ
   * telemetry, OTel child logger propagation, and 25-second `SIGTERM` drain.
   */
  public registerRawQueueProcessor<TPayload = unknown, TResult = unknown>(
    queueName: string,
    handler: (
      payload: TPayload,
      ctx: {
        readonly queueName: string;
        readonly job: Job<TPayload>;
        readonly logger: Logger;
        readonly trace: WorkerJobTraceContext;
      },
    ) => Promise<TResult>,
    workerOptions?: Omit<WorkerOptions, 'connection' | 'removeOnComplete' | 'removeOnFail'> & {
      readonly removeOnComplete?: WorkerOptions['removeOnComplete'];
      readonly removeOnFail?: WorkerOptions['removeOnFail'];
    },
  ): Worker<TPayload, TResult> {
    const trimmedQueue = queueName.trim();
    if (trimmedQueue.length === 0) {
      throw new Error('Queue name must be non-empty');
    }
    if (!this.redisUrl) {
      throw new Error(
        `WorkerHost requires options.redisUrl to instantiate BullMQ Worker for "${trimmedQueue}"`,
      );
    }

    const connection = buildWorkerRedisOptions(this.redisUrl, {
      connectionName: `sellox-worker:${trimmedQueue}`,
      lazyConnect: false,
    }) as unknown as ConnectionOptions;

    const processor: Processor<TPayload, TResult> = async (job) => {
      const { logger: jobLogger, trace } = createJobLogger(this.logger, job, trimmedQueue);
      const startedAt = Date.now();

      jobLogger.info('Starting BullMQ job execution');
      const result = await handler(job.data, {
        queueName: trimmedQueue,
        job,
        logger: jobLogger,
        trace,
      });
      jobLogger.info({ durationMs: Date.now() - startedAt }, 'Completed BullMQ job execution');
      return result;
    };

    const bullWorker = new Worker<TPayload, TResult>(trimmedQueue, processor, {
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

    this.registerWorker(trimmedQueue, bullWorker);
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
  readonly healthServer?: WorkerHealthServerInstance;
}

/**
 * Bootstraps the `sellox-workers` runtime (`parseEnv(rawEnv, 'workers')`), S3 adapter,
 * Redis Socket.IO `/rt` emitter, and `WorkerHost` with `25s` `SIGTERM`/`SIGINT` drain.
 */
export function bootstrapWorkerRuntime(
  rawEnv: NodeJS.ProcessEnv = process.env,
  options: { readonly onCleanup?: () => Promise<void> } = {},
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
      await healthServer.close();
      try {
        await emitterRedis.quit();
      } catch {
        emitterRedis.disconnect();
      }
      await options.onCleanup?.();
    },
  });

  const healthServer = createWorkerHealthServer({
    serviceName: 'sellox-workers',
    isDraining: () => host.isDraining,
    getRegisteredQueues: () => host.listRegisteredQueues(),
    checks: {
      redis: async () => {
        const pong = await emitterRedis.ping();
        if (pong !== 'PONG') {
          throw new Error(`Unexpected Redis PING response: ${pong}`);
        }
      },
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
    healthServer,
  };
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  fileURLToPath(import.meta.url) === process.argv[1];

/**
 * Production entrypoint: bootstraps the runtime, builds Prisma/Redis/S3/FCM/Intelligence
 * repositories & downstream BullMQ producers, registers all 19 Phase 1–3 queue consumers,
 * and idempotently registers singleton BullMQ cron schedulers.
 */
export function startWorkers(rawEnv: NodeJS.ProcessEnv = process.env): BootstrappedWorkerRuntime {
  const state: { workerDeps?: ProductionWorkerDepsBundle } = {};
  const runtime = bootstrapWorkerRuntime(rawEnv, {
    onCleanup: async () => {
      await state.workerDeps?.close();
      await disconnectDb();
    },
  });

  const workerDeps = buildProductionWorkerDeps({
    env: runtime.env,
    s3: runtime.s3,
    prisma: getPrismaClient(),
    socketEmitter: runtime.socketEmitter,
    emitterRedis: runtime.emitterRedis,
    logger: runtime.logger,
  });
  state.workerDeps = workerDeps;

  registerPhase1Processors(runtime.host, workerDeps.phase1);
  registerPhase2Processors(runtime.host, workerDeps.phase2);
  registerPhase3Processors(runtime.host, workerDeps.phase3);

  void workerDeps
    .registerCronSchedulers()
    .then((schedulers) => {
      runtime.logger.info(
        {
          schedulerCount: schedulers.length,
          schedulers: schedulers.map((s) => s.schedulerId),
        },
        'Registered singleton BullMQ cron schedulers',
      );
    })
    .catch((err: unknown) => {
      runtime.logger.warn(
        { err },
        'Failed to register singleton BullMQ cron schedulers during startup; workers remain active',
      );
    });

  runtime.logger.info(
    {
      queueCount: runtime.host.listRegisteredQueues().length,
      queues: runtime.host.listRegisteredQueues(),
    },
    'sellox-workers consuming all 19 Phase 1-3 queues',
  );
  return runtime;
}

if (isMainModule) {
  startWorkers();
}
