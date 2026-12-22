import { Redis, type RedisOptions } from 'ioredis';

/**
 * Minimal Redis client contract required by BullMQ helpers, health checks,
 * and `@socket.io/redis-emitter` (`publish`).
 */
export interface WorkerRedisClientLike {
  readonly options: Readonly<RedisOptions>;
  ping(): Promise<string>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: (string | number)[]): Promise<'OK' | null>;
  del(...keys: string[]): Promise<number>;
  publish(channel: string, message: string | Buffer): Promise<number>;
  duplicate(overrideOptions?: Partial<RedisOptions>): WorkerRedisClientLike;
  quit(): Promise<'OK' | string>;
  disconnect(): void;
}

export interface CreateWorkerRedisOptions {
  readonly redisUrl?: string;
  readonly client?: WorkerRedisClientLike;
  readonly connectionName?: string;
  readonly lazyConnect?: boolean;
  readonly redisOptions?: Omit<RedisOptions, 'maxRetriesPerRequest' | 'enableReadyCheck'>;
}

/**
 * Builds Upstash & BullMQ-compliant `ioredis` connection options (`04 §5.1`, `13 §5.4`).
 *
 * Non-negotiable BullMQ & Upstash TLS invariants:
 * - `maxRetriesPerRequest` MUST be `null` so blocking commands (`BZPOPMIN` / `BRPOPLPUSH`)
 *   never throw `MaxRetriesPerRequestError` during idle queue polling.
 * - `enableReadyCheck` MUST be `false` for serverless/Upstash Redis compatibility.
 * - `rediss://` URLs automatically enable TLS.
 */
export function buildWorkerRedisOptions(
  redisUrl: string,
  overrides?: Partial<RedisOptions> & {
    readonly connectionName?: string;
    readonly lazyConnect?: boolean;
  },
): RedisOptions {
  const parsed = new URL(redisUrl);
  if (parsed.protocol !== 'redis:' && parsed.protocol !== 'rediss:') {
    throw new Error(`Unsupported Redis URL protocol "${parsed.protocol}"; expected redis:// or rediss://`);
  }

  const isTls = parsed.protocol === 'rediss:';
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : 6379;
  const dbSegment = parsed.pathname.replace(/^\/+/, '');
  const db = dbSegment.length > 0 && /^\d+$/.test(dbSegment) ? Number.parseInt(dbSegment, 10) : 0;

  const {
    maxRetriesPerRequest: _ignoredMaxRetries,
    enableReadyCheck: _ignoredReadyCheck,
    connectionName,
    lazyConnect,
    ...safeOverrides
  } = overrides ?? {};

  return {
    host: parsed.hostname || '127.0.0.1',
    port,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    db,
    lazyConnect: lazyConnect ?? true,
    ...(connectionName ? { connectionName } : {}),
    retryStrategy(times: number): number {
      return Math.min(250 * 2 ** Math.min(times, 6), 15_000);
    },
    ...(isTls ? { tls: {} } : {}),
    ...safeOverrides,
    // Enforced unconditionally last so caller overrides can never violate BullMQ invariants
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}

export interface PublishedRedisMessage {
  readonly channel: string;
  readonly message: string | Buffer;
}

export interface InMemoryWorkerRedis extends WorkerRedisClientLike {
  readonly publishedMessages: readonly PublishedRedisMessage[];
  readonly isClosed: boolean;
  clear(): void;
}

/**
 * Deterministic in-memory `WorkerRedisClientLike` double for unit tests.
 * Enforces the same `maxRetriesPerRequest: null` and `enableReadyCheck: false` options
 * and records pub/sub `publish` packets emitted by `@socket.io/redis-emitter`.
 */
export function createInMemoryWorkerRedis(
  redisUrl = 'redis://127.0.0.1:6380',
  overrides?: Partial<RedisOptions>,
): InMemoryWorkerRedis {
  const resolvedOptions = Object.freeze(buildWorkerRedisOptions(redisUrl, overrides));
  const kv = new Map<string, { value: string; expiresAtMs: number | null }>();
  const published: PublishedRedisMessage[] = [];
  let closed = false;

  const getActive = (key: string): string | null => {
    const entry = kv.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAtMs !== null && entry.expiresAtMs <= Date.now()) {
      kv.delete(key);
      return null;
    }
    return entry.value;
  };

  const client: InMemoryWorkerRedis = {
    options: resolvedOptions,
    get publishedMessages(): readonly PublishedRedisMessage[] {
      return published;
    },
    get isClosed(): boolean {
      return closed;
    },
    clear(): void {
      kv.clear();
      published.length = 0;
    },
    async ping(): Promise<string> {
      return 'PONG';
    },
    async get(key: string): Promise<string | null> {
      return getActive(key);
    },
    async set(key: string, value: string, ...args: (string | number)[]): Promise<'OK' | null> {
      let nx = false;
      let ttlMs: number | null = null;
      for (let i = 0; i < args.length; i += 1) {
        const token = String(args[i]).toUpperCase();
        if (token === 'NX') {
          nx = true;
        } else if (token === 'EX') {
          const sec = Number(args[i + 1]);
          i += 1;
          ttlMs = Math.round(sec * 1000);
        } else if (token === 'PX') {
          const ms = Number(args[i + 1]);
          i += 1;
          ttlMs = Math.round(ms);
        }
      }
      if (nx && getActive(key) !== null) {
        return null;
      }
      kv.set(key, {
        value,
        expiresAtMs: ttlMs !== null ? Date.now() + ttlMs : null,
      });
      return 'OK';
    },
    async del(...keys: string[]): Promise<number> {
      let removed = 0;
      for (const k of keys) {
        if (kv.delete(k)) {
          removed += 1;
        }
      }
      return removed;
    },
    async publish(channel: string, message: string | Buffer): Promise<number> {
      published.push({ channel, message });
      return 1;
    },
    duplicate(overrideOptions?: Partial<RedisOptions>): WorkerRedisClientLike {
      return createInMemoryWorkerRedis(redisUrl, {
        ...overrides,
        ...overrideOptions,
      });
    },
    async quit(): Promise<'OK'> {
      closed = true;
      return 'OK';
    },
    disconnect(): void {
      closed = true;
    },
  };

  return client;
}

/**
 * Creates a BullMQ/Upstash-compatible worker Redis connection (`maxRetriesPerRequest: null`,
 * `enableReadyCheck: false`), or returns an injected mock client for unit tests.
 */
export function createWorkerRedisConnection(
  options: CreateWorkerRedisOptions,
): WorkerRedisClientLike {
  if (options.client) {
    if (
      options.client.options.maxRetriesPerRequest !== null ||
      options.client.options.enableReadyCheck !== false
    ) {
      throw new Error(
        'Injected worker Redis client must enforce maxRetriesPerRequest: null and enableReadyCheck: false',
      );
    }
    return options.client;
  }

  if (!options.redisUrl) {
    throw new Error('createWorkerRedisConnection requires either options.redisUrl or options.client');
  }

  const redisOptions = buildWorkerRedisOptions(options.redisUrl, {
    ...options.redisOptions,
    ...(options.connectionName !== undefined ? { connectionName: options.connectionName } : {}),
    ...(options.lazyConnect !== undefined ? { lazyConnect: options.lazyConnect } : {}),
  });

  return new Redis(redisOptions) as unknown as WorkerRedisClientLike;
}
