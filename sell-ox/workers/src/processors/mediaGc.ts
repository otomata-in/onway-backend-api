import type { Logger } from '@sellox/config';
import {
  type MediaGcJobPayload,
  MediaGcJobPayloadSchema,
} from '@sellox/contracts/core';
import type { DeleteObjectsFailure, WorkerS3Adapter } from '../lib/s3.js';

/** Default retention window before abandoned `UPLOADING` media rows are garbage collected. */
export const MEDIA_GC_UPLOADING_MAX_AGE_HOURS = 24;

export interface StaleUploadingMediaRow {
  readonly id: string;
  readonly objectKeyRaw: string;
  readonly createdAt: Date;
}

export interface MediaGcRepository {
  findStaleUploadingMedia(params: {
    readonly olderThan: Date;
    readonly limit: number;
  }): Promise<readonly StaleUploadingMediaRow[]>;
  deleteMediaRows(params: { readonly ids: readonly string[] }): Promise<number>;
}

export interface MediaGcDeps {
  readonly s3: WorkerS3Adapter;
  readonly repo: MediaGcRepository;
  readonly logger?: Logger;
  readonly maxAgeHours?: number;
  readonly now?: () => Date;
}

export interface MediaGcResult {
  readonly dryRun: boolean;
  readonly cutoffIso: string;
  readonly scannedCount: number;
  readonly candidateIds: readonly string[];
  readonly deletedS3Count: number;
  readonly deletedDbCount: number;
  readonly s3Errors: readonly DeleteObjectsFailure[];
}

/**
 * Executes a `media.gc` orphan sweep job (`04 §3.5`, `04 §5.2`):
 * - Finds `ListingMedia` rows stuck in `UPLOADING` older than `24h` (configurable).
 * - Deletes corresponding raw S3/R2 objects (e.g. `raw/` / `/orig`) when present.
 * - Removes the orphan DB rows in bulk.
 */
export async function processMediaGcJob(
  rawPayload: MediaGcJobPayload,
  deps: MediaGcDeps,
): Promise<MediaGcResult> {
  const payload = MediaGcJobPayloadSchema.parse(rawPayload);
  const referenceDate = deps.now ? deps.now() : new Date(payload.scheduledAtIso);
  const maxAgeHours = deps.maxAgeHours ?? MEDIA_GC_UPLOADING_MAX_AGE_HOURS;
  const cutoff = new Date(referenceDate.getTime() - maxAgeHours * 3_600_000);

  const staleRows = await deps.repo.findStaleUploadingMedia({
    olderThan: cutoff,
    limit: payload.batchLimit,
  });

  if (staleRows.length === 0) {
    return {
      dryRun: payload.dryRun,
      cutoffIso: cutoff.toISOString(),
      scannedCount: 0,
      candidateIds: [],
      deletedS3Count: 0,
      deletedDbCount: 0,
      s3Errors: [],
    };
  }

  const candidateIds = staleRows.map((row) => row.id);
  const objectKeys = staleRows
    .map((row) => row.objectKeyRaw.trim())
    .filter((key) => key.length > 0);

  if (payload.dryRun) {
    deps.logger?.info(
      {
        dryRun: true,
        cutoffIso: cutoff.toISOString(),
        candidateCount: candidateIds.length,
      },
      'media.gc dry-run identified stale UPLOADING media orphans',
    );
    return {
      dryRun: true,
      cutoffIso: cutoff.toISOString(),
      scannedCount: staleRows.length,
      candidateIds,
      deletedS3Count: 0,
      deletedDbCount: 0,
      s3Errors: [],
    };
  }

  let deletedS3Count = 0;
  let s3Errors: readonly DeleteObjectsFailure[] = [];

  if (objectKeys.length > 0) {
    const deletion = await deps.s3.deleteObjects(objectKeys);
    deletedS3Count = deletion.deletedCount;
    s3Errors = deletion.errors;
    if (s3Errors.length > 0) {
      deps.logger?.warn(
        { errorCount: s3Errors.length, sampleErrors: s3Errors.slice(0, 5) },
        'media.gc encountered partial S3 deletion errors',
      );
    }
  }

  const deletedDbCount = await deps.repo.deleteMediaRows({ ids: candidateIds });

  deps.logger?.info(
    {
      cutoffIso: cutoff.toISOString(),
      scannedCount: staleRows.length,
      deletedS3Count,
      deletedDbCount,
      s3ErrorCount: s3Errors.length,
    },
    'Completed media.gc orphan sweep',
  );

  return {
    dryRun: false,
    cutoffIso: cutoff.toISOString(),
    scannedCount: staleRows.length,
    candidateIds,
    deletedS3Count,
    deletedDbCount,
    s3Errors,
  };
}

/**
 * Minimal structural Prisma client contract for `createPrismaMediaGcRepository`.
 */
export interface PrismaMediaGcClientLike {
  readonly listingMedia: {
    findMany(args: {
      where: {
        status: 'UPLOADING';
        createdAt: { lt: Date };
      };
      select: {
        id: true;
        objectKeyRaw: true;
        createdAt: true;
      };
      orderBy: { createdAt: 'asc' };
      take: number;
    }): Promise<readonly StaleUploadingMediaRow[]>;
    deleteMany(args: {
      where: {
        id: { in: string[] };
        status: 'UPLOADING';
      };
    }): Promise<{ count: number }>;
  };
}

/**
 * Creates a `MediaGcRepository` backed by Prisma 6 `listingMedia`.
 */
export function createPrismaMediaGcRepository(
  prisma: PrismaMediaGcClientLike,
): MediaGcRepository {
  return {
    findStaleUploadingMedia({ olderThan, limit }) {
      return prisma.listingMedia.findMany({
        where: {
          status: 'UPLOADING',
          createdAt: { lt: olderThan },
        },
        select: {
          id: true,
          objectKeyRaw: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
        take: limit,
      });
    },

    async deleteMediaRows({ ids }) {
      if (ids.length === 0) {
        return 0;
      }
      const result = await prisma.listingMedia.deleteMany({
        where: {
          id: { in: [...ids] },
          status: 'UPLOADING',
        },
      });
      return result.count;
    },
  };
}
