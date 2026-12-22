import type { Logger } from '@sellox/config';
import {
  type ListingExpireJobPayload,
  ListingExpireJobPayloadSchema,
  type NotificationPushJobPayload,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

export interface ExpiringListingRow {
  readonly id: string;
  readonly sellerId: string;
  readonly title: string;
  readonly expiresAt: Date;
}

export interface ListingExpireRepository {
  /**
   * Finds `ACTIVE` listings with `expiresAt` in `(now, now + leadDays]` that have NOT yet
   * received a `-3d` expiry reminder (`expiryReminderSentAt IS NULL`).
   */
  findListingsApproachingExpiry(params: {
    readonly now: Date;
    readonly reminderCutoff: Date;
    readonly limit: number;
  }): Promise<readonly ExpiringListingRow[]>;
  /** Marks reminder sent atomically; returns `true` only once per listing. */
  markExpiryReminderSent(params: {
    readonly listingId: string;
    readonly sentAt: Date;
  }): Promise<boolean>;
  /** Finds `ACTIVE` listings where `expiresAt <= now`. */
  findPastDueActiveListings(params: {
    readonly now: Date;
    readonly limit: number;
  }): Promise<readonly ExpiringListingRow[]>;
  /** Atomically transitions `ACTIVE -> EXPIRED` via CAS; returns `true` on transition win. */
  expireActiveListingCas(params: {
    readonly listingId: string;
    readonly expiredAt: Date;
  }): Promise<boolean>;
  createNotification(input: {
    readonly userId: string;
    readonly type: 'LISTING_EXPIRING' | 'LISTING_EXPIRED';
    readonly title: string;
    readonly body: string;
    readonly deepLink: string;
    readonly dataJson: Record<string, unknown>;
  }): Promise<{ readonly id: string }>;
}

export interface ListingExpireDeps {
  readonly repo: ListingExpireRepository;
  readonly enqueuePush: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface ListingExpireResult {
  readonly remindersScanned: number;
  readonly remindersSent: number;
  readonly expiredScanned: number;
  readonly expiredCount: number;
  readonly socketEventsEmitted: number;
  readonly pushJobsEnqueued: number;
}

/**
 * BullMQ processor for `listing.expire` (`00 §10`, `01 US-07.03`, `04 §5.2`, `04 §6`).
 *
 * Runs hourly (`0 * * * *`):
 * 1. Sends `LISTING_EXPIRING` once per listing at `-reminderLeadDays` (default `-3d`).
 * 2. Transitions past-due `ACTIVE` listings to `EXPIRED` via CAS.
 * 3. Emits `listing:status_changed` via Redis Emitter and enqueues `LISTING_EXPIRED` push.
 */
export async function processListingExpireJob(
  rawPayload: ListingExpireJobPayload,
  deps: ListingExpireDeps,
): Promise<ListingExpireResult> {
  const payload = ListingExpireJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date(payload.scheduledAtIso);
  const reminderCutoff = new Date(now.getTime() + payload.reminderLeadDays * 86_400_000);

  let remindersSent = 0;
  let expiredCount = 0;
  let socketEventsEmitted = 0;
  let pushJobsEnqueued = 0;

  // 1. -3d expiry reminders (sent once per listing)
  const approaching = await deps.repo.findListingsApproachingExpiry({
    now,
    reminderCutoff,
    limit: payload.batchLimit,
  });

  for (const listing of approaching) {
    const claimed = await deps.repo.markExpiryReminderSent({
      listingId: listing.id,
      sentAt: now,
    });
    if (!claimed) {
      continue;
    }

    const deepLink = 'sellox://me/listings';
    const notif = await deps.repo.createNotification({
      userId: listing.sellerId,
      type: 'LISTING_EXPIRING',
      title: `Listing expires in ${payload.reminderLeadDays} days`,
      body: `Renew ${listing.title} for free to keep getting leads`,
      deepLink,
      dataJson: {
        listingId: listing.id,
        expiresAt: listing.expiresAt.toISOString(),
        reminderLeadDays: payload.reminderLeadDays,
      },
    });

    await deps.enqueuePush({
      notificationId: notif.id,
      userId: listing.sellerId,
      type: 'LISTING_EXPIRING',
      templateVars: {
        listingTitle: listing.title,
        listingId: listing.id,
      },
      deepLink,
      collapseKey: `expiring_${listing.id}`,
      bypassQuietHours: false,
    });

    remindersSent += 1;
    pushJobsEnqueued += 1;
  }

  // 2. Past-due ACTIVE -> EXPIRED transitions
  const pastDue = await deps.repo.findPastDueActiveListings({
    now,
    limit: payload.batchLimit,
  });

  for (const listing of pastDue) {
    const transitioned = await deps.repo.expireActiveListingCas({
      listingId: listing.id,
      expiredAt: now,
    });
    if (!transitioned) {
      continue;
    }

    expiredCount += 1;

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(listing.sellerId, RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, {
        listingId: listing.id,
        status: 'EXPIRED',
        reason: 'Listing TTL elapsed',
      });
      socketEventsEmitted += 1;
    }

    const deepLink = 'sellox://me/listings';
    const notif = await deps.repo.createNotification({
      userId: listing.sellerId,
      type: 'LISTING_EXPIRED',
      title: 'Listing expired',
      body: `${listing.title} is no longer visible. Renew anytime.`,
      deepLink,
      dataJson: {
        listingId: listing.id,
        expiredAt: now.toISOString(),
      },
    });

    await deps.enqueuePush({
      notificationId: notif.id,
      userId: listing.sellerId,
      type: 'LISTING_EXPIRED',
      templateVars: {
        listingTitle: listing.title,
        listingId: listing.id,
      },
      deepLink,
      collapseKey: `expired_${listing.id}`,
      bypassQuietHours: false,
    });
    pushJobsEnqueued += 1;
  }

  deps.logger?.info(
    {
      remindersScanned: approaching.length,
      remindersSent,
      expiredScanned: pastDue.length,
      expiredCount,
      socketEventsEmitted,
      pushJobsEnqueued,
    },
    'Completed listing.expire hourly sweep',
  );

  return {
    remindersScanned: approaching.length,
    remindersSent,
    expiredScanned: pastDue.length,
    expiredCount,
    socketEventsEmitted,
    pushJobsEnqueued,
  };
}
