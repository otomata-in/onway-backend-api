import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { Redis, type RedisOptions } from 'ioredis';

/**
 * Atomic Redis 7 Lua script implementing a sliding-window counter over a ZSET.
 *
 * KEYS[1]: rate-limit bucket key (`rl:{bucket}:{identifier}`)
 * ARGV[1]: nowMs (epoch milliseconds)
 * ARGV[2]: windowMs (bucket duration in milliseconds)
 * ARGV[3]: limit (maximum requests allowed inside windowMs)
 * ARGV[4]: unique member id for this request
 *
 * Returns `{ allowed (1|0), remaining, resetMs }`.
 */
export const SLIDING_WINDOW_LUA_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
local minScore = now - window

redis.call('ZREMRANGEBYSCORE', key, '-inf', minScore)
local current = redis.call('ZCARD', key)

if current >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local resetMs = window
  if oldest[2] ~= nil then
    resetMs = math.max(1, (tonumber(oldest[2]) + window) - now)
  end
  return { 0, 0, resetMs }
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
local remaining = limit - (current + 1)
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local resetMs = window
if oldest[2] ~= nil then
  resetMs = math.max(1, (tonumber(oldest[2]) + window) - now)
end
return { 1, remaining, resetMs }
`.trim();

export interface RedisLike {
  ping(): Promise<string>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: (string | number)[]): Promise<'OK' | null>;
  del(...keys: string[]): Promise<number>;
  pttl(key: string): Promise<number>;
  ttl(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  pexpire(key: string, milliseconds: number): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  eval(script: string, numkeys: number, ...args: (string | number)[]): Promise<unknown>;
  quit(): Promise<'OK' | string>;
  disconnect(): void;
}

declare module 'fastify' {
  interface FastifyInstance {
    redis: RedisLike;
  }
}

interface StoredStringEntry {
  kind: 'string';
  value: string;
  expiresAtMs: number | null;
}

interface StoredZSetEntry {
  kind: 'zset';
  members: Map<string, number>;
  expiresAtMs: number | null;
}

type StoredEntry = StoredStringEntry | StoredZSetEntry;

export interface InMemoryRedisOptions {
  readonly now?: () => number;
}

/**
 * Deterministic in-memory Redis store implementing `RedisLike` (including TTL expiration,
 * `SET NX/XX/EX/PX`, and atomic `SLIDING_WINDOW_LUA_SCRIPT` evaluation) for fast unit tests.
 */
export class InMemoryRedis implements RedisLike {
  private readonly store = new Map<string, StoredEntry>();
  private readonly clock: () => number;
  private offsetMs = 0;

  constructor(options: InMemoryRedisOptions = {}) {
    this.clock = options.now ?? (() => Date.now());
  }

  public nowMs(): number {
    return this.clock() + this.offsetMs;
  }

  public advanceTimeMs(deltaMs: number): void {
    this.offsetMs += deltaMs;
  }

  public clear(): void {
    this.store.clear();
  }

  private getActiveEntry(key: string): StoredEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (entry.expiresAtMs !== null && entry.expiresAtMs <= this.nowMs()) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  public async ping(): Promise<string> {
    return 'PONG';
  }

  public async get(key: string): Promise<string | null> {
    const entry = this.getActiveEntry(key);
    if (!entry) {
      return null;
    }
    if (entry.kind !== 'string') {
      throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
    }
    return entry.value;
  }

  public async set(key: string, value: string, ...args: (string | number)[]): Promise<'OK' | null> {
    let nx = false;
    let xx = false;
    let keepTtl = false;
    let ttlMs: number | null = null;

    for (let i = 0; i < args.length; i += 1) {
      const token = String(args[i]).toUpperCase();
      if (token === 'NX') {
        nx = true;
      } else if (token === 'XX') {
        xx = true;
      } else if (token === 'KEEPTTL') {
        keepTtl = true;
      } else if (token === 'EX') {
        const sec = Number(args[i + 1]);
        i += 1;
        if (!Number.isFinite(sec) || sec <= 0) {
          throw new Error('ERR invalid expire time in set');
        }
        ttlMs = Math.round(sec * 1000);
      } else if (token === 'PX') {
        const ms = Number(args[i + 1]);
        i += 1;
        if (!Number.isFinite(ms) || ms <= 0) {
          throw new Error('ERR invalid expire time in set');
        }
        ttlMs = Math.round(ms);
      }
    }

    const existing = this.getActiveEntry(key);
    if (nx && existing !== undefined) {
      return null;
    }
    if (xx && existing === undefined) {
      return null;
    }

    const expiresAtMs = keepTtl
      ? (existing?.expiresAtMs ?? null)
      : ttlMs !== null
        ? this.nowMs() + ttlMs
        : null;

    this.store.set(key, {
      kind: 'string',
      value,
      expiresAtMs,
    });

    return 'OK';
  }

  public async del(...keys: string[]): Promise<number> {
    let deleted = 0;
    for (const key of keys) {
      if (this.getActiveEntry(key) !== undefined) {
        this.store.delete(key);
        deleted += 1;
      } else {
        this.store.delete(key);
      }
    }
    return deleted;
  }

  public async pttl(key: string): Promise<number> {
    const entry = this.getActiveEntry(key);
    if (!entry) {
      return -2;
    }
    if (entry.expiresAtMs === null) {
      return -1;
    }
    return Math.max(0, entry.expiresAtMs - this.nowMs());
  }

  public async ttl(key: string): Promise<number> {
    const ms = await this.pttl(key);
    if (ms < 0) {
      return ms;
    }
    return Math.ceil(ms / 1000);
  }

  public async incr(key: string): Promise<number> {
    const entry = this.getActiveEntry(key);
    if (!entry) {
      this.store.set(key, { kind: 'string', value: '1', expiresAtMs: null });
      return 1;
    }
    if (entry.kind !== 'string') {
      throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
    }
    const parsed = Number.parseInt(entry.value, 10);
    if (!Number.isFinite(parsed)) {
      throw new Error('ERR value is not an integer or out of range');
    }
    const next = parsed + 1;
    entry.value = String(next);
    return next;
  }

  public async pexpire(key: string, milliseconds: number): Promise<number> {
    const entry = this.getActiveEntry(key);
    if (!entry) {
      return 0;
    }
    if (milliseconds <= 0) {
      this.store.delete(key);
      return 1;
    }
    entry.expiresAtMs = this.nowMs() + Math.round(milliseconds);
    return 1;
  }

  public async expire(key: string, seconds: number): Promise<number> {
    return this.pexpire(key, Math.round(seconds * 1000));
  }

  private getOrCreateZSet(key: string): StoredZSetEntry {
    const existing = this.getActiveEntry(key);
    if (!existing) {
      const created: StoredZSetEntry = {
        kind: 'zset',
        members: new Map<string, number>(),
        expiresAtMs: null,
      };
      this.store.set(key, created);
      return created;
    }
    if (existing.kind !== 'zset') {
      throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
    }
    return existing;
  }

  private evaluateSlidingWindow(
    key: string,
    now: number,
    windowMs: number,
    limit: number,
    member: string,
  ): [number, number, number] {
    const zset = this.getOrCreateZSet(key);
    const minScore = now - windowMs;

    for (const [m, score] of zset.members.entries()) {
      if (score <= minScore) {
        zset.members.delete(m);
      }
    }

    const current = zset.members.size;
    if (current >= limit) {
      const oldestScore = this.findOldestScore(zset);
      const resetMs =
        oldestScore !== undefined ? Math.max(1, oldestScore + windowMs - now) : windowMs;
      return [0, 0, resetMs];
    }

    zset.members.set(member, now);
    zset.expiresAtMs = this.nowMs() + windowMs;

    const remaining = limit - (current + 1);
    const oldestScore = this.findOldestScore(zset);
    const resetMs =
      oldestScore !== undefined ? Math.max(1, oldestScore + windowMs - now) : windowMs;
    return [1, remaining, resetMs];
  }

  private findOldestScore(zset: StoredZSetEntry): number | undefined {
    let oldest: number | undefined;
    for (const score of zset.members.values()) {
      if (oldest === undefined || score < oldest) {
        oldest = score;
      }
    }
    return oldest;
  }

  public async eval(
    script: string,
    numkeys: number,
    ...args: (string | number)[]
  ): Promise<unknown> {
    if (script.trim() === SLIDING_WINDOW_LUA_SCRIPT && numkeys === 1) {
      const key = String(args[0] ?? '');
      const now = Number(args[1]);
      const windowMs = Number(args[2]);
      const limit = Number(args[3]);
      const member = String(args[4] ?? '');
      return this.evaluateSlidingWindow(key, now, windowMs, limit, member);
    }
    throw new Error('Unsupported Lua script in InMemoryRedis');
  }

  public async quit(): Promise<'OK'> {
    return 'OK';
  }

  public disconnect(): void {
    // No-op for in-memory store
  }
}

export function createInMemoryRedis(options?: InMemoryRedisOptions): InMemoryRedis {
  return new InMemoryRedis(options);
}

export interface RedisPluginOptions {
  readonly redis?: RedisLike;
  readonly redisUrl?: string;
  readonly redisOptions?: RedisOptions;
  readonly closeOnShutdown?: boolean;
}

const redisPlugin = fp<RedisPluginOptions>(
  async (app: FastifyInstance, opts: RedisPluginOptions): Promise<void> => {
    let client: RedisLike;
    let ownsConnection = false;

    if (opts.redis) {
      client = opts.redis;
      ownsConnection = opts.closeOnShutdown === true;
    } else if (opts.redisUrl) {
      client = new Redis(opts.redisUrl, {
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: true,
        ...opts.redisOptions,
      }) as unknown as RedisLike;
      ownsConnection = opts.closeOnShutdown ?? true;
    } else {
      client = createInMemoryRedis();
      ownsConnection = false;
    }

    app.decorate('redis', client);

    app.addHook('onClose', async () => {
      if (ownsConnection) {
        try {
          await client.quit();
        } catch {
          client.disconnect();
        }
      }
    });
  },
  {
    name: 'sellox-redis',
  },
);

export default redisPlugin;
