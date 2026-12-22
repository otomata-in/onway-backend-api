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
}

export interface NotificationsPushDeps {
  readonly repo: NotificationsPushRepository;
  readonly fcm: FcmTransport;
  readonly logger?: Logger;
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
}

/**
 * BullMQ processor for `notifications.push` (`00 §10`, `01 US-11.01`, `04 §5.2`, `04 §6`).
 *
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
  const language: 'en' | 'ml' = (await deps.repo.getUserLanguage(payload.userId)) ?? 'en';

  const rendered = renderNotificationTemplate(
    payload.type as I18nNotificationType,
    language,
    payload.templateVars,
  );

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
