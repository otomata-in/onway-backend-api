import type { Logger } from '@sellox/config';
import {
  type I18nNotificationType,
  renderNotificationTemplate,
} from '@sellox/config/i18n';
import {
  type NotificationPushJobPayload,
  NotificationPushJobPayloadSchema,
} from '@sellox/contracts/core';
import type { FcmTransport } from '../lib/fcmTransport.js';

export interface PushRecipientDevice {
  readonly id: string;
  readonly token: string;
  readonly platform?: string;
}

export interface NotificationsPushRepository {
  getUserLanguage(userId: string): Promise<'en' | 'ml' | null>;
  listActiveDeviceTokens(userId: string): Promise<readonly PushRecipientDevice[]>;
  deleteDeviceTokens(tokenIds: readonly string[]): Promise<number>;
  markNotificationPushSent?(notificationId: string, sentAt: Date): Promise<void>;
}

/** IST timezone offset from UTC (+05:30 = 330 minutes). */
export const IST_OFFSET_MINUTES = 5 * 60 + 30;
/** Quiet hours start at 22:30 IST (1350 minutes since IST midnight). */
export const QUIET_HOURS_START_IST_MINUTES = 22 * 60 + 30;
/** Quiet hours end at 07:00 IST (420 minutes since IST midnight). */
export const QUIET_HOURS_END_IST_MINUTES = 7 * 60;

/**
 * Returns `true` if `date` falls within the `22:30–07:00 IST` quiet-hours window (`P2-WRK-05`).
 */
export function isWithinIstQuietHours(date: Date): boolean {
  const istMs = date.getTime() + IST_OFFSET_MINUTES * 60_000;
  const istDate = new Date(istMs);
  const minuteOfDay = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
  return minuteOfDay >= QUIET_HOURS_START_IST_MINUTES || minuteOfDay < QUIET_HOURS_END_IST_MINUTES;
}

/**
 * Computes the next `07:00 IST` (as a UTC `Date`) for deferring non-safety pushes
 * triggered inside the `22:30–07:00 IST` quiet-hours window.
 */
export function computeNextIstQuietHoursEnd(date: Date): Date {
  const istMs = date.getTime() + IST_OFFSET_MINUTES * 60_000;
  const istDate = new Date(istMs);
  const minuteOfDay = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();

  const targetIstMs = Date.UTC(
    istDate.getUTCFullYear(),
    istDate.getUTCMonth(),
    istDate.getUTCDate() + (minuteOfDay >= QUIET_HOURS_START_IST_MINUTES ? 1 : 0),
    7,
    0,
    0,
    0,
  );
  return new Date(targetIstMs - IST_OFFSET_MINUTES * 60_000);
}

/**
 * `SAFETY_ALERT` notifications always bypass quiet hours regardless of flag,
 * as do templates configured with `bypassQuietHours: true` (e.g. `NEW_MESSAGE`).
 */
export function shouldBypassQuietHours(
  type: string,
  explicitBypass = false,
  templateBypass = false,
): boolean {
  return type === 'SAFETY_ALERT' || explicitBypass || templateBypass;
}

export interface NotificationsPushDeps {
  readonly repo: NotificationsPushRepository;
  readonly fcm: FcmTransport;
  readonly logger?: Logger;
  readonly now?: () => Date;
  readonly enforceQuietHours?: boolean;
  readonly deferPush?: (payload: NotificationPushJobPayload, deliverAt: Date) => Promise<void>;
}

export interface NotificationsPushResult {
  readonly notificationId: string;
  readonly userId: string;
  readonly language: 'en' | 'ml';
  readonly renderedTitle: string;
  readonly renderedBody: string;
  readonly attemptedTokens: number;
  readonly sentCount: number;
  readonly failedCount: number;
  readonly deletedDeadTokenIds: readonly string[];
  readonly deferred?: boolean;
  readonly deferUntilIso?: string | null;
}

/**
 * BullMQ processor for `notifications.push` (`00 §10`, `01 US-11.01`, `04 §5.2`, `04 §6`).
 *
 * - Defers non-safety pushes during `22:30–07:00 IST` until `07:00 IST` when quiet-hours
 *   enforcement is enabled (always bypassing for `SAFETY_ALERT`).
 * - Loads recipient language (`en` | `ml`) and active FCM device tokens.
 * - Renders canonical bilingual template via `@sellox/config/i18n`.
 * - Dispatches via `FcmTransport` (`FCM_MODE=mock` or FCM HTTP v1).
 * - Automatically deletes permanently unregistered/expired device tokens.
 */
export async function processNotificationsPushJob(
  rawPayload: NotificationPushJobPayload,
  deps: NotificationsPushDeps,
): Promise<NotificationsPushResult> {
  const payload = NotificationPushJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const language: 'en' | 'ml' = (await deps.repo.getUserLanguage(payload.userId)) ?? 'en';

  const rendered = renderNotificationTemplate(
    payload.type as I18nNotificationType,
    language,
    payload.templateVars,
  );

  const checkQuietHours =
    deps.enforceQuietHours ?? Boolean(deps.now !== undefined || deps.deferPush !== undefined);

  if (
    checkQuietHours &&
    !shouldBypassQuietHours(payload.type, payload.bypassQuietHours, rendered.bypassQuietHours) &&
    isWithinIstQuietHours(now)
  ) {
    const deliverAt = computeNextIstQuietHoursEnd(now);
    if (deps.deferPush) {
      await deps.deferPush(payload, deliverAt);
    }
    deps.logger?.info(
      {
        notificationId: payload.notificationId,
        userId: payload.userId,
        type: payload.type,
        deferUntilIso: deliverAt.toISOString(),
      },
      'Deferred non-safety notifications.push job due to IST quiet hours (22:30–07:00)',
    );
    return {
      notificationId: payload.notificationId,
      userId: payload.userId,
      language,
      renderedTitle: rendered.title,
      renderedBody: rendered.body,
      attemptedTokens: 0,
      sentCount: 0,
      failedCount: 0,
      deletedDeadTokenIds: [],
      deferred: true,
      deferUntilIso: deliverAt.toISOString(),
    };
  }

  const devices = await deps.repo.listActiveDeviceTokens(payload.userId);
  if (devices.length === 0) {
    deps.logger?.info(
      { notificationId: payload.notificationId, userId: payload.userId },
      'notifications.push skipped: user has no active device tokens',
    );
    return {
      notificationId: payload.notificationId,
      userId: payload.userId,
      language,
      renderedTitle: rendered.title,
      renderedBody: rendered.body,
      attemptedTokens: 0,
      sentCount: 0,
      failedCount: 0,
      deletedDeadTokenIds: [],
    };
  }

  let sentCount = 0;
  let failedCount = 0;
  const deadTokenIds: string[] = [];

  for (const device of devices) {
    const res = await deps.fcm.send({
      token: device.token,
      title: rendered.title,
      body: rendered.body,
      deepLink: payload.deepLink || rendered.deepLink,
      channel: rendered.channel,
      collapseKey: payload.collapseKey ?? rendered.collapseKey,
      data: {
        notificationId: payload.notificationId,
        type: payload.type,
        deepLink: payload.deepLink || rendered.deepLink,
      },
    });

    if (res.ok) {
      sentCount += 1;
    } else {
      failedCount += 1;
      if (res.unregistered) {
        deadTokenIds.push(device.id);
      } else {
        deps.logger?.warn(
          {
            notificationId: payload.notificationId,
            deviceId: device.id,
            errorCode: res.errorCode,
            errorMessage: res.errorMessage,
          },
          'FCM push delivery failed with non-unregistered error',
        );
      }
    }
  }

  if (deadTokenIds.length > 0) {
    await deps.repo.deleteDeviceTokens(deadTokenIds);
  }

  if (sentCount > 0 && deps.repo.markNotificationPushSent) {
    await deps.repo.markNotificationPushSent(payload.notificationId, now);
  }

  deps.logger?.info(
    {
      notificationId: payload.notificationId,
      userId: payload.userId,
      language,
      attemptedTokens: devices.length,
      sentCount,
      failedCount,
      deadTokensDeleted: deadTokenIds.length,
    },
    'Completed notifications.push job',
  );

  return {
    notificationId: payload.notificationId,
    userId: payload.userId,
    language,
    renderedTitle: rendered.title,
    renderedBody: rendered.body,
    attemptedTokens: devices.length,
    sentCount,
    failedCount,
    deletedDeadTokenIds: deadTokenIds,
  };
}
