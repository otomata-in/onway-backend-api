import type { Logger } from '@sellox/config';
import { renderNotificationTemplate } from '@sellox/config/i18n';
import {
  type Language,
  type NotificationPushJobPayload,
  NotificationPushJobPayloadSchema,
  RT_SERVER_EVENTS,
  type VisitStatus,
} from '@sellox/contracts/core';
import { z } from 'zod';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';
import { IST_OFFSET_MINUTES } from './notificationsPush.js';

export const VISIT_REMINDER_QUEUE_NAME = 'visit.reminder' as const;
export const VISIT_REMINDER_DEFAULT_LEAD_MINUTES = 120 as const;
export const VISIT_REMINDER_DEFAULT_BATCH_LIMIT = 500 as const;

export const VisitReminderJobPayloadSchema = z
  .object({
    visitId: z.string().uuid().optional(),
    scheduledAtIso: z.string().datetime().optional(),
    leadMinutes: z.number().int().min(15).max(360).default(VISIT_REMINDER_DEFAULT_LEAD_MINUTES),
    batchLimit: z.number().int().min(1).max(5000).default(VISIT_REMINDER_DEFAULT_BATCH_LIMIT),
  })
  .superRefine((payload, ctx) => {
    if (payload.visitId === undefined && payload.scheduledAtIso === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledAtIso'],
        message:
          'VisitReminderJobPayload requires either visitId (single visit job) or scheduledAtIso (periodic sweep)',
      });
    }
  });

export type VisitReminderJobPayload = z.input<typeof VisitReminderJobPayloadSchema>;
export type ParsedVisitReminderJobPayload = z.output<typeof VisitReminderJobPayloadSchema>;

/**
 * Forbidden coordinate / raw-pin keys that MUST NEVER appear in push payloads or notification data.
 */
export const FORBIDDEN_PUSH_COORDINATE_KEYS = [
  'lat',
  'lng',
  'lon',
  'latitude',
  'longitude',
  'point',
  'revealedPoint',
  'revealedLat',
  'revealedLng',
  'exactLat',
  'exactLng',
  'coordinates',
  'customLocation',
  'gps',
] as const;

/**
 * Matches decimal GPS coordinate pairs (e.g. `8.558123, 76.881642` or `lat: 9.9816`)
 * or Google Maps raw coordinate query URLs so accidental coordinate text in `customPlace`
 * is scrubbed before ever reaching FCM / APNs lock-screen banners.
 */
const DECIMAL_COORD_PAIR_RE =
  /[-+]?(?:[1-8]?\d(?:\.\d{3,})|90(?:\.0{3,}))\s*[,;/\s]\s*[-+]?(?:180(?:\.0{3,})|(?:1[0-7]\d|[1-9]?\d)(?:\.\d{3,}))/g;
const EXPLICIT_LAT_LNG_TOKEN_RE =
  /\b(?:lat(?:itude)?|lng|lon(?:gitude)?|gps)\s*[:=]\s*[-+]?\d{1,3}\.\d{3,}\b/gi;
const MAPS_COORD_URL_RE = /https?:\/\/[^\s]*(?:maps|geo:)[^\s]*[-+]?\d{1,2}\.\d{3,}[^\s]*/gi;

const IST_MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Deterministically formats a UTC `Date` into IST (`+05:30`) human-readable meet-up time
 * (e.g. `"22 Dec, 5:30 PM IST"`).
 */
export function formatVisitTimeIst(date: Date): string {
  const istMs = date.getTime() + IST_OFFSET_MINUTES * 60_000;
  const ist = new Date(istMs);
  const day = ist.getUTCDate();
  const month = IST_MONTH_SHORT[ist.getUTCMonth()] ?? 'Jan';
  const rawHours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, '0');
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hour12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  return `${day} ${month}, ${hour12}:${minutes} ${period} IST`;
}

/**
 * Scrubs any accidental decimal GPS coordinates or map coordinate URLs from a display label,
 * falling back to `fallbackLabel` if nothing safe remains.
 */
export function sanitizeLocationLabelForPush(
  rawLabel: string | null | undefined,
  fallbackLabel: string,
): string {
  if (!rawLabel) {
    return fallbackLabel;
  }
  const scrubbed = rawLabel
    .replace(MAPS_COORD_URL_RE, '')
    .replace(DECIMAL_COORD_PAIR_RE, '')
    .replace(EXPLICIT_LAT_LNG_TOKEN_RE, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;-]+|[\s,;-]+$/g, '')
    .trim();

  return scrubbed.length > 0 ? scrubbed : fallbackLabel;
}

/**
 * Builds canonical per-recipient deduplication key for `-2h` `VISIT_REMINDER` notifications.
 */
export function buildVisitReminderDedupKey(visitId: string, recipientUserId: string): string {
  return `visit_reminder:${visitId}:${recipientUserId}`;
}

/**
 * Runtime defense-in-depth guard ensuring zero exact GPS coordinate keys or raw decimal
 * lat/lng pairs are present anywhere in a push payload or notification metadata object.
 */
export function assertZeroCoordinatesInPayload(
  obj: Readonly<Record<string, unknown>>,
  contextLabel: string,
): void {
  const forbiddenLower = new Set(FORBIDDEN_PUSH_COORDINATE_KEYS.map((k) => k.toLowerCase()));

  const visitNode = (node: unknown, path: string): void => {
    if (node === null || node === undefined) {
      return;
    }
    if (typeof node === 'string') {
      DECIMAL_COORD_PAIR_RE.lastIndex = 0;
      EXPLICIT_LAT_LNG_TOKEN_RE.lastIndex = 0;
      if (DECIMAL_COORD_PAIR_RE.test(node) || EXPLICIT_LAT_LNG_TOKEN_RE.test(node)) {
        DECIMAL_COORD_PAIR_RE.lastIndex = 0;
        EXPLICIT_LAT_LNG_TOKEN_RE.lastIndex = 0;
        throw new Error(
          `Privacy violation in ${contextLabel}: exact GPS coordinate pattern detected at "${path}"`,
        );
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => visitNode(item, `${path}[${idx}]`));
      return;
    }
    if (typeof node === 'object') {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (forbiddenLower.has(key.toLowerCase())) {
          throw new Error(
            `Privacy violation in ${contextLabel}: forbidden coordinate key "${key}" at "${path}"`,
          );
        }
        visitNode(value, path ? `${path}.${key}` : key);
      }
    }
  };

  visitNode(obj, '');
}

export interface VisitReminderSafeSpotSummary {
  readonly id: string;
  readonly nameEn: string;
  readonly nameMl?: string | null;
  readonly lat?: number;
  readonly lng?: number;
}

export interface UpcomingVisitRow {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly listingTitle: string;
  readonly localityName?: string | null;
  readonly localityNameMl?: string | null;
  readonly buyerId: string;
  readonly buyerLanguage?: Language | null;
  readonly sellerId: string;
  readonly sellerLanguage?: Language | null;
  readonly status: VisitStatus;
  readonly scheduledAt: Date;
  readonly safeMeetSpot?: VisitReminderSafeSpotSummary | null;
  readonly customPlace?: string | null;
  readonly exactLocationRevealed?: boolean;
  /** Optional raw DB fields that MUST NEVER leak into push payloads. */
  readonly revealedPoint?: { readonly lat: number; readonly lng: number } | null;
  readonly listingExactLat?: number | null;
  readonly listingExactLng?: number | null;
  readonly reminderSentAt?: Date | null;
}

export interface CreateVisitReminderNotificationInput {
  readonly userId: string;
  readonly type: 'VISIT_REMINDER';
  readonly language: Language;
  readonly title: string;
  readonly body: string;
  readonly titleEn: string;
  readonly titleMl: string;
  readonly bodyEn: string;
  readonly bodyMl: string;
  readonly deepLink: string;
  readonly dedupKey: string;
  readonly dataJson: Record<string, unknown>;
}

export interface VisitReminderRepository {
  findVisitById?(visitId: string): Promise<UpcomingVisitRow | null>;
  findUpcomingConfirmedVisits(params: {
    readonly windowStart: Date;
    readonly windowEnd: Date;
    readonly limit: number;
  }): Promise<readonly UpcomingVisitRow[]>;
  /**
   * Optional visit-level atomic CAS claiming `reminderSentAt` (`reminderSentAt IS NULL`).
   * Returns `true` if claimed, `false` if already claimed by a concurrent sweep.
   */
  markVisitReminderSent?(params: {
    readonly visitId: string;
    readonly sentAt: Date;
  }): Promise<boolean>;
  /**
   * Inserts a `Notification(VISIT_REMINDER)` row keyed by `(userId, dedupKey)`.
   * Returns `{ id, deduplicated: true }` or `null` if `(userId, dedupKey)` already exists.
   */
  createNotification(
    input: CreateVisitReminderNotificationInput,
  ): Promise<{ readonly id: string; readonly deduplicated?: boolean } | null>;
}

export interface VisitReminderDeps {
  readonly repo: VisitReminderRepository;
  readonly enqueuePush: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface VisitReminderResult {
  readonly mode: 'SINGLE' | 'SWEEP';
  readonly scannedCount: number;
  readonly remindedVisitsCount: number;
  readonly skippedNonConfirmedCount: number;
  readonly skippedOutOfWindowCount: number;
  readonly deduplicatedVisitsCount: number;
  readonly deduplicatedNotificationsCount: number;
  readonly notificationsCreated: number;
  readonly pushJobsEnqueued: number;
  readonly socketEventsEmitted: number;
}

/**
 * BullMQ processor for `visit.reminder` (`P3-WRK-01`, `01 US-09.04`, `04 §6 VISIT_REMINDER`).
 *
 * - Sweeps upcoming `CONFIRMED` visits within `(now, now + leadMinutes]` (default `-2h`).
 * - Strictly skips `PROPOSED`, `RESCHEDULED`, `CANCELLED`, `COMPLETED`, and `NO_SHOW` visits.
 * - Deduplicates via `reminderSentAt` CAS and per-recipient notification `dedupKey`.
 * - Renders localized `en` / `ml` `VISIT_REMINDER` templates for both buyer and seller.
 * - Enforces zero exact GPS coordinates in push payloads and notification `dataJson`.
 */
export async function processVisitReminderJob(
  rawPayload: VisitReminderJobPayload,
  deps: VisitReminderDeps,
): Promise<VisitReminderResult> {
  const payload = VisitReminderJobPayloadSchema.parse(rawPayload);
  const STALE_SCHEDULED_AT_THRESHOLD_MS = 15 * 60_000;
  let now: Date;
  if (deps.now) {
    now = deps.now();
  } else {
    const liveNow = new Date();
    const parsedScheduledAt = payload.scheduledAtIso ? new Date(payload.scheduledAtIso) : null;
    if (
      !parsedScheduledAt ||
      Number.isNaN(parsedScheduledAt.getTime()) ||
      liveNow.getTime() - parsedScheduledAt.getTime() > STALE_SCHEDULED_AT_THRESHOLD_MS
    ) {
      now = liveNow;
    } else {
      now = parsedScheduledAt;
    }
  }
  const windowEnd = new Date(now.getTime() + payload.leadMinutes * 60_000);

  let mode: 'SINGLE' | 'SWEEP' = 'SWEEP';
  let candidates: readonly UpcomingVisitRow[] = [];

  if (payload.visitId) {
    mode = 'SINGLE';
    if (deps.repo.findVisitById) {
      const found = await deps.repo.findVisitById(payload.visitId);
      candidates = found ? [found] : [];
    }
  } else {
    candidates = await deps.repo.findUpcomingConfirmedVisits({
      windowStart: now,
      windowEnd,
      limit: payload.batchLimit,
    });
  }

  let remindedVisitsCount = 0;
  let skippedNonConfirmedCount = 0;
  let skippedOutOfWindowCount = 0;
  let deduplicatedVisitsCount = 0;
  let deduplicatedNotificationsCount = 0;
  let notificationsCreated = 0;
  let pushJobsEnqueued = 0;
  let socketEventsEmitted = 0;

  for (const visit of candidates) {
    // 1. Only upcoming CONFIRMED visits qualify; strictly skip PROPOSED / RESCHEDULED / CANCELLED / etc.
    if (visit.status !== 'CONFIRMED') {
      skippedNonConfirmedCount += 1;
      continue;
    }

    // 2. Verify visit is still upcoming and within the -2h lead window
    const scheduledMs = visit.scheduledAt.getTime();
    if (scheduledMs <= now.getTime() || scheduledMs > windowEnd.getTime()) {
      skippedOutOfWindowCount += 1;
      continue;
    }

    // 3. Visit-level deduplication via reminderSentAt
    if (visit.reminderSentAt != null) {
      deduplicatedVisitsCount += 1;
      continue;
    }

    if (deps.repo.markVisitReminderSent) {
      const claimed = await deps.repo.markVisitReminderSent({
        visitId: visit.id,
        sentAt: now,
      });
      if (!claimed) {
        deduplicatedVisitsCount += 1;
        continue;
      }
    }

    // 4. Resolve safe, human-readable location labels (NEVER exact GPS coordinates!)
    const fallbackEn = sanitizeLocationLabelForPush(visit.localityName, 'Confirmed meet-up spot');
    const fallbackMl = sanitizeLocationLabelForPush(
      visit.localityNameMl ?? visit.localityName,
      'സ്ഥിരീകരിച്ച കൂടിക്കാഴ്ച സ്ഥലം',
    );

    const safeLocationEn = visit.safeMeetSpot
      ? sanitizeLocationLabelForPush(visit.safeMeetSpot.nameEn, fallbackEn)
      : sanitizeLocationLabelForPush(visit.customPlace, fallbackEn);

    const safeLocationMl = visit.safeMeetSpot
      ? sanitizeLocationLabelForPush(
          visit.safeMeetSpot.nameMl ?? visit.safeMeetSpot.nameEn,
          fallbackMl,
        )
      : sanitizeLocationLabelForPush(visit.customPlace, fallbackMl);

    const visitTimeIst = formatVisitTimeIst(visit.scheduledAt);
    const deepLink = `sellox://deals/${visit.conversationId}`;
    const collapseKey = `visit_rem_${visit.id}`;

    const templateVars: Record<string, string | number> = {
      listingTitle: visit.listingTitle,
      locationName: safeLocationEn,
      locationNameMl: safeLocationMl,
      visitTimeIst,
      conversationId: visit.conversationId,
      visitId: visit.id,
    };

    const renderedEn = renderNotificationTemplate('VISIT_REMINDER', 'en', templateVars);
    const renderedMl = renderNotificationTemplate('VISIT_REMINDER', 'ml', templateVars);

    const recipients: ReadonlyArray<{
      readonly userId: string;
      readonly role: 'BUYER' | 'SELLER';
      readonly language: Language;
    }> = [
      {
        userId: visit.buyerId,
        role: 'BUYER',
        language: visit.buyerLanguage === 'ml' ? 'ml' : 'en',
      },
      {
        userId: visit.sellerId,
        role: 'SELLER',
        language: visit.sellerLanguage === 'ml' ? 'ml' : 'en',
      },
    ];

    let deliveredForVisit = false;

    for (const recipient of recipients) {
      const dedupKey = buildVisitReminderDedupKey(visit.id, recipient.userId);
      const localized = recipient.language === 'ml' ? renderedMl : renderedEn;

      const dataJson: Record<string, unknown> = {
        visitId: visit.id,
        conversationId: visit.conversationId,
        listingId: visit.listingId,
        scheduledAt: visit.scheduledAt.toISOString(),
        visitTimeIst,
        locationName: recipient.language === 'ml' ? safeLocationMl : safeLocationEn,
        recipientRole: recipient.role,
      };

      assertZeroCoordinatesInPayload(dataJson, 'VISIT_REMINDER notification dataJson');

      const created = await deps.repo.createNotification({
        userId: recipient.userId,
        type: 'VISIT_REMINDER',
        language: recipient.language,
        title: localized.title,
        body: localized.body,
        titleEn: renderedEn.title,
        titleMl: renderedMl.title,
        bodyEn: renderedEn.body,
        bodyMl: renderedMl.body,
        deepLink,
        dedupKey,
        dataJson,
      });

      if (!created || created.deduplicated) {
        deduplicatedNotificationsCount += 1;
        continue;
      }

      notificationsCreated += 1;
      deliveredForVisit = true;

      const pushPayload: NotificationPushJobPayload = NotificationPushJobPayloadSchema.parse({
        notificationId: created.id,
        userId: recipient.userId,
        type: 'VISIT_REMINDER',
        templateVars,
        deepLink,
        collapseKey,
        bypassQuietHours: true,
      });

      assertZeroCoordinatesInPayload(
        pushPayload as unknown as Record<string, unknown>,
        'VISIT_REMINDER push payload',
      );

      await deps.enqueuePush(pushPayload);
      pushJobsEnqueued += 1;

      if (deps.socketEmitter) {
        deps.socketEmitter.emitToUser(recipient.userId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
          notification: {
            id: created.id,
            type: 'VISIT_REMINDER',
            title: localized.title,
            body: localized.body,
            deepLink,
            createdAt: now.toISOString(),
          },
        });
        socketEventsEmitted += 1;
      }
    }

    if (deliveredForVisit) {
      remindedVisitsCount += 1;
    }
  }

  deps.logger?.info(
    {
      mode,
      scannedCount: candidates.length,
      remindedVisitsCount,
      skippedNonConfirmedCount,
      skippedOutOfWindowCount,
      deduplicatedVisitsCount,
      deduplicatedNotificationsCount,
      notificationsCreated,
      pushJobsEnqueued,
      socketEventsEmitted,
    },
    'Completed visit.reminder (-2h) job',
  );

  return {
    mode,
    scannedCount: candidates.length,
    remindedVisitsCount,
    skippedNonConfirmedCount,
    skippedOutOfWindowCount,
    deduplicatedVisitsCount,
    deduplicatedNotificationsCount,
    notificationsCreated,
    pushJobsEnqueued,
    socketEventsEmitted,
  };
}
