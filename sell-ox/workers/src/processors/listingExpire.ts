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

const STALE_SCHEDULED_AT_THRESHOLD_MS = 15 * 60_000;

function resolveEffectiveNow(scheduledAtIso: string | undefined, injectedNow?: () => Date): Date {
  if (injectedNow) {
    return injectedNow();
  }
  const liveNow = new Date();
  if (!scheduledAtIso) {
    return liveNow;
  }
  const parsed = new Date(scheduledAtIso);
  if (
    Number.isNaN(parsed.getTime()) ||
    liveNow.getTime() - parsed.getTime() > STALE_SCHEDULED_AT_THRESHOLD_MS
  ) {
    return liveNow;
  }
  return parsed;
}

/**
 * BullMQ processor for `listing.expire` (`00 §10`, `01 US-07.03`, `04 §5.2`, `04 §6`).
 *
 * Runs hourly (`0 * * * *`):
 * 1. Transitions past-due `ACTIVE` listings to `EXPIRED` via CAS, emits `listing:status_changed`
 *    and `notification:new`, and enqueues `LISTING_EXPIRED` push.
 * 2. Sends `LISTING_EXPIRING` once per listing at `-reminderLeadDays` (default `-3d`),
 *    emits `notification:new`, and enqueues `LISTING_EXPIRING` push.
 */
export async function processListingExpireJob(
  rawPayload: ListingExpireJobPayload,
  deps: ListingExpireDeps,
): Promise<ListingExpireResult> {
  const payload = ListingExpireJobPayloadSchema.parse(rawPayload);
  const now = resolveEffectiveNow(payload.scheduledAtIso, deps.now);
  const reminderCutoff = new Date(now.getTime() + payload.reminderLeadDays * 86_400_000);

  let remindersSent = 0;
  let expiredCount = 0;
  let socketEventsEmitted = 0;
  let pushJobsEnqueued = 0;

  // 1. Past-due ACTIVE -> EXPIRED transitions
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
    const expiredTitle = 'Listing expired';
    const expiredBody = `${listing.title} is no longer visible. Renew anytime.`;
    const notif = await deps.repo.createNotification({
      userId: listing.sellerId,
      type: 'LISTING_EXPIRED',
      title: expiredTitle,
      body: expiredBody,
      deepLink,
      dataJson: {
        listingId: listing.id,
        expiredAt: now.toISOString(),
      },
    });

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(listing.sellerId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: notif.id,
          type: 'LISTING_EXPIRED',
          title: expiredTitle,
          body: expiredBody,
          deepLink,
          createdAt: now.toISOString(),
        },
      });
    }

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

  // 2. -3d expiry reminders (sent once per listing)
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
    const expiringTitle = `Listing expires in ${payload.reminderLeadDays} days`;
    const expiringBody = `Renew ${listing.title} for free to keep getting leads`;
    const notif = await deps.repo.createNotification({
      userId: listing.sellerId,
      type: 'LISTING_EXPIRING',
      title: expiringTitle,
      body: expiringBody,
      deepLink,
      dataJson: {
        listingId: listing.id,
        expiresAt: listing.expiresAt.toISOString(),
        reminderLeadDays: payload.reminderLeadDays,
      },
    });

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(listing.sellerId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: notif.id,
          type: 'LISTING_EXPIRING',
          title: expiringTitle,
          body: expiringBody,
          deepLink,
          createdAt: now.toISOString(),
        },
      });
    }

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
