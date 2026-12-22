import crypto from 'node:crypto';
import type { IdempotencyKey, IdempotencyStatus, Prisma } from '@prisma/client';
import { TTLS } from '@sellox/config';
import { getPrismaClient } from '../client.js';

export const DEFAULT_IDEMPOTENCY_TTL_SEC = TTLS.IDEMPOTENCY_TTL_SEC; // 86_400s (24h)
export const MAX_IDEMPOTENCY_KEY_HEADER_LENGTH = 128 as const;

export interface IdempotencyKeyScope {
  /** Authenticated `userId` or anonymous client IP scope. */
  readonly actorScope: string;
  /** HTTP method (e.g. `'POST'`) or internal MCP action method. */
  readonly method: string;
  /** Canonical route template or endpoint identifier (e.g. `'/v1/listings'`). */
  readonly route: string;
  /** Raw `Idempotency-Key` header value supplied by caller (`1..128` printable chars). */
  readonly idempotencyKey: string;
}

export interface CachedIdempotencyRecord {
  readonly requestHash: string;
  readonly status: IdempotencyStatus;
  readonly statusCode: number | null;
  readonly responseJson: unknown;
  readonly expiresAtIso: string;
}

/**
 * Optional Tier-1 hot cache adapter (e.g. Redis `SET NX PX` in `api/`).
 * Defined as a pure interface so `@sellox/db` remains free of `ioredis` imports (`02 §3`).
 */
export interface IdempotencyTier1Cache {
  get(storageKey: string): Promise<CachedIdempotencyRecord | null>;
  set(storageKey: string, record: CachedIdempotencyRecord, ttlMs: number): Promise<void>;
  delete?(storageKey: string): Promise<void>;
}

/**
 * Minimal Prisma `IdempotencyKey` delegate contract so both real `PrismaClient`
 * transactions and unit-test fakes work seamlessly.
 */
export interface IdempotencyKeyDelegateLike {
  findUnique(args: { where: { key: string } }): Promise<IdempotencyKey | null>;
  create(args: {
    data: {
      key: string;
      requestHash: string;
      status: IdempotencyStatus;
      expiresAt: Date;
    };
  }): Promise<IdempotencyKey>;
  updateMany(args: {
    where: {
      key: string;
      status?: IdempotencyStatus;
      expiresAt?: { lte: Date };
    };
    data: {
      requestHash?: string;
      status?: IdempotencyStatus;
      statusCode?: number | null;
      responseJson?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
      expiresAt?: Date;
    };
  }): Promise<{ count: number }>;
  deleteMany(args: {
    where: {
      key: string;
      status?: IdempotencyStatus;
    };
  }): Promise<{ count: number }>;
}

export interface IdempotencyDbLike {
  readonly idempotencyKey: IdempotencyKeyDelegateLike;
}

export type IdempotencyExecutionResult<T> =
  | { readonly outcome: 'EXECUTED'; readonly statusCode: number; readonly response: T }
  | { readonly outcome: 'REPLAYED'; readonly statusCode: number; readonly response: T }
  | { readonly outcome: 'IN_PROGRESS' }
  | { readonly outcome: 'PAYLOAD_MISMATCH' };

export interface ExecuteIdempotentOptions<T> {
  readonly scope: IdempotencyKeyScope;
  readonly payload: unknown;
  readonly handler: () => Promise<{ readonly statusCode: number; readonly response: T }>;
  readonly ttlSeconds?: number | undefined;
  readonly now?: Date | undefined;
  readonly tier1Cache?: IdempotencyTier1Cache | undefined;
  readonly db?: IdempotencyDbLike | undefined;
}

/**
 * Deterministically serializes an arbitrary request payload to canonical JSON
 * (recursively sorting object keys, preserving array order, omitting `undefined`
 * object fields) so logically identical JSON bodies always hash identically.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'boolean' || typeof value === 'number') {
    return Number.isFinite(value as number) || typeof value === 'boolean'
      ? JSON.stringify(value)
      : 'null';
  }
  if (typeof value === 'bigint') {
    return JSON.stringify(value.toString());
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (value instanceof Date) {
    return JSON.stringify(value.toISOString());
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => canonicalizeJson(item));
    return `[${items.join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((k) => record[k] !== undefined)
      .sort();
    const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalizeJson(record[k])}`);
    return `{${entries.join(',')}}`;
  }
  return 'null';
}

/**
 * Computes a 64-character lowercase hex `SHA-256` digest over canonical JSON.
 */
export function computeRequestPayloadHash(payload: unknown): string {
  return crypto.createHash('sha256').update(canonicalizeJson(payload), 'utf8').digest('hex');
}

/**
 * Builds and validates the composite `<actorScope>:<METHOD>:<route>:<Idempotency-Key>`
 * durable storage key (`03 §3 IdempotencyKey`, `03 §7.3`).
 */
export function buildIdempotencyCompositeKey(scope: IdempotencyKeyScope): string {
  const actor = scope.actorScope.trim();
  const method = scope.method.trim().toUpperCase();
  const route = scope.route.trim();
  const rawKey = scope.idempotencyKey.trim();

  if (!actor || !method || !route) {
    throw new Error('Idempotency scope requires non-empty actorScope, method, and route');
  }
  if (rawKey.length === 0 || rawKey.length > MAX_IDEMPOTENCY_KEY_HEADER_LENGTH) {
    throw new RangeError(
      `Idempotency-Key must be 1..${String(MAX_IDEMPOTENCY_KEY_HEADER_LENGTH)} characters`,
    );
  }
  if (!/^[\x21-\x7E]+$/.test(rawKey)) {
    throw new Error('Idempotency-Key must contain printable ASCII characters without whitespace');
  }

  return `${actor}:${method}:${route}:${rawKey}`;
}

function isUniqueConstraintError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const code = (err as { code?: unknown }).code;
  return code === 'P2002' || code === '23505';
}

/**
 * Executes a state-changing operation under two-tier idempotency protection
 * (`00 §8`, `03 §7.3`):
 * - **Tier 1 (optional hot cache, e.g. Redis):** Sub-millisecond replay of completed responses
 *   and fast payload-mismatch detection.
 * - **Tier 2 (durable PostgreSQL `idempotency_keys` via optimistic CAS):** Guarantees zero
 *   duplicate writes even if Redis restarts, handles expired-row CAS takeover, and rejects
 *   key reuse across divergent request bodies (`PAYLOAD_MISMATCH` -> HTTP `409 CONFLICT`).
 */
export async function executeIdempotent<T>(
  options: ExecuteIdempotentOptions<T>,
): Promise<IdempotencyExecutionResult<T>> {
  const storageKey = buildIdempotencyCompositeKey(options.scope);
  const requestHash = computeRequestPayloadHash(options.payload);
  const now = options.now ?? new Date();
  const ttlSeconds = options.ttlSeconds ?? DEFAULT_IDEMPOTENCY_TTL_SEC;
  const ttlMs = ttlSeconds * 1000;
  const expiresAt = new Date(now.getTime() + ttlMs);

  // 1. Tier-1 fast lookup (if configured)
  if (options.tier1Cache) {
    const cached = await options.tier1Cache.get(storageKey);
    if (cached && new Date(cached.expiresAtIso).getTime() > now.getTime()) {
      if (cached.requestHash !== requestHash) {
        return { outcome: 'PAYLOAD_MISMATCH' };
      }
      if (cached.status === 'COMPLETED') {
        return {
          outcome: 'REPLAYED',
          statusCode: cached.statusCode ?? 200,
          response: cached.responseJson as T,
        };
      }
      if (cached.status === 'IN_PROGRESS') {
        return { outcome: 'IN_PROGRESS' };
      }
    }
  }

  // 2. Tier-2 durable PostgreSQL lookup / optimistic CAS claim
  const db: IdempotencyDbLike = options.db ?? (getPrismaClient() as unknown as IdempotencyDbLike);
  let acquired = false;

  const existing = await db.idempotencyKey.findUnique({ where: { key: storageKey } });
  if (existing) {
    if (existing.expiresAt.getTime() <= now.getTime()) {
      // Expired entry: attempt atomic CAS takeover via `expiresAt <= now`
      const takeover = await db.idempotencyKey.updateMany({
        where: { key: storageKey, expiresAt: { lte: now } },
        data: {
          requestHash,
          status: 'IN_PROGRESS',
          statusCode: null,
          responseJson: JSON.parse('null') as Prisma.InputJsonValue,
          expiresAt,
        },
      });
      if (takeover.count === 1) {
        acquired = true;
      }
    } else if (existing.requestHash !== requestHash) {
      return { outcome: 'PAYLOAD_MISMATCH' };
    } else if (existing.status === 'COMPLETED') {
      if (options.tier1Cache) {
        await options.tier1Cache.set(
          storageKey,
          {
            requestHash: existing.requestHash,
            status: 'COMPLETED',
            statusCode: existing.statusCode,
            responseJson: existing.responseJson,
            expiresAtIso: existing.expiresAt.toISOString(),
          },
          Math.max(1, existing.expiresAt.getTime() - now.getTime()),
        );
      }
      return {
        outcome: 'REPLAYED',
        statusCode: existing.statusCode ?? 200,
        response: existing.responseJson as T,
      };
    } else if (existing.status === 'IN_PROGRESS') {
      return { outcome: 'IN_PROGRESS' };
    } else if (existing.status === 'FAILED') {
      // Previous attempt failed transiently with same payload: CAS reclaim FAILED -> IN_PROGRESS
      const reclaim = await db.idempotencyKey.updateMany({
        where: { key: storageKey, status: 'FAILED' },
        data: {
          status: 'IN_PROGRESS',
          statusCode: null,
          expiresAt,
        },
      });
      if (reclaim.count === 1) {
        acquired = true;
      } else {
        return { outcome: 'IN_PROGRESS' };
      }
    }
  }

  if (!acquired) {
    try {
      await db.idempotencyKey.create({
        data: {
          key: storageKey,
          requestHash,
          status: 'IN_PROGRESS',
          expiresAt,
        },
      });
      acquired = true;
    } catch (err) {
      if (!isUniqueConstraintError(err)) {
        throw err;
      }
      // Concurrent race lost: inspect winning row
      const raced = await db.idempotencyKey.findUnique({ where: { key: storageKey } });
      if (!raced || raced.requestHash !== requestHash) {
        return { outcome: raced ? 'PAYLOAD_MISMATCH' : 'IN_PROGRESS' };
      }
      if (raced.status === 'COMPLETED') {
        return {
          outcome: 'REPLAYED',
          statusCode: raced.statusCode ?? 200,
          response: raced.responseJson as T,
        };
      }
      return { outcome: 'IN_PROGRESS' };
    }
  }

  if (options.tier1Cache) {
    await options.tier1Cache.set(
      storageKey,
      {
        requestHash,
        status: 'IN_PROGRESS',
        statusCode: null,
        responseJson: null,
        expiresAtIso: expiresAt.toISOString(),
      },
      ttlMs,
    );
  }

  // 3. Execute handler and persist COMPLETED (or mark FAILED so safe retries can proceed)
  try {
    const { statusCode, response } = await options.handler();
    const serializedResponse = JSON.parse(JSON.stringify(response ?? null)) as Prisma.InputJsonValue;

    await db.idempotencyKey.updateMany({
      where: { key: storageKey, status: 'IN_PROGRESS' },
      data: {
        status: 'COMPLETED',
        statusCode,
        responseJson: serializedResponse,
        expiresAt,
      },
    });

    if (options.tier1Cache) {
      await options.tier1Cache.set(
        storageKey,
        {
          requestHash,
          status: 'COMPLETED',
          statusCode,
          responseJson: serializedResponse,
          expiresAtIso: expiresAt.toISOString(),
        },
        ttlMs,
      );
    }

    return { outcome: 'EXECUTED', statusCode, response };
  } catch (err) {
    await db.idempotencyKey.updateMany({
      where: { key: storageKey, status: 'IN_PROGRESS' },
      data: { status: 'FAILED' },
    });
    if (options.tier1Cache?.delete) {
      await options.tier1Cache.delete(storageKey);
    }
    throw err;
  }
}

/**
 * Error thrown when an optimistic concurrency `version` CAS update (`WHERE id = $1 AND version = $2`)
 * affects `0` rows due to concurrent modification (`03 §7.3`, `AGENTS.md §5` -> HTTP `409 CONFLICT`).
 */
export class OptimisticCasConflictError extends Error {
  public readonly code = 'CONFLICT' as const;
  public readonly entity: string;
  public readonly entityId: string;
  public readonly expectedVersion: number;

  public constructor(entity: string, entityId: string, expectedVersion: number) {
    super(
      `Optimistic concurrency conflict on ${entity} (${entityId}) at expected version ${String(expectedVersion)}`,
    );
    this.name = 'OptimisticCasConflictError';
    this.entity = entity;
    this.entityId = entityId;
    this.expectedVersion = expectedVersion;
  }
}

/**
 * Builds a Prisma `where` clause augmented with `version: expectedVersion` for
 * `updateMany` optimistic CAS state transitions (`03 §7.3`).
 */
export function withExpectedVersion<T extends Record<string, unknown>>(
  where: T,
  expectedVersion: number,
): T & { version: number } {
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) {
    throw new RangeError(`expectedVersion must be an integer >= 1, received ${String(expectedVersion)}`);
  }
  return { ...where, version: expectedVersion };
}

/**
 * Asserts that an optimistic CAS `updateMany` affected exactly 1 row, throwing
 * `OptimisticCasConflictError` (`409 CONFLICT`) on contention loss.
 */
export function assertOptimisticCasApplied(
  result: Prisma.BatchPayload,
  context: { readonly entity: string; readonly entityId: string; readonly expectedVersion: number },
): void {
  if (result.count === 0) {
    throw new OptimisticCasConflictError(
      context.entity,
      context.entityId,
      context.expectedVersion,
    );
  }
}
