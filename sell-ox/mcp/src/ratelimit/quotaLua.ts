import crypto from 'node:crypto';
import { RATE_LIMITS } from '@sellox/config';
import type { ErrorCode, QuotaTier } from '@sellox/contracts/core';

export type McpQuotaTier = 'ANON' | QuotaTier;

export interface McpTierQuotaConfig {
  readonly tier: McpQuotaTier;
  readonly callLimit: number;
  readonly callWindowSec: number;
  readonly rpmLimit: number;
  readonly exportRowsPerCallLimit: number;
  readonly exportRowsDailyLimit: number;
}

/**
 * Canonical MCP tier quotas & burst RPM guards (`00 §14`, `05 §3.3`):
 * - Tier 0 Anonymous: `5 calls/hr/IP`, `10 RPM`, export disabled (`0`)
 * - Tier 1 Free PAT: `50 calls/day/user`, `60 RPM`, export `<= 100/call`, `2,000/day`
 * - Tier 1 Pro PAT: `200 calls/day/user`, `120 RPM`, export `<= 1,000/call`, `20,000/day`
 */
export const MCP_TIER_QUOTAS: Readonly<Record<McpQuotaTier, McpTierQuotaConfig>> = Object.freeze({
  ANON: {
    tier: 'ANON',
    callLimit: RATE_LIMITS.MCP_ANON_RPH, // 5 / hour / IP
    callWindowSec: 3_600,
    rpmLimit: 10,
    exportRowsPerCallLimit: 0,
    exportRowsDailyLimit: 0,
  },
  FREE: {
    tier: 'FREE',
    callLimit: RATE_LIMITS.MCP_FREE_RPD, // 50 / day / user
    callWindowSec: 86_400,
    rpmLimit: 60,
    exportRowsPerCallLimit: RATE_LIMITS.MCP_FREE_EXPORT_CALL, // 100
    exportRowsDailyLimit: RATE_LIMITS.MCP_FREE_EXPORT_DAY, // 2,000
  },
  PRO: {
    tier: 'PRO',
    callLimit: RATE_LIMITS.MCP_PRO_RPD, // 200 / day / user
    callWindowSec: 86_400,
    rpmLimit: 120,
    exportRowsPerCallLimit: RATE_LIMITS.MCP_PRO_EXPORT_CALL, // 1,000
    exportRowsDailyLimit: RATE_LIMITS.MCP_PRO_EXPORT_DAY, // 20,000
  },
});

/**
 * Atomic Redis Lua script checking and metering BOTH:
 * 1) Primary window call quota (`5/hr/IP` Anon, `50/day/user` Free, `200/day/user` Pro)
 * 2) Per-minute burst RPM guard (`10 RPM` Anon, `60 RPM` Free, `120 RPM` Pro)
 *
 * Neither counter is incremented if either limit would be exceeded.
 *
 * KEYS[1]: quotaKey (`mcp:rl:anon:hr:{ipHash}` or `mcp:quota:calls:{userId}:{YYYYMMDD}`)
 * KEYS[2]: rpmKey   (`mcp:rl:anon:min:{ipHash}` or `mcp:rl:user:min:{userId}`)
 * ARGV[1]: callCost (`0` for exempt methods like `initialize`/`ping`/`tools/list`, `>= 1` for `tools/call`)
 * ARGV[2]: quotaLimit
 * ARGV[3]: quotaTtlSec
 * ARGV[4]: quotaResetSecFallback
 * ARGV[5]: rpmCost (`1` for HTTP requests, `0` when skipped)
 * ARGV[6]: rpmLimit
 * ARGV[7]: rpmTtlSec (`60`)
 *
 * Returns `{ allowed (1|0), code ("OK"|"QUOTA_EXCEEDED"|"RATE_LIMITED"), limit, remaining, resetSec, retryAfterSec }`
 */
export const MCP_ATOMIC_QUOTA_LUA_SCRIPT = `
local quotaKey = KEYS[1]
local rpmKey = KEYS[2]

local callCost = tonumber(ARGV[1])
local quotaLimit = tonumber(ARGV[2])
local quotaTtlSec = tonumber(ARGV[3])
local quotaResetFallback = tonumber(ARGV[4])
local rpmCost = tonumber(ARGV[5])
local rpmLimit = tonumber(ARGV[6])
local rpmTtlSec = tonumber(ARGV[7])

local currentQuota = tonumber(redis.call('GET', quotaKey) or '0')
local currentRpm = tonumber(redis.call('GET', rpmKey) or '0')

if callCost > 0 and (currentQuota + callCost) > quotaLimit then
  local qTtl = redis.call('TTL', quotaKey)
  if qTtl == nil or qTtl <= 0 or qTtl > quotaResetFallback then
    qTtl = quotaResetFallback
  end
  qTtl = math.max(1, qTtl)
  return { 0, 'QUOTA_EXCEEDED', quotaLimit, 0, qTtl, qTtl }
end

if rpmCost > 0 and (currentRpm + rpmCost) > rpmLimit then
  local rTtl = redis.call('TTL', rpmKey)
  if rTtl == nil or rTtl <= 0 then
    rTtl = rpmTtlSec
  end
  rTtl = math.max(1, rTtl)
  return { 0, 'RATE_LIMITED', rpmLimit, 0, rTtl, rTtl }
end

if rpmCost > 0 then
  local nextRpm = redis.call('INCRBY', rpmKey, rpmCost)
  if nextRpm == rpmCost then
    redis.call('EXPIRE', rpmKey, rpmTtlSec)
  end
end

local nextQuota = currentQuota
if callCost > 0 then
  nextQuota = redis.call('INCRBY', quotaKey, callCost)
  if nextQuota == callCost then
    redis.call('EXPIRE', quotaKey, quotaTtlSec)
  end
end

local remaining = math.max(0, quotaLimit - nextQuota)
local qTtl = redis.call('TTL', quotaKey)
local resetSec = quotaResetFallback
if qTtl ~= nil and qTtl > 0 and qTtl < quotaResetFallback then
  resetSec = qTtl
end
resetSec = math.max(1, resetSec)

return { 1, 'OK', quotaLimit, remaining, resetSec, 0 }
`.trim();

/**
 * Atomic Redis Lua script enforcing daily export row caps (`05 §3.3`):
 * Checks `currentRows + requestedRows <= dailyLimit` before incrementing.
 *
 * KEYS[1]: exportKey (`mcp:quota:export:{userId}:{YYYYMMDD}`)
 * ARGV[1]: requestedRows
 * ARGV[2]: dailyLimit
 * ARGV[3]: keyTtlSec (`172800`)
 * ARGV[4]: resetSecFallback
 */
export const MCP_EXPORT_QUOTA_LUA_SCRIPT = `
local exportKey = KEYS[1]
local requested = tonumber(ARGV[1])
local dailyLimit = tonumber(ARGV[2])
local keyTtlSec = tonumber(ARGV[3])
local resetFallback = tonumber(ARGV[4])

local current = tonumber(redis.call('GET', exportKey) or '0')
if (current + requested) > dailyLimit then
  return { 0, 'QUOTA_EXCEEDED', dailyLimit, math.max(0, dailyLimit - current), math.max(1, resetFallback) }
end

local nextVal = current
if requested > 0 then
  nextVal = redis.call('INCRBY', exportKey, requested)
  if nextVal == requested then
    redis.call('EXPIRE', exportKey, keyTtlSec)
  end
end

return { 1, 'OK', dailyLimit, math.max(0, dailyLimit - nextVal), math.max(1, resetFallback) }
`.trim();

/** Daily export rows held for one `export_results` call. */
export interface ExportRowReservation {
  /** Rows this call may return. `0` when the daily limit is used up. */
  readonly granted: number;
  readonly dailyLimit: number;
  /** Rows left today after this reservation. */
  readonly remaining: number;
  readonly retryAfterSec: number;
  /** Gives back rows that were reserved but not delivered. */
  readonly refund: (rows: number) => Promise<void>;
}

export interface McpRedisLike {
  ping(): Promise<string>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: (string | number)[]): Promise<'OK' | null>;
  del(...keys: string[]): Promise<number>;
  incrby(key: string, increment: number): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  ttl(key: string): Promise<number>;
  eval(script: string, numkeys: number, ...args: (string | number)[]): Promise<unknown>;
  quit(): Promise<'OK' | string>;
  disconnect(): void;
}

export interface InMemoryMcpRedisOptions {
  readonly now?: () => number;
}

/**
 * Deterministic in-memory Redis store implementing `McpRedisLike` (including TTL expiry
 * and exact atomic execution of `MCP_ATOMIC_QUOTA_LUA_SCRIPT` and `MCP_EXPORT_QUOTA_LUA_SCRIPT`)
 * for high-speed MCP unit & HTTP integration suites.
 */
export class InMemoryMcpRedis implements McpRedisLike {
  private readonly store = new Map<string, { value: string; expiresAtMs: number | null }>();
  private readonly clock: () => number;
  private offsetMs = 0;

  constructor(options: InMemoryMcpRedisOptions = {}) {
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

  private getActiveEntry(key: string): { value: string; expiresAtMs: number | null } | undefined {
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
    return this.getActiveEntry(key)?.value ?? null;
  }

  public async set(
    key: string,
    value: string,
    ...args: (string | number)[]
  ): Promise<'OK' | null> {
    let nx = false;
    let xx = false;
    let ttlMs: number | null = null;

    for (let i = 0; i < args.length; i += 1) {
      const token = String(args[i]).toUpperCase();
      if (token === 'NX') {
        nx = true;
      } else if (token === 'XX') {
        xx = true;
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

    const existing = this.getActiveEntry(key);
    if (nx && existing !== undefined) {
      return null;
    }
    if (xx && existing === undefined) {
      return null;
    }

    this.store.set(key, {
      value,
      expiresAtMs: ttlMs !== null ? this.nowMs() + ttlMs : null,
    });
    return 'OK';
  }

  public async del(...keys: string[]): Promise<number> {
    let deleted = 0;
    for (const key of keys) {
      if (this.getActiveEntry(key) !== undefined) {
        deleted += 1;
      }
      this.store.delete(key);
    }
    return deleted;
  }

  public async incrby(key: string, increment: number): Promise<number> {
    const existing = this.getActiveEntry(key);
    if (!existing) {
      this.store.set(key, { value: String(increment), expiresAtMs: null });
      return increment;
    }
    const current = Number.parseInt(existing.value, 10);
    if (!Number.isFinite(current)) {
      throw new Error('ERR value is not an integer');
    }
    const next = current + increment;
    existing.value = String(next);
    return next;
  }

  public async expire(key: string, seconds: number): Promise<number> {
    const existing = this.getActiveEntry(key);
    if (!existing) {
      return 0;
    }
    if (seconds <= 0) {
      this.store.delete(key);
      return 1;
    }
    existing.expiresAtMs = this.nowMs() + Math.round(seconds * 1000);
    return 1;
  }

  public async ttl(key: string): Promise<number> {
    const existing = this.getActiveEntry(key);
    if (!existing) {
      return -2;
    }
    if (existing.expiresAtMs === null) {
      return -1;
    }
    return Math.max(0, Math.ceil((existing.expiresAtMs - this.nowMs()) / 1000));
  }

  public async eval(
    script: string,
    numkeys: number,
    ...args: (string | number)[]
  ): Promise<unknown> {
    const trimmed = script.trim();

    if (trimmed === MCP_ATOMIC_QUOTA_LUA_SCRIPT && numkeys === 2) {
      const quotaKey = String(args[0] ?? '');
      const rpmKey = String(args[1] ?? '');
      const callCost = Number(args[2] ?? 0);
      const quotaLimit = Number(args[3] ?? 0);
      const quotaTtlSec = Number(args[4] ?? 3600);
      const quotaResetFallback = Number(args[5] ?? 3600);
      const rpmCost = Number(args[6] ?? 0);
      const rpmLimit = Number(args[7] ?? 10);
      const rpmTtlSec = Number(args[8] ?? 60);

      const currentQuota = Number.parseInt((await this.get(quotaKey)) ?? '0', 10);
      const currentRpm = Number.parseInt((await this.get(rpmKey)) ?? '0', 10);

      if (callCost > 0 && currentQuota + callCost > quotaLimit) {
        let qTtl = await this.ttl(quotaKey);
        if (qTtl <= 0 || qTtl > quotaResetFallback) {
          qTtl = quotaResetFallback;
        }
        qTtl = Math.max(1, qTtl);
        return [0, 'QUOTA_EXCEEDED', quotaLimit, 0, qTtl, qTtl];
      }

      if (rpmCost > 0 && currentRpm + rpmCost > rpmLimit) {
        let rTtl = await this.ttl(rpmKey);
        if (rTtl <= 0) {
          rTtl = rpmTtlSec;
        }
        rTtl = Math.max(1, rTtl);
        return [0, 'RATE_LIMITED', rpmLimit, 0, rTtl, rTtl];
      }

      if (rpmCost > 0) {
        const nextRpm = await this.incrby(rpmKey, rpmCost);
        if (nextRpm === rpmCost) {
          await this.expire(rpmKey, rpmTtlSec);
        }
      }

      let nextQuota = currentQuota;
      if (callCost > 0) {
        nextQuota = await this.incrby(quotaKey, callCost);
        if (nextQuota === callCost) {
          await this.expire(quotaKey, quotaTtlSec);
        }
      }

      const remaining = Math.max(0, quotaLimit - nextQuota);
      const qTtl = await this.ttl(quotaKey);
      let resetSec = quotaResetFallback;
      if (qTtl > 0 && qTtl < quotaResetFallback) {
        resetSec = qTtl;
      }
      resetSec = Math.max(1, resetSec);

      return [1, 'OK', quotaLimit, remaining, resetSec, 0];
    }

    if (trimmed === MCP_EXPORT_QUOTA_LUA_SCRIPT && numkeys === 1) {
      const exportKey = String(args[0] ?? '');
      const requested = Number(args[1] ?? 0);
      const dailyLimit = Number(args[2] ?? 0);
      const keyTtlSec = Number(args[3] ?? 172_800);
      const resetFallback = Number(args[4] ?? 86_400);

      const current = Number.parseInt((await this.get(exportKey)) ?? '0', 10);
      if (current + requested > dailyLimit) {
        return [
          0,
          'QUOTA_EXCEEDED',
          dailyLimit,
          Math.max(0, dailyLimit - current),
          Math.max(1, resetFallback),
        ];
      }

      let nextVal = current;
      if (requested > 0) {
        nextVal = await this.incrby(exportKey, requested);
        if (nextVal === requested) {
          await this.expire(exportKey, keyTtlSec);
        }
      }

      return [
        1,
        'OK',
        dailyLimit,
        Math.max(0, dailyLimit - nextVal),
        Math.max(1, resetFallback),
      ];
    }

    throw new Error('Unsupported Lua script in InMemoryMcpRedis');
  }

  public async quit(): Promise<'OK'> {
    return 'OK';
  }

  public disconnect(): void {
    // No-op
  }
}

export function createInMemoryMcpRedis(options?: InMemoryMcpRedisOptions): InMemoryMcpRedis {
  return new InMemoryMcpRedis(options);
}

export interface QuotaCheckSubject {
  readonly tier: McpQuotaTier;
  readonly userId: string | null;
  readonly ipHash: string;
}

export interface QuotaCheckResult {
  readonly allowed: boolean;
  readonly errorCode: Extract<ErrorCode, 'QUOTA_EXCEEDED' | 'RATE_LIMITED'> | null;
  readonly limit: number;
  readonly remaining: number;
  readonly resetSec: number;
  readonly retryAfterSec: number;
  readonly headers: Readonly<Record<string, string>>;
}

export interface McpQuotaMeterOptions {
  readonly redis: McpRedisLike;
  readonly now?: () => number;
  readonly tierOverrides?: Partial<Record<McpQuotaTier, Partial<McpTierQuotaConfig>>>;
}

function formatUtcDayBucket(nowMs: number): {
  readonly yyyymmdd: string;
  readonly secondsUntilUtcMidnight: number;
} {
  const dt = new Date(nowMs);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  const nextMidnightMs = Date.UTC(year, dt.getUTCMonth(), dt.getUTCDate() + 1, 0, 0, 0, 0);
  const secondsUntilUtcMidnight = Math.max(1, Math.ceil((nextMidnightMs - nowMs) / 1000));
  return {
    yyyymmdd: `${year}${month}${day}`,
    secondsUntilUtcMidnight,
  };
}

export function hashClientIp(ip: string): string {
  const normalized = ip.trim() || '127.0.0.1';
  return crypto.createHash('sha256').update(`mcp-ip:${normalized}`).digest('hex').slice(0, 32);
}

export function buildRateLimitHeaders(decision: {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly resetSec: number;
  readonly retryAfterSec: number;
}): Readonly<Record<string, string>> {
  const headers: Record<string, string> = {
    'RateLimit-Limit': String(decision.limit),
    'RateLimit-Remaining': String(Math.max(0, decision.remaining)),
    'RateLimit-Reset': String(Math.max(1, decision.resetSec)),
  };
  if (!decision.allowed) {
    headers['Retry-After'] = String(Math.max(1, decision.retryAfterSec));
  }
  return headers;
}

/**
 * Atomic Redis Lua quota & RPM meter for `mcp/` (`00 §14`, `05 §3.3`).
 */
export class McpQuotaMeter {
  private readonly redis: McpRedisLike;
  private readonly nowFn: () => number;
  private readonly tiers: Readonly<Record<McpQuotaTier, McpTierQuotaConfig>>;

  constructor(options: McpQuotaMeterOptions) {
    this.redis = options.redis;
    this.nowFn =
      options.now ??
      (() => {
        const maybeClock = options.redis as unknown as { nowMs?: () => number };
        return typeof maybeClock.nowMs === 'function' ? maybeClock.nowMs() : Date.now();
      });

    this.tiers = Object.freeze({
      ANON: { ...MCP_TIER_QUOTAS.ANON, ...(options.tierOverrides?.ANON ?? {}) },
      FREE: { ...MCP_TIER_QUOTAS.FREE, ...(options.tierOverrides?.FREE ?? {}) },
      PRO: { ...MCP_TIER_QUOTAS.PRO, ...(options.tierOverrides?.PRO ?? {}) },
    });
  }

  public getTierConfig(tier: McpQuotaTier): McpTierQuotaConfig {
    return this.tiers[tier];
  }

  /**
   * Atomically checks and meters an incoming `/mcp` request.
   *
   * - `callCost = 0`: Exempt protocol methods (`initialize`, `ping`, `tools/list`, `resources/list`, `prompts/list`).
   *   Enforces RPM burst guard and reads current primary quota for `RateLimit-*` headers without decrementing daily/hourly calls.
   * - `callCost >= 1`: Billable `tools/call` or `resources/read` calls.
   */
  public async checkAndConsume(
    subject: QuotaCheckSubject,
    options?: { readonly callCost?: number; readonly rpmCost?: number },
  ): Promise<QuotaCheckResult> {
    const callCost = Math.max(0, Math.floor(options?.callCost ?? 1));
    const rpmCost = Math.max(0, Math.floor(options?.rpmCost ?? 1));
    const cfg = this.tiers[subject.tier];
    const nowMs = this.nowFn();

    let quotaKey: string;
    let rpmKey: string;
    let quotaTtlSec: number;
    let quotaResetFallbackSec: number;

    if (subject.tier === 'ANON' || !subject.userId) {
      quotaKey = `mcp:rl:anon:hr:${subject.ipHash}`;
      rpmKey = `mcp:rl:anon:min:${subject.ipHash}`;
      quotaTtlSec = cfg.callWindowSec; // 3600s
      quotaResetFallbackSec = cfg.callWindowSec;
    } else {
      const { yyyymmdd, secondsUntilUtcMidnight } = formatUtcDayBucket(nowMs);
      quotaKey = `mcp:quota:calls:${subject.userId}:${yyyymmdd}`;
      rpmKey = `mcp:rl:user:min:${subject.userId}`;
      quotaTtlSec = 172_800; // 48h TTL per 05 §3.3
      quotaResetFallbackSec = secondsUntilUtcMidnight;
    }

    const raw = await this.redis.eval(
      MCP_ATOMIC_QUOTA_LUA_SCRIPT,
      2,
      quotaKey,
      rpmKey,
      callCost,
      cfg.callLimit,
      quotaTtlSec,
      quotaResetFallbackSec,
      rpmCost,
      cfg.rpmLimit,
      60,
    );

    const tuple = Array.isArray(raw)
      ? raw
      : [1, 'OK', cfg.callLimit, cfg.callLimit - callCost, quotaResetFallbackSec, 0];

    const allowed = Number(tuple[0] ?? 1) === 1;
    const rawCode = String(tuple[1] ?? 'OK');
    const errorCode: Extract<ErrorCode, 'QUOTA_EXCEEDED' | 'RATE_LIMITED'> | null = allowed
      ? null
      : rawCode === 'RATE_LIMITED'
        ? 'RATE_LIMITED'
        : 'QUOTA_EXCEEDED';

    const limit = Math.max(1, Number(tuple[2] ?? cfg.callLimit));
    const remaining = Math.max(0, Number(tuple[3] ?? 0));
    const resetSec = Math.max(1, Number(tuple[4] ?? quotaResetFallbackSec));
    const retryAfterSec = allowed ? 0 : Math.max(1, Number(tuple[5] ?? resetSec));

    const headers = buildRateLimitHeaders({
      allowed,
      limit,
      remaining,
      resetSec,
      retryAfterSec,
    });

    return {
      allowed,
      errorCode,
      limit,
      remaining,
      resetSec,
      retryAfterSec,
      headers,
    };
  }

  /**
   * Atomically checks and consumes export rows for `export_results` (`<= 100` Free / `<= 1,000` Pro per call;
   * `2,000/day` Free / `20,000/day` Pro).
   */
  public async checkAndConsumeExportRows(
    subject: QuotaCheckSubject,
    requestedRows: number,
  ): Promise<QuotaCheckResult> {
    const cfg = this.tiers[subject.tier];
    if (subject.tier === 'ANON' || !subject.userId || cfg.exportRowsDailyLimit <= 0) {
      const headers = buildRateLimitHeaders({
        allowed: false,
        limit: 0,
        remaining: 0,
        resetSec: 3600,
        retryAfterSec: 3600,
      });
      return {
        allowed: false,
        errorCode: 'QUOTA_EXCEEDED',
        limit: 0,
        remaining: 0,
        resetSec: 3600,
        retryAfterSec: 3600,
        headers,
      };
    }

    const rows = Math.max(0, Math.floor(requestedRows));
    const { yyyymmdd, secondsUntilUtcMidnight } = formatUtcDayBucket(this.nowFn());

    if (rows > cfg.exportRowsPerCallLimit) {
      const headers = buildRateLimitHeaders({
        allowed: false,
        limit: cfg.exportRowsPerCallLimit,
        remaining: 0,
        resetSec: secondsUntilUtcMidnight,
        retryAfterSec: secondsUntilUtcMidnight,
      });
      return {
        allowed: false,
        errorCode: 'QUOTA_EXCEEDED',
        limit: cfg.exportRowsPerCallLimit,
        remaining: 0,
        resetSec: secondsUntilUtcMidnight,
        retryAfterSec: secondsUntilUtcMidnight,
        headers,
      };
    }

    const exportKey = `mcp:quota:export:${subject.userId}:${yyyymmdd}`;
    const raw = await this.redis.eval(
      MCP_EXPORT_QUOTA_LUA_SCRIPT,
      1,
      exportKey,
      rows,
      cfg.exportRowsDailyLimit,
      172_800,
      secondsUntilUtcMidnight,
    );

    const tuple = Array.isArray(raw)
      ? raw
      : [1, 'OK', cfg.exportRowsDailyLimit, cfg.exportRowsDailyLimit - rows, secondsUntilUtcMidnight];

    const allowed = Number(tuple[0] ?? 1) === 1;
    const limit = Number(tuple[2] ?? cfg.exportRowsDailyLimit);
    const remaining = Math.max(0, Number(tuple[3] ?? 0));
    const resetSec = Math.max(1, Number(tuple[4] ?? secondsUntilUtcMidnight));
    const retryAfterSec = allowed ? 0 : resetSec;

    return {
      allowed,
      errorCode: allowed ? null : 'QUOTA_EXCEEDED',
      limit,
      remaining,
      resetSec,
      retryAfterSec,
      headers: buildRateLimitHeaders({
        allowed,
        limit,
        remaining,
        resetSec,
        retryAfterSec,
      }),
    };
  }
  /**
   * Reserves daily export rows before they are fetched. When fewer rows are left than asked for, it
   * reserves what is left. Call `refund` with the rows that were not delivered.
   */
  public async reserveExportRows(
    subject: QuotaCheckSubject,
    requestedRows: number,
  ): Promise<ExportRowReservation> {
    const exportKey = `mcp:quota:export:${subject.userId ?? ''}:${formatUtcDayBucket(this.nowFn()).yyyymmdd}`;
    let granted = Math.max(0, Math.floor(requestedRows));
    let check = await this.checkAndConsumeExportRows(subject, granted);
    if (!check.allowed && check.remaining > 0) {
      granted = Math.min(granted, check.remaining);
      check = await this.checkAndConsumeExportRows(subject, granted);
    }
    if (!check.allowed) {
      granted = 0;
    }

    return {
      granted,
      dailyLimit: this.tiers[subject.tier].exportRowsDailyLimit,
      remaining: check.remaining,
      retryAfterSec: check.retryAfterSec,
      refund: async (rows) => {
        const unused = Math.min(granted, Math.max(0, Math.floor(rows)));
        if (unused > 0) {
          await this.redis.incrby(exportKey, -unused);
        }
      },
    };
  }
}
