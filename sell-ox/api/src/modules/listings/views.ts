import crypto from 'node:crypto';
import type { PrismaClient } from '@sellox/db';
import type { RedisLike } from '../../plugins/redis.js';

/** Default Redis dedup window for unique listing view counting (6 hours). */
export const VIEW_DEDUP_TTL_SEC = 6 * 60 * 60;

export interface RecordViewInput {
  readonly listingId: string;
  readonly viewerId?: string | null;
  readonly sessionHint?: string | null;
  readonly ip?: string | null;
  readonly userAgent?: string | null;
  readonly now?: Date;
}

export interface ListingViewRecorderDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly dedupTtlSec?: number;
}

function toUtcDayStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function buildViewerSessionKey(input: {
  readonly viewerId?: string | null;
  readonly sessionHint?: string | null;
  readonly ip?: string | null;
  readonly userAgent?: string | null;
}): string {
  if (input.viewerId && input.viewerId.trim().length > 0) {
    return `u:${input.viewerId.trim()}`;
  }
  const seed = [
    input.sessionHint?.trim() ?? '',
    input.ip?.trim() ?? '',
    input.userAgent?.trim() ?? '',
  ].join('|');
  const hash = crypto.createHash('sha256').update(seed || 'anon').digest('hex').slice(0, 24);
  return `a:${hash}`;
}

export function buildListingViewDedupKey(listingId: string, viewerKey: string): string {
  return `listing:view:${listingId}:${viewerKey}`;
}

export class ListingViewRecorder {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly dedupTtlSec: number;

  constructor(deps: ListingViewRecorderDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.dedupTtlSec = deps.dedupTtlSec ?? VIEW_DEDUP_TTL_SEC;
  }

  /**
   * Deduplicates listing views per viewer session using Redis (`SET NX EX`),
   * and atomically increments `listing_stats_daily.views_count` + `listings.views_count`.
   */
  public async recordView(input: RecordViewInput): Promise<{ readonly counted: boolean }> {
    const viewerKey = buildViewerSessionKey({
      viewerId: input.viewerId,
      sessionHint: input.sessionHint,
      ip: input.ip,
      userAgent: input.userAgent,
    });
    const dedupKey = buildListingViewDedupKey(input.listingId, viewerKey);

    const acquired = await this.redis.set(dedupKey, '1', 'EX', this.dedupTtlSec, 'NX');
    if (acquired !== 'OK') {
      return { counted: false };
    }

    const day = toUtcDayStart(input.now ?? new Date());

    await this.prisma.$transaction(async (tx) => {
      await tx.listingStatsDaily.upsert({
        where: {
          listingId_day: {
            listingId: input.listingId,
            day,
          },
        },
        create: {
          listingId: input.listingId,
          day,
          viewsCount: 1,
          savesCount: 0,
          chatsCount: 0,
          callsCount: 0,
        },
        update: {
          viewsCount: { increment: 1 },
        },
      });

      await tx.listing.update({
        where: { id: input.listingId },
        data: {
          viewsCount: { increment: 1 },
        },
        select: { id: true },
      });
    });

    return { counted: true };
  }
}
