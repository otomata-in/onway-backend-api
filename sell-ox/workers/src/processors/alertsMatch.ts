import type { Logger } from '@sellox/config';
import {
  type AlertsMatchJobPayload,
  AlertsMatchJobPayloadSchema,
  type NotificationPushJobPayload,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import {
  type DbQueryExecutor,
  type SavedSearchAlertMatchRow,
  matchSavedSearchesForListing,
} from '@sellox/db';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

export interface AlertsMatchListingSnapshot {
  readonly id: string;
  readonly sellerId: string;
  readonly title: string;
  readonly priceInr: number;
  readonly localityName: string;
  readonly status: string;
}

export interface AlertsMatchNotificationInput {
  readonly userId: string;
  readonly type: 'NEW_MATCH' | 'PRICE_DROP';
  readonly title: string;
  readonly body: string;
  readonly deepLink: string;
  readonly dataJson: Record<string, unknown>;
}

export interface AlertsMatchRepository {
  getListingSnapshot(listingId: string): Promise<AlertsMatchListingSnapshot | null>;
  findMatchingSavedSearches(params: {
    readonly listingId: string;
    readonly matchReason: 'NEW_MATCH' | 'PRICE_DROP';
  }): Promise<readonly SavedSearchAlertMatchRow[]>;
  isBlockedPair(userA: string, userB: string): Promise<boolean>;
  /**
   * Atomically inserts a `SavedSearchMatch` row keyed by `(savedSearchId, listingId)`.
   * Returns `true` if newly inserted, `false` if already existed (deduped).
   */
  recordSavedSearchMatchIfNew(params: {
    readonly savedSearchId: string;
    readonly listingId: string;
    readonly matchReason: 'NEW_MATCH' | 'PRICE_DROP';
    readonly matchedAt: Date;
  }): Promise<boolean>;
  createNotification(input: AlertsMatchNotificationInput): Promise<{ readonly id: string }>;
}

export interface AlertsMatchDeps {
  readonly repo: AlertsMatchRepository;
  readonly enqueuePush: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface AlertsMatchResult {
  readonly listingId: string;
  readonly event: 'NEW_ACTIVE' | 'PRICE_DROP';
  readonly candidateCount: number;
  readonly matchedNewCount: number;
  readonly dedupedCount: number;
  readonly excludedCount: number;
  readonly notificationsCreated: number;
  readonly pushJobsEnqueued: number;
}

function formatInrSimple(amountInr: number): string {
  if (amountInr === 0) {
    return 'Free';
  }
  return `₹${amountInr.toLocaleString('en-IN')}`;
}

/**
 * BullMQ processor for `alerts.match` (`00 §10`, `01 US-10.02`, `03 §6 Q8`, `04 §5.2–5.3`).
 *
 * - Queries Q8 (`matchSavedSearchesForListing`) for active saved searches matching the listing.
 * - Defensively excludes the listing's own seller and bidirectional blocked counterparties.
 * - Deduplicates strictly via `SavedSearchMatch (savedSearchId, listingId)`.
 * - Creates `Notification(NEW_MATCH | PRICE_DROP)` and enqueues `notifications.push`
 *   for `INSTANT` matches with push enabled.
 */
export async function processAlertsMatchJob(
  rawPayload: AlertsMatchJobPayload,
  deps: AlertsMatchDeps,
): Promise<AlertsMatchResult> {
  const payload = AlertsMatchJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const matchReason: 'NEW_MATCH' | 'PRICE_DROP' =
    payload.event === 'PRICE_DROP' ? 'PRICE_DROP' : 'NEW_MATCH';

  const listing = await deps.repo.getListingSnapshot(payload.listingId);
  if (!listing || listing.status !== 'ACTIVE') {
    deps.logger?.info(
      { listingId: payload.listingId, status: listing?.status ?? 'MISSING' },
      'alerts.match skipped: listing not ACTIVE',
    );
    return {
      listingId: payload.listingId,
      event: payload.event,
      candidateCount: 0,
      matchedNewCount: 0,
      dedupedCount: 0,
      excludedCount: 0,
      notificationsCreated: 0,
      pushJobsEnqueued: 0,
    };
  }

  const candidates = await deps.repo.findMatchingSavedSearches({
    listingId: payload.listingId,
    matchReason,
  });

  let matchedNewCount = 0;
  let dedupedCount = 0;
  let excludedCount = 0;
  let notificationsCreated = 0;
  let pushJobsEnqueued = 0;

  const newPriceInr = payload.newPriceInr ?? listing.priceInr;
  const oldPriceInr = payload.oldPriceInr;
  const dropPct =
    matchReason === 'PRICE_DROP' && oldPriceInr !== undefined && oldPriceInr > 0
      ? Math.max(1, Math.round(((oldPriceInr - newPriceInr) / oldPriceInr) * 100))
      : undefined;

  for (const match of candidates) {
    // Defensive self-match & bidirectional block exclusion (in addition to Q8 SQL filter)
    if (match.userId === listing.sellerId) {
      excludedCount += 1;
      continue;
    }

    const blocked = await deps.repo.isBlockedPair(match.userId, listing.sellerId);
    if (blocked) {
      excludedCount += 1;
      continue;
    }

    if (matchReason === 'PRICE_DROP' && !match.priceDropEnabled) {
      excludedCount += 1;
      continue;
    }

    const inserted = await deps.repo.recordSavedSearchMatchIfNew({
      savedSearchId: match.savedSearchId,
      listingId: listing.id,
      matchReason,
      matchedAt: now,
    });

    if (!inserted) {
      dedupedCount += 1;
      continue;
    }

    matchedNewCount += 1;

    // DAILY/WEEKLY matches are accumulated in `saved_search_matches` and dispatched by `alerts.digest`.
    if (match.alertFrequency !== 'INSTANT') {
      continue;
    }

    const deepLink = `sellox://listing/${listing.id}`;
    const priceFormatted = formatInrSimple(newPriceInr);
    const oldPriceFormatted = oldPriceInr !== undefined ? formatInrSimple(oldPriceInr) : priceFormatted;

    const templateVars: Record<string, string | number> =
      matchReason === 'PRICE_DROP'
        ? {
            searchName: match.savedSearchName,
            title: listing.title,
            dropPct: dropPct ?? 0,
            newPrice: priceFormatted,
            oldPrice: oldPriceFormatted,
            listingId: listing.id,
            savedSearchId: match.savedSearchId,
          }
        : {
            searchName: match.savedSearchName,
            title: listing.title,
            priceFormatted,
            locality: listing.localityName,
            listingId: listing.id,
            savedSearchId: match.savedSearchId,
          };

    const notifTitle =
      matchReason === 'PRICE_DROP'
        ? `Price dropped ${dropPct ?? 0}%`
        : `New match: ${match.savedSearchName}`;
    const notifBody =
      matchReason === 'PRICE_DROP'
        ? `${listing.title} is now ${priceFormatted} (was ${oldPriceFormatted})`
        : `${listing.title} · ${priceFormatted} in ${listing.localityName}`;

    const created = await deps.repo.createNotification({
      userId: match.userId,
      type: matchReason,
      title: notifTitle,
      body: notifBody,
      deepLink,
      dataJson: {
        listingId: listing.id,
        savedSearchId: match.savedSearchId,
        templateVars,
      },
    });
    notificationsCreated += 1;

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(match.userId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: created.id,
          type: matchReason,
          title: notifTitle,
          body: notifBody,
          deepLink,
          createdAt: now.toISOString(),
        },
      });
    }

    if (match.pushEnabled) {
      await deps.enqueuePush({
        notificationId: created.id,
        userId: match.userId,
        type: matchReason,
        templateVars,
        deepLink,
        collapseKey:
          matchReason === 'PRICE_DROP'
            ? `price_${listing.id}`
            : `match_${match.savedSearchId}`,
        bypassQuietHours: false,
      });
      pushJobsEnqueued += 1;
    }
  }

  deps.logger?.info(
    {
      listingId: payload.listingId,
      event: payload.event,
      candidateCount: candidates.length,
      matchedNewCount,
      dedupedCount,
      excludedCount,
      notificationsCreated,
      pushJobsEnqueued,
    },
    'Completed alerts.match job',
  );

  return {
    listingId: payload.listingId,
    event: payload.event,
    candidateCount: candidates.length,
    matchedNewCount,
    dedupedCount,
    excludedCount,
    notificationsCreated,
    pushJobsEnqueued,
  };
}

/**
 * Minimal structural Prisma client contract for `createPrismaAlertsMatchRepository`.
 */
export interface PrismaAlertsMatchClientLike extends DbQueryExecutor {
  readonly listing: {
    findUnique(args: {
      where: { id: string };
      select: {
        id: true;
        sellerId: true;
        title: true;
        priceInr: true;
        localityName: true;
        status: true;
      };
    }): Promise<AlertsMatchListingSnapshot | null>;
  };
  readonly block: {
    findFirst(args: {
      where: {
        OR: Array<{ blockerId: string; blockedId: string }>;
      };
      select: { blockerId: true };
    }): Promise<{ blockerId: string } | null>;
  };
  readonly savedSearchMatch: {
    create(args: {
      data: {
        savedSearchId: string;
        listingId: string;
        notifiedAt: Date | null;
      };
    }): Promise<unknown>;
  };
  readonly notification: {
    create(args: {
      data: {
        userId: string;
        type: 'NEW_MATCH' | 'PRICE_DROP';
        title: string;
        body: string;
        deepLink: string;
        dataJson: Record<string, unknown>;
      };
      select: { id: true };
    }): Promise<{ id: string }>;
  };
}

export function createPrismaAlertsMatchRepository(
  prisma: PrismaAlertsMatchClientLike,
): AlertsMatchRepository {
  return {
    getListingSnapshot(listingId) {
      return prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          sellerId: true,
          title: true,
          priceInr: true,
          localityName: true,
          status: true,
        },
      });
    },

    findMatchingSavedSearches({ listingId, matchReason }) {
      return matchSavedSearchesForListing(
        {
          listingId,
          matchReason,
          skipExistingMatches: true,
        },
        prisma,
      );
    },

    async isBlockedPair(userA, userB) {
      const found = await prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: userA, blockedId: userB },
            { blockerId: userB, blockedId: userA },
          ],
        },
        select: { blockerId: true },
      });
      return found !== null;
    },

    async recordSavedSearchMatchIfNew({ savedSearchId, listingId }) {
      try {
        await prisma.savedSearchMatch.create({
          data: {
            savedSearchId,
            listingId,
            notifiedAt: null,
          },
        });
        return true;
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'P2002') {
          return false;
        }
        throw err;
      }
    },

    createNotification(input) {
      return prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          deepLink: input.deepLink,
          dataJson: input.dataJson,
        },
        select: { id: true },
      });
    },
  };
}
