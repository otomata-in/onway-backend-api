import type { Logger } from '@sellox/config';
import {
  type AlertsDigestJobPayload,
  AlertsDigestJobPayloadSchema,
  type NotificationPushJobPayload,
} from '@sellox/contracts/core';

export interface PendingDigestMatchRow {
  readonly matchId: string;
  readonly savedSearchId: string;
  readonly savedSearchName: string;
  readonly userId: string;
  readonly language: 'en' | 'ml';
  readonly listingId: string;
  readonly listingTitle: string;
  readonly priceInr: number;
  readonly localityName: string;
  readonly pushEnabled: boolean;
}

export interface AlertsDigestRepository {
  findPendingDigestMatches(params: {
    readonly frequency: 'DAILY' | 'WEEKLY';
    readonly windowStart: Date;
    readonly windowEnd: Date;
  }): Promise<readonly PendingDigestMatchRow[]>;
  createDigestNotification(input: {
    readonly userId: string;
    readonly title: string;
    readonly body: string;
    readonly deepLink: string;
    readonly dataJson: Record<string, unknown>;
  }): Promise<{ readonly id: string }>;
  markMatchesNotified(params: {
    readonly matchIds: readonly string[];
    readonly notifiedAt: Date;
  }): Promise<number>;
}

export interface AlertsDigestDeps {
  readonly repo: AlertsDigestRepository;
  readonly enqueuePush: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface AlertsDigestResult {
  readonly frequency: 'DAILY' | 'WEEKLY';
  readonly usersNotified: number;
  readonly totalMatchesDigested: number;
  readonly pushJobsEnqueued: number;
}

/**
 * BullMQ processor for `alerts.digest` (`00 §10`, `01 US-10.02`, `04 §5.2–5.3`).
 *
 * Groups pending `SavedSearchMatch` rows for `DAILY` (08:00 IST) or `WEEKLY` subscribers
 * per user so each user receives a single consolidated digest notification & push.
 */
export async function processAlertsDigestJob(
  rawPayload: AlertsDigestJobPayload,
  deps: AlertsDigestDeps,
): Promise<AlertsDigestResult> {
  const payload = AlertsDigestJobPayloadSchema.parse(rawPayload);
  const windowStart = new Date(payload.windowStartIso);
  const windowEnd = new Date(payload.windowEndIso);
  const now = deps.now ? deps.now() : new Date();
  const dateTag = payload.windowEndIso.slice(0, 10);

  const pending = await deps.repo.findPendingDigestMatches({
    frequency: payload.frequency,
    windowStart,
    windowEnd,
  });

  if (pending.length === 0) {
    return {
      frequency: payload.frequency,
      usersNotified: 0,
      totalMatchesDigested: 0,
      pushJobsEnqueued: 0,
    };
  }

  // Group all pending matches by userId so each subscriber receives exactly one digest push
  const byUser = new Map<string, PendingDigestMatchRow[]>();
  for (const row of pending) {
    const existing = byUser.get(row.userId);
    if (existing) {
      existing.push(row);
    } else {
      byUser.set(row.userId, [row]);
    }
  }

  let usersNotified = 0;
  let totalMatchesDigested = 0;
  let pushJobsEnqueued = 0;

  for (const [userId, userMatches] of byUser.entries()) {
    const first = userMatches[0]!;
    const uniqueSearchNames = Array.from(new Set(userMatches.map((m) => m.savedSearchName)));
    const count = userMatches.length;
    const isMl = first.language === 'ml';

    const title = isMl
      ? `${payload.frequency === 'DAILY' ? 'ഇന്നത്തെ' : 'ആഴ്ചയിലെ'} ${count} പുതിയ പൊരുത്തങ്ങൾ`
      : `${count} new ${payload.frequency === 'DAILY' ? 'daily' : 'weekly'} saved-search ${count === 1 ? 'match' : 'matches'}`;

    const searchSummary = uniqueSearchNames.slice(0, 3).join(', ');
    const moreSuffix = uniqueSearchNames.length > 3 ? ` +${uniqueSearchNames.length - 3}` : '';
    const body = isMl
      ? `${searchSummary}${moreSuffix} എന്നിവയിൽ ${count} പുതിയ പരസ്യങ്ങൾ കണ്ടെത്തി.`
      : `${count} new ${count === 1 ? 'listing' : 'listings'} across ${searchSummary}${moreSuffix}.`;

    const deepLink =
      count === 1
        ? `sellox://listing/${first.listingId}`
        : 'sellox://notifications';

    const created = await deps.repo.createDigestNotification({
      userId,
      title,
      body,
      deepLink,
      dataJson: {
        frequency: payload.frequency,
        matchCount: count,
        savedSearchIds: Array.from(new Set(userMatches.map((m) => m.savedSearchId))),
        listingIds: userMatches.map((m) => m.listingId),
        dateTag,
      },
    });

    await deps.repo.markMatchesNotified({
      matchIds: userMatches.map((m) => m.matchId),
      notifiedAt: now,
    });

    usersNotified += 1;
    totalMatchesDigested += count;

    if (first.pushEnabled) {
      await deps.enqueuePush({
        notificationId: created.id,
        userId,
        type: 'SYSTEM',
        templateVars: {
          title,
          body,
          notificationId: created.id,
        },
        deepLink,
        collapseKey: `digest_${payload.frequency.toLowerCase()}_${dateTag}`,
        bypassQuietHours: false,
      });
      pushJobsEnqueued += 1;
    }
  }

  deps.logger?.info(
    {
      frequency: payload.frequency,
      usersNotified,
      totalMatchesDigested,
      pushJobsEnqueued,
    },
    'Completed alerts.digest job',
  );

  return {
    frequency: payload.frequency,
    usersNotified,
    totalMatchesDigested,
    pushJobsEnqueued,
  };
}
