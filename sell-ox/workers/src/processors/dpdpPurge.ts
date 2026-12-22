import type { Logger } from '@sellox/config';
import {
  type MediaPurgeJobPayload,
  MediaPurgeJobPayloadSchema,
} from '@sellox/contracts/core';
import type { WorkerRedisClientLike } from '../lib/redis.js';
import type { DeleteObjectsFailure, WorkerS3Adapter } from '../lib/s3.js';

export interface DpdpPurgeDeps {
  readonly s3: WorkerS3Adapter;
  readonly redis?: WorkerRedisClientLike;
  /**
   * Optional lookup returning object keys that MUST be preserved (e.g. tied to
   * completed/sold transactions or active legal/audit holds).
   */
  readonly getProtectedSoldObjectKeys?: (keys: readonly string[]) => Promise<ReadonlySet<string>>;
  /**
   * Optional key enumerator for erased account Redis cache/session/quota cleanup.
   * When omitted, canonical user-scoped cache keys are deleted directly.
   */
  readonly listUserRedisKeys?: (userId: string) => Promise<readonly string[]>;
  readonly logger?: Logger;
}

export interface DpdpPurgeResult {
  readonly reason: MediaPurgeJobPayload['reason'];
  readonly userId: string | null;
  readonly requestedKeysCount: number;
  readonly protectedSoldKeysCount: number;
  readonly deletedS3Count: number;
  readonly deletedRedisKeysCount: number;
  readonly s3Errors: readonly DeleteObjectsFailure[];
}

/**
 * BullMQ processor for `media.purge` / DPDP erasure cleanup (`03 §8.4`, `11 §10.3`).
 *
 * - Deletes non-sold R2/S3 objects specified in `objectKeys`.
 * - Preserves objects tied to sold/retained transactions when `getProtectedSoldObjectKeys`
 *   marks them protected (or `preserveAuditHashes` is enforced by policy).
 * - Clears Redis keys (session, PAT cache, quota keys) for erased accounts (`userId`).
 */
export async function processDpdpPurgeJob(
  rawPayload: MediaPurgeJobPayload,
  deps: DpdpPurgeDeps,
): Promise<DpdpPurgeResult> {
  const payload = MediaPurgeJobPayloadSchema.parse(rawPayload);
  const uniqueKeys = Array.from(
    new Set(payload.objectKeys.map((k) => k.trim().replace(/^\/+/, '')).filter((k) => k.length > 0)),
  );

  const protectedSet = deps.getProtectedSoldObjectKeys
    ? await deps.getProtectedSoldObjectKeys(uniqueKeys)
    : new Set<string>();

  const keysToDelete = uniqueKeys.filter((key) => !protectedSet.has(key));
  const protectedSoldKeysCount = uniqueKeys.length - keysToDelete.length;

  let deletedS3Count = 0;
  let s3Errors: readonly DeleteObjectsFailure[] = [];

  if (keysToDelete.length > 0) {
    const deletion = await deps.s3.deleteObjects(keysToDelete);
    deletedS3Count = deletion.deletedCount;
    s3Errors = deletion.errors;
    if (s3Errors.length > 0) {
      deps.logger?.warn(
        { errorCount: s3Errors.length, reason: payload.reason },
        'dpdpPurge encountered partial S3 deletion errors',
      );
    }
  }

  let deletedRedisKeysCount = 0;
  if (deps.redis && payload.userId) {
    const userId = payload.userId;
    const defaultUserKeys = [
      `user:session:${userId}`,
      `user:profile:${userId}`,
      `auth:user:${userId}`,
      `rl:user:${userId}`,
    ];
    const discoveredKeys = deps.listUserRedisKeys
      ? await deps.listUserRedisKeys(userId)
      : [];
    const allRedisKeys = Array.from(new Set([...defaultUserKeys, ...discoveredKeys]));

    if (allRedisKeys.length > 0) {
      deletedRedisKeysCount = await deps.redis.del(...allRedisKeys);
    }
  }

  deps.logger?.info(
    {
      reason: payload.reason,
      userId: payload.userId ?? null,
      requestedKeysCount: uniqueKeys.length,
      protectedSoldKeysCount,
      deletedS3Count,
      deletedRedisKeysCount,
      s3ErrorCount: s3Errors.length,
    },
    'Completed media.purge / DPDP cleanup job',
  );

  return {
    reason: payload.reason,
    userId: payload.userId ?? null,
    requestedKeysCount: uniqueKeys.length,
    protectedSoldKeysCount,
    deletedS3Count,
    deletedRedisKeysCount,
    s3Errors,
  };
}
