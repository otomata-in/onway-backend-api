import {
  QUEUE_NAMES,
  QUEUE_NAME_VALUES,
  type QueueName,
  QueueNameSchema,
  type QueuePayloadMap,
  parseQueueJobPayload,
} from '@sellox/contracts/core';
import { type ConnectionOptions, type JobsOptions, Queue } from 'bullmq';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/** Canonical Phase 1 BullMQ queues exposed on `app.queues` (`P1-API-11`, `00 §10`, `04 §5.2`). */
export const PHASE1_QUEUE_NAMES = [
  QUEUE_NAMES.MEDIA_PROCESS,
  QUEUE_NAMES.LISTING_RISK_SCAN,
  QUEUE_NAMES.ALERTS_MATCH,
  QUEUE_NAMES.NOTIFICATIONS_PUSH,
  QUEUE_NAMES.MEDIA_GC,
  QUEUE_NAMES.LISTING_EXPIRE,
  QUEUE_NAMES.ALERTS_DIGEST,
  QUEUE_NAMES.MCP_AUDIT_ROLLUP,
  QUEUE_NAMES.MEDIA_PURGE,
] as const;

export type Phase1QueueName = (typeof PHASE1_QUEUE_NAMES)[number];

export interface EnqueuedJobRecord<TName extends QueueName = QueueName> {
  readonly id: string | undefined;
  readonly queue: TName;
  readonly name: string;
  readonly data: QueuePayloadMap[TName];
  readonly opts?: JobsOptions;
}

export interface QueueProducer<TName extends QueueName = QueueName> {
  readonly name: TName;
  add(
    jobName: string,
    data: QueuePayloadMap[TName],
    opts?: JobsOptions,
  ): Promise<EnqueuedJobRecord<TName>>;
  close(): Promise<void>;
}

export type QueueLookupMap = {
  readonly [K in QueueName]: QueueProducer<K>;
};

export interface QueueRegistry extends QueueLookupMap {
  get<TName extends QueueName>(name: TName): QueueProducer<TName>;
  enqueue<TName extends QueueName>(
    name: TName,
    data: QueuePayloadMap[TName],
    opts?: JobsOptions & { readonly jobName?: string },
  ): Promise<EnqueuedJobRecord<TName>>;
  listInitialized(): readonly QueueName[];
  closeAll(): Promise<void>;
}

declare module 'fastify' {
  interface FastifyInstance {
    queues: QueueRegistry;
  }
}

function parseBullMqConnection(redisUrl: string): ConnectionOptions {
  const parsed = new URL(redisUrl);
  const isTls = parsed.protocol === 'rediss:';
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : 6379;
  const dbPath = parsed.pathname.replace(/^\/+/, '');
  const db = dbPath && /^\d+$/.test(dbPath) ? Number.parseInt(dbPath, 10) : 0;

  return {
    host: parsed.hostname || '127.0.0.1',
    port,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    db,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
    ...(isTls ? { tls: {} } : {}),
  };
}

function attachQueueGetters(base: {
  get<TName extends QueueName>(name: TName): QueueProducer<TName>;
  enqueue<TName extends QueueName>(
    name: TName,
    data: QueuePayloadMap[TName],
    opts?: JobsOptions & { readonly jobName?: string },
  ): Promise<EnqueuedJobRecord<TName>>;
  listInitialized(): readonly QueueName[];
  closeAll(): Promise<void>;
}): QueueRegistry {
  const descriptors: PropertyDescriptorMap = {};
  for (const queueName of QUEUE_NAME_VALUES) {
    descriptors[queueName] = {
      enumerable: true,
      configurable: false,
      get() {
        return base.get(queueName);
      },
    };
  }
  return Object.defineProperties(base, descriptors) as QueueRegistry;
}

export interface InMemoryQueueRegistry extends QueueRegistry {
  getJobs<TName extends QueueName>(name: TName): readonly EnqueuedJobRecord<TName>[];
  clear(): void;
}

export function createInMemoryQueueRegistry(): InMemoryQueueRegistry {
  const jobsByQueue = new Map<QueueName, EnqueuedJobRecord[]>();
  const producers = new Map<QueueName, QueueProducer>();
  let jobCounter = 0;

  const getProducer = <TName extends QueueName>(name: TName): QueueProducer<TName> => {
    const validatedName = QueueNameSchema.parse(name) as TName;
    const existing = producers.get(validatedName);
    if (existing) {
      return existing as unknown as QueueProducer<TName>;
    }

    const producer: QueueProducer<TName> = {
      name: validatedName,
      async add(
        jobName: string,
        data: QueuePayloadMap[TName],
        opts?: JobsOptions,
      ): Promise<EnqueuedJobRecord<TName>> {
        const validatedData = parseQueueJobPayload(validatedName, data);
        jobCounter += 1;
        const id = opts?.jobId ? String(opts.jobId) : `mem-job-${jobCounter}`;
        const record: EnqueuedJobRecord<TName> = {
          id,
          queue: validatedName,
          name: jobName,
          data: validatedData,
          ...(opts !== undefined ? { opts } : {}),
        };
        const list = jobsByQueue.get(validatedName) ?? [];
        list.push(record as unknown as EnqueuedJobRecord);
        jobsByQueue.set(validatedName, list);
        return record;
      },
      async close(): Promise<void> {
        // No-op in memory
      },
    };

    producers.set(validatedName, producer as unknown as QueueProducer);
    return producer;
  };

  const base = {
    get: getProducer,
    async enqueue<TName extends QueueName>(
      name: TName,
      data: QueuePayloadMap[TName],
      opts?: JobsOptions & { readonly jobName?: string },
    ): Promise<EnqueuedJobRecord<TName>> {
      const { jobName, ...jobOpts } = opts ?? {};
      return getProducer(name).add(jobName ?? name, data, jobOpts);
    },
    listInitialized(): readonly QueueName[] {
      return Array.from(producers.keys());
    },
    async closeAll(): Promise<void> {
      producers.clear();
    },
    getJobs<TName extends QueueName>(name: TName): readonly EnqueuedJobRecord<TName>[] {
      return (jobsByQueue.get(name) ?? []) as unknown as readonly EnqueuedJobRecord<TName>[];
    },
    clear(): void {
      jobsByQueue.clear();
    },
  };

  return attachQueueGetters(base) as InMemoryQueueRegistry;
}

export function createBullMqQueueRegistry(options: {
  readonly redisUrl: string;
  readonly defaultJobOptions?: JobsOptions;
}): QueueRegistry {
  const connection = parseBullMqConnection(options.redisUrl);
  const queues = new Map<QueueName, Queue>();
  const producers = new Map<QueueName, QueueProducer>();

  const defaultJobOptions: JobsOptions = {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 86_400,
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 86_400,
      count: 5000,
    },
    ...options.defaultJobOptions,
  };

  const getProducer = <TName extends QueueName>(name: TName): QueueProducer<TName> => {
    const validatedName = QueueNameSchema.parse(name) as TName;
    const existingProducer = producers.get(validatedName);
    if (existingProducer) {
      return existingProducer as unknown as QueueProducer<TName>;
    }

    const bullQueue = new Queue(validatedName, {
      connection,
      defaultJobOptions,
    });
    queues.set(validatedName, bullQueue);

    const producer: QueueProducer<TName> = {
      name: validatedName,
      async add(
        jobName: string,
        data: QueuePayloadMap[TName],
        opts?: JobsOptions,
      ): Promise<EnqueuedJobRecord<TName>> {
        const validatedData = parseQueueJobPayload(validatedName, data);
        const job = await bullQueue.add(jobName, validatedData, opts);
        return {
          id: job.id,
          queue: validatedName,
          name: jobName,
          data: validatedData,
          ...(opts !== undefined ? { opts } : {}),
        };
      },
      async close(): Promise<void> {
        await bullQueue.close();
      },
    };

    producers.set(validatedName, producer as unknown as QueueProducer);
    return producer;
  };

  const base = {
    get: getProducer,
    async enqueue<TName extends QueueName>(
      name: TName,
      data: QueuePayloadMap[TName],
      opts?: JobsOptions & { readonly jobName?: string },
    ): Promise<EnqueuedJobRecord<TName>> {
      const { jobName, ...jobOpts } = opts ?? {};
      return getProducer(name).add(jobName ?? name, data, jobOpts);
    },
    listInitialized(): readonly QueueName[] {
      return Array.from(queues.keys());
    },
    async closeAll(): Promise<void> {
      const activeQueues = Array.from(queues.values());
      queues.clear();
      producers.clear();
      await Promise.allSettled(activeQueues.map((q) => q.close()));
    },
  };

  return attachQueueGetters(base);
}

export interface QueuesPluginOptions {
  readonly queues?: QueueRegistry;
  readonly redisUrl?: string;
  readonly defaultJobOptions?: JobsOptions;
}

const queuesPlugin = fp<QueuesPluginOptions>(
  async (app: FastifyInstance, opts: QueuesPluginOptions): Promise<void> => {
    const registry =
      opts.queues ??
      (opts.redisUrl
        ? createBullMqQueueRegistry({
            redisUrl: opts.redisUrl,
            ...(opts.defaultJobOptions !== undefined
              ? { defaultJobOptions: opts.defaultJobOptions }
              : {}),
          })
        : createInMemoryQueueRegistry());

    app.decorate('queues', registry);

    app.addHook('onClose', async () => {
      await registry.closeAll();
    });
  },
  {
    name: 'sellox-queues',
  },
);

export default queuesPlugin;
