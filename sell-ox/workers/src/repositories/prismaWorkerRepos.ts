import crypto from 'node:crypto';
import { type Logger, MEDIA_LIMITS, type WorkersEnv } from '@sellox/config';
import {
  type ListingRiskScanJobPayload,
  type NotificationPushJobPayload,
  QUEUE_NAMES,
} from '@sellox/contracts/core';
import { type PrismaClient, getPrismaClient } from '@sellox/db';
import {
  type IntelligenceProvider,
  createIntelligenceProvider,
} from '@sellox/intelligence';
import { type ConnectionOptions, type JobsOptions, Queue } from 'bullmq';
import type {
  Phase1ProcessorDeps,
  Phase2ProcessorDeps,
  Phase3ProcessorDeps,
} from '../index.js';
import { type FcmTransport, createFcmTransport } from '../lib/fcmTransport.js';
import { type WorkerRedisClientLike, buildWorkerRedisOptions } from '../lib/redis.js';
import type { WorkerS3Adapter } from '../lib/s3.js';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';
import { KYC_RETENTION_QUEUE_NAME } from '../processors/kycRetention.js';
import { VISIT_REMINDER_QUEUE_NAME } from '../processors/visitReminder.js';
import {
  type RegisteredSchedulerSummary,
  registerAllPhase1Schedulers,
  registerAllPhase2Schedulers,
  registerAllPhase3Schedulers,
  registerIntelScheduler,
} from '../schedulers/index.js';
import {
  createProductionAlertsDigestRepository,
  createProductionAlertsMatchRepository,
  createProductionDpdpPurgeHelpers,
  createProductionListingExpireRepository,
  createProductionListingRiskScanRepository,
  createProductionMcpAuditRollupRepository,
  createProductionMediaRepositories,
  createProductionNotificationsPushRepository,
} from './phase1Repos.js';
import {
  createProductionAgentActionsExpireRepository,
  createProductionAiListingDraftRepository,
  createProductionAutoAnswerQaRepository,
  createProductionChatRiskScanRepository,
  createProductionIntelAggregateRepository,
  createProductionKycRetentionRepository,
  createProductionListingEmbedRepository,
  createProductionListingPriceEvalRepository,
  createProductionOfferExpireRepository,
  createProductionVisitReminderRepository,
} from './phase2And3Repos.js';

export * from './phase1Repos.js';
export * from './phase2And3Repos.js';

const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FCM_MESSAGING_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

const PRODUCER_DEFAULT_JOB_OPTIONS: Readonly<JobsOptions> = Object.freeze({
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2_000,
  },
  removeOnComplete: {
    age: 86_400,
    count: 1_000,
  },
  removeOnFail: {
    age: 7 * 86_400,
    count: 5_000,
  },
});

/**
 * Minimal structural BullMQ `Queue` contract for downstream job enqueues and singleton cron schedulers.
 */
export interface WorkerProducerQueueLike {
  readonly name: string;
  add(name: string, data: unknown, opts?: JobsOptions): Promise<unknown>;
  upsertJobScheduler(
    schedulerId: string,
    repeat: { readonly pattern: string; readonly tz?: string },
    template: {
      readonly name: string;
      readonly data: unknown;
      readonly opts?: unknown;
    },
  ): Promise<unknown>;
  close(): Promise<void>;
}

export type WorkerProducerQueueFactory = (queueName: string) => WorkerProducerQueueLike;

/**
 * Zero-dependency RS256 Google Service Account OAuth2 access-token minting helper for FCM HTTP v1.
 * Caches bearer tokens in memory until 60 seconds before expiry.
 */
export function createGoogleServiceAccountTokenProvider(options: {
  readonly clientEmail: string;
  readonly privateKey: string;
  readonly fetchImpl?: typeof fetch;
  readonly now?: () => number;
}): () => Promise<string> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const nowFn = options.now ?? (() => Date.now());
  let cached: { readonly token: string; readonly expiresAtMs: number } | null = null;

  return async (): Promise<string> => {
    const nowMs = nowFn();
    if (cached && cached.expiresAtMs - 60_000 > nowMs) {
      return cached.token;
    }

    const nowSec = Math.floor(nowMs / 1000);
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString(
      'base64url',
    );
    const claimsB64 = Buffer.from(
      JSON.stringify({
        iss: options.clientEmail,
        scope: FCM_MESSAGING_SCOPE,
        aud: GOOGLE_OAUTH_TOKEN_URL,
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    ).toString('base64url');

    const signingInput = `${headerB64}.${claimsB64}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signingInput);
    const signatureB64 = signer.sign(options.privateKey, 'base64url');
    const assertion = `${signingInput}.${signatureB64}`;

    const body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    });

    const resp = await fetchFn(GOOGLE_OAUTH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`FCM OAuth2 token exchange failed (${resp.status}): ${errText.slice(0, 200)}`);
    }

    const json = (await resp.json()) as {
      access_token?: string;
      expires_in?: number;
    };

    if (!json.access_token) {
      throw new Error('FCM OAuth2 token exchange returned empty access_token');
    }

    const ttlSec = typeof json.expires_in === 'number' && json.expires_in > 60 ? json.expires_in : 3600;
    cached = {
      token: json.access_token,
      expiresAtMs: nowMs + ttlSec * 1000,
    };
    return json.access_token;
  };
}

/**
 * Resolves the production `FcmTransport` from `WorkersEnv`, honoring `FCM_MODE=mock|fcm`
 * and failing closed under `NODE_ENV=production` if `FCM_MODE=fcm` lacks credentials.
 */
export function resolveWorkerFcmTransport(
  env: Pick<
    WorkersEnv,
    'NODE_ENV' | 'FCM_MODE' | 'FCM_PROJECT_ID' | 'FCM_CLIENT_EMAIL' | 'FCM_PRIVATE_KEY'
  >,
  options: {
    readonly logger?: Logger;
    readonly fetchImpl?: typeof fetch;
    readonly getAccessToken?: () => Promise<string>;
  } = {},
): FcmTransport {
  if (env.FCM_MODE === 'mock') {
    return createFcmTransport({ mode: 'mock' });
  }

  const projectId = env.FCM_PROJECT_ID;
  const getAccessToken =
    options.getAccessToken ??
    (env.FCM_CLIENT_EMAIL && env.FCM_PRIVATE_KEY
      ? createGoogleServiceAccountTokenProvider({
          clientEmail: env.FCM_CLIENT_EMAIL,
          privateKey: env.FCM_PRIVATE_KEY,
          ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
        })
      : undefined);

  if (!projectId || !getAccessToken) {
    if (env.NODE_ENV === 'production') {
      throw new Error(
        'FCM_PROJECT_ID, FCM_CLIENT_EMAIL, and FCM_PRIVATE_KEY are required in production when FCM_MODE="fcm"',
      );
    }
    options.logger?.warn(
      'FCM_MODE="fcm" configured without service-account credentials in non-production; falling back to mock FCM sink',
    );
    return createFcmTransport({ mode: 'mock' });
  }

  return createFcmTransport({
    mode: 'fcm',
    projectId,
    getAccessToken,
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  });
}

function createBullMqProducerQueueFactory(redisUrl: string): WorkerProducerQueueFactory {
  return (queueName: string): WorkerProducerQueueLike => {
    const connection = buildWorkerRedisOptions(redisUrl, {
      connectionName: `sellox-producer:${queueName}`,
      lazyConnect: true,
    }) as unknown as ConnectionOptions;

    return new Queue(queueName, {
      connection,
      defaultJobOptions: PRODUCER_DEFAULT_JOB_OPTIONS,
    }) as unknown as WorkerProducerQueueLike;
  };
}

export interface BuildProductionWorkerDepsOptions {
  readonly env: WorkersEnv;
  readonly s3: WorkerS3Adapter;
  readonly prisma?: PrismaClient;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly emitterRedis?: WorkerRedisClientLike;
  readonly logger?: Logger;
  readonly fcm?: FcmTransport;
  readonly intelligence?: IntelligenceProvider;
  readonly queueFactory?: WorkerProducerQueueFactory;
}

export interface ProductionWorkerDepsBundle {
  readonly phase1: Phase1ProcessorDeps;
  readonly phase2: Phase2ProcessorDeps;
  readonly phase3: Phase3ProcessorDeps;
  readonly fcm: FcmTransport;
  readonly intelligence: IntelligenceProvider;
  getProducerQueue(queueName: string): WorkerProducerQueueLike;
  registerCronSchedulers(now?: () => Date): Promise<readonly RegisteredSchedulerSummary[]>;
  close(): Promise<void>;
}

/**
 * Wires all 19 Phase 1–3 BullMQ queue processor dependency bundles backed by Prisma (`@sellox/db`),
 * S3/R2 (`WorkerS3Adapter`), Redis/Socket.IO (`/rt` `RealtimeSocketEmitter`), `FcmTransport`,
 * `IntelligenceProvider` (`GeminiIntelligenceProvider` / `MockIntelligenceProvider`), and downstream
 * BullMQ `Queue` producers closed cleanly during worker shutdown.
 */
export function buildProductionWorkerDeps(
  options: BuildProductionWorkerDepsOptions,
): ProductionWorkerDepsBundle {
  const prisma = options.prisma ?? getPrismaClient();
  const logger = options.logger;
  const socketEmitter = options.socketEmitter;
  const redis = options.emitterRedis;

  const fcm =
    options.fcm ??
    resolveWorkerFcmTransport(options.env, {
      ...(logger ? { logger } : {}),
    });

  const intelligence = options.intelligence ?? createIntelligenceProvider(options.env);

  const makeQueue =
    options.queueFactory ?? createBullMqProducerQueueFactory(options.env.REDIS_URL);
  const openedQueues = new Map<string, WorkerProducerQueueLike>();
  let isClosed = false;

  const getProducerQueue = (queueName: string): WorkerProducerQueueLike => {
    if (isClosed) {
      throw new Error(`Cannot acquire BullMQ producer queue "${queueName}" after close()`);
    }
    let queue = openedQueues.get(queueName);
    if (!queue) {
      queue = makeQueue(queueName);
      openedQueues.set(queueName, queue);
    }
    return queue;
  };

  const enqueuePush = async (payload: NotificationPushJobPayload): Promise<void> => {
    const queue = getProducerQueue(QUEUE_NAMES.NOTIFICATIONS_PUSH);
    await queue.add(QUEUE_NAMES.NOTIFICATIONS_PUSH, payload, PRODUCER_DEFAULT_JOB_OPTIONS);
  };

  const deferPush = async (
    payload: NotificationPushJobPayload,
    deliverAt: Date,
  ): Promise<void> => {
    const queue = getProducerQueue(QUEUE_NAMES.NOTIFICATIONS_PUSH);
    const delayMs = Math.max(1_000, deliverAt.getTime() - Date.now());
    await queue.add(QUEUE_NAMES.NOTIFICATIONS_PUSH, payload, {
      ...PRODUCER_DEFAULT_JOB_OPTIONS,
      delay: delayMs,
      jobId: `push_defer_${payload.notificationId}_${deliverAt.getTime()}`,
    });
  };

  const enqueueRiskScan = async (
    payload: ListingRiskScanJobPayload & {
      readonly _otel?: { readonly traceparent: string; readonly requestId: string };
    },
  ): Promise<void> => {
    const queue = getProducerQueue(QUEUE_NAMES.LISTING_RISK_SCAN);
    await queue.add(QUEUE_NAMES.LISTING_RISK_SCAN, payload, PRODUCER_DEFAULT_JOB_OPTIONS);
  };

  const fetchImageBytes = async (objectKey: string): Promise<Uint8Array | null> => {
    try {
      const obj = await options.s3.getObjectBuffer(objectKey, {
        maxBytes: MEDIA_LIMITS.MAX_IMAGE_BYTES,
      });
      return obj.buffer;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
        ?.httpStatusCode;
      if (name === 'NoSuchKey' || status === 404) {
        logger?.warn({ objectKey }, 'Image object not found in S3 during worker fetch');
        return null;
      }
      throw err;
    }
  };

  const mediaRepos = createProductionMediaRepositories(prisma);
  const dpdpPurgeHelpers = createProductionDpdpPurgeHelpers(prisma);

  const phase1: Phase1ProcessorDeps = {
    mediaProcess: {
      s3: options.s3,
      repo: mediaRepos.mediaProcess,
      enqueueRiskScan,
      ...(logger ? { logger } : {}),
    },
    mediaGc: {
      s3: options.s3,
      repo: mediaRepos.mediaGc,
      ...(logger ? { logger } : {}),
    },
    alertsMatch: {
      repo: createProductionAlertsMatchRepository(prisma),
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    alertsDigest: {
      repo: createProductionAlertsDigestRepository(prisma),
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    listingExpire: {
      repo: createProductionListingExpireRepository(prisma, redis),
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    notificationsPush: {
      repo: createProductionNotificationsPushRepository(prisma),
      fcm,
      enforceQuietHours: true,
      deferPush,
      ...(logger ? { logger } : {}),
    },
    listingRiskScan: {
      repo: createProductionListingRiskScanRepository(prisma),
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    mcpAuditRollup: {
      repo: createProductionMcpAuditRollupRepository(prisma),
      ...(logger ? { logger } : {}),
    },
    dpdpPurge: {
      s3: options.s3,
      ...(redis ? { redis } : {}),
      ...dpdpPurgeHelpers,
      ...(logger ? { logger } : {}),
    },
  };

  const phase2: Phase2ProcessorDeps = {
    listingEmbed: {
      repo: createProductionListingEmbedRepository(prisma),
      intelligence,
      fetchImageBytes,
      ...(logger ? { logger } : {}),
    },
    aiListingDraft: {
      repo: createProductionAiListingDraftRepository(prisma),
      intelligence,
      fetchImageBytes,
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    chatRiskScan: {
      repo: createProductionChatRiskScanRepository(prisma),
      intelligence,
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    listingPriceEval: {
      repo: createProductionListingPriceEvalRepository(prisma),
      db: prisma,
      ...(logger ? { logger } : {}),
    },
    intelAggregate: {
      repo: createProductionIntelAggregateRepository(prisma),
      db: prisma,
      ...(redis ? { redis } : {}),
      ...(logger ? { logger } : {}),
    },
    offerExpire: {
      repo: createProductionOfferExpireRepository(prisma),
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    agentActionsExpire: {
      repo: createProductionAgentActionsExpireRepository(prisma),
      ...(logger ? { logger } : {}),
    },
  };

  const phase3: Phase3ProcessorDeps = {
    visitReminder: {
      repo: createProductionVisitReminderRepository(prisma),
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    autoAnswerQa: {
      repo: createProductionAutoAnswerQaRepository(prisma),
      enqueuePush,
      ...(socketEmitter ? { socketEmitter } : {}),
      ...(logger ? { logger } : {}),
    },
    kycRetention: {
      repo: createProductionKycRetentionRepository(prisma),
      ...(redis ? { redis } : {}),
      ...(logger ? { logger } : {}),
    },
  };

  const registerCronSchedulers = async (
    now?: () => Date,
  ): Promise<readonly RegisteredSchedulerSummary[]> => {
    const sharedOpts = now ? { now } : {};
    const [p1, intel, p2, p3] = await Promise.all([
      registerAllPhase1Schedulers(
        {
          [QUEUE_NAMES.MEDIA_GC]: getProducerQueue(QUEUE_NAMES.MEDIA_GC),
          [QUEUE_NAMES.LISTING_EXPIRE]: getProducerQueue(QUEUE_NAMES.LISTING_EXPIRE),
          [QUEUE_NAMES.ALERTS_DIGEST]: getProducerQueue(QUEUE_NAMES.ALERTS_DIGEST),
          [QUEUE_NAMES.MCP_AUDIT_ROLLUP]: getProducerQueue(QUEUE_NAMES.MCP_AUDIT_ROLLUP),
        },
        sharedOpts,
      ),
      registerIntelScheduler(getProducerQueue(QUEUE_NAMES.INTEL_AGGREGATE), sharedOpts),
      registerAllPhase2Schedulers(
        {
          [QUEUE_NAMES.OFFER_EXPIRE]: getProducerQueue(QUEUE_NAMES.OFFER_EXPIRE),
          [QUEUE_NAMES.AGENT_ACTIONS_EXPIRE]: getProducerQueue(QUEUE_NAMES.AGENT_ACTIONS_EXPIRE),
          [QUEUE_NAMES.ALERTS_DIGEST]: getProducerQueue(QUEUE_NAMES.ALERTS_DIGEST),
        },
        sharedOpts,
      ),
      registerAllPhase3Schedulers(
        {
          [VISIT_REMINDER_QUEUE_NAME]: getProducerQueue(VISIT_REMINDER_QUEUE_NAME),
          [KYC_RETENTION_QUEUE_NAME]: getProducerQueue(KYC_RETENTION_QUEUE_NAME),
        },
        sharedOpts,
      ),
    ]);

    return [...p1, intel, ...p2, ...p3];
  };

  const close = async (): Promise<void> => {
    isClosed = true;
    const queues = [...openedQueues.values()];
    openedQueues.clear();
    await Promise.allSettled(queues.map((q) => q.close()));
  };

  return {
    phase1,
    phase2,
    phase3,
    fcm,
    intelligence,
    getProducerQueue,
    registerCronSchedulers,
    close,
  };
}
