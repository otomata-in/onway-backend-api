import {
  QUEUE_NAMES,
  type NotificationPushJobPayload,
  type NotificationType,
} from '@sellox/contracts';
import type { Prisma, PrismaClient } from '@sellox/db';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster as RealtimeBroadcaster } from '../../realtime/broadcaster.js';

export type { RealtimeBroadcaster };

export interface DispatchNotificationInput {
  userId: string;
  type: NotificationType;
  titleEn: string;
  titleMl?: string;
  bodyEn: string;
  bodyMl?: string;
  deepLink?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  data?: Record<string, unknown>;
  dedupKey?: string;
  templateVars?: Record<string, string | number | boolean | null | undefined>;
  bypassQuietHours?: boolean;
}

export type NotificationQueueLike =
  | QueueRegistry
  | {
      enqueue?: (
        queueName: string,
        payload: unknown,
        opts?: Record<string, unknown>,
      ) => Promise<unknown>;
      enqueueNotificationsPush?: (payload: unknown) => Promise<unknown>;
    };

export interface DispatchNotificationDeps {
  prisma: PrismaClient;
  broadcaster?: Pick<RealtimeBroadcaster, 'notificationNew'> | null;
  queues?: NotificationQueueLike | null;
  logger?: { warn: (obj: unknown, msg?: string) => void } | null;
}

export interface DispatchNotificationResult {
  id: string;
  unreadCount: number;
}

const DEFAULT_NOTIFICATION_DEEP_LINK = 'sellox://notifications';

function isPrismaUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 'P2002'
  );
}

function buildPushTemplateVars(
  input: DispatchNotificationInput,
): Record<string, string | number> {
  const vars: Record<string, string | number> = {
    title: input.titleEn,
    body: input.bodyEn,
  };
  if (input.templateVars) {
    for (const [key, value] of Object.entries(input.templateVars)) {
      if (typeof value === 'string' || typeof value === 'number') {
        vars[key] = value;
      } else if (typeof value === 'boolean') {
        vars[key] = value ? 'true' : 'false';
      }
    }
  }
  return vars;
}

export async function dispatchNotification(
  deps: DispatchNotificationDeps,
  input: DispatchNotificationInput,
): Promise<DispatchNotificationResult | null> {
  const dataJsonObj: Record<string, unknown> = {
    ...(input.data ?? {}),
    ...(input.entityType ? { entityType: input.entityType } : {}),
    ...(input.entityId ? { entityId: input.entityId } : {}),
    ...(input.templateVars ? { templateVars: input.templateVars } : {}),
  };

  const titleMl = input.titleMl ?? input.titleEn;
  const bodyMl = input.bodyMl ?? input.bodyEn;
  const deepLink = input.deepLink ?? null;
  const dataJson = dataJsonObj as Prisma.InputJsonValue;

  let persisted: {
    id: string;
    type: string;
    titleEn: string;
    bodyEn: string;
    deepLink: string | null;
    createdAt: Date;
  } | null = null;

  try {
    if (input.dedupKey) {
      try {
        persisted = await deps.prisma.notification.upsert({
          where: {
            userId_dedupKey: {
              userId: input.userId,
              dedupKey: input.dedupKey,
            },
          },
          create: {
            userId: input.userId,
            type: input.type,
            titleEn: input.titleEn,
            titleMl,
            bodyEn: input.bodyEn,
            bodyMl,
            deepLink,
            dataJson,
            dedupKey: input.dedupKey,
          },
          update: {},
          select: {
            id: true,
            type: true,
            titleEn: true,
            bodyEn: true,
            deepLink: true,
            createdAt: true,
          },
        });
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          persisted = await deps.prisma.notification.findUnique({
            where: {
              userId_dedupKey: {
                userId: input.userId,
                dedupKey: input.dedupKey,
              },
            },
            select: {
              id: true,
              type: true,
              titleEn: true,
              bodyEn: true,
              deepLink: true,
              createdAt: true,
            },
          });
        } else {
          throw err;
        }
      }
    } else {
      persisted = await deps.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          titleEn: input.titleEn,
          titleMl,
          bodyEn: input.bodyEn,
          bodyMl,
          deepLink,
          dataJson,
        },
        select: {
          id: true,
          type: true,
          titleEn: true,
          bodyEn: true,
          deepLink: true,
          createdAt: true,
        },
      });
    }
  } catch (err) {
    deps.logger?.warn(
      { err, userId: input.userId, type: input.type, dedupKey: input.dedupKey },
      'Failed to persist notification',
    );
    return null;
  }

  if (!persisted) {
    return null;
  }

  let unreadCount = 0;
  try {
    unreadCount = await deps.prisma.notification.count({
      where: { userId: input.userId, readAt: null },
    });
  } catch (err) {
    deps.logger?.warn(
      { err, userId: input.userId, notificationId: persisted.id },
      'Failed to count unread notifications',
    );
  }

  const safeDeepLink =
    persisted.deepLink && persisted.deepLink.startsWith('sellox://')
      ? persisted.deepLink
      : DEFAULT_NOTIFICATION_DEEP_LINK;

  if (deps.broadcaster) {
    try {
      deps.broadcaster.notificationNew(input.userId, {
        notification: {
          id: persisted.id,
          type: persisted.type as NotificationType,
          title: persisted.titleEn,
          body: persisted.bodyEn,
          deepLink: safeDeepLink,
          createdAt: persisted.createdAt.toISOString(),
        },
        unreadCount,
      });
    } catch (err) {
      deps.logger?.warn(
        { err, userId: input.userId, notificationId: persisted.id },
        'Failed to broadcast realtime notification:new',
      );
    }
  }

  if (deps.queues) {
    const pushPayload: NotificationPushJobPayload = {
      notificationId: persisted.id,
      userId: input.userId,
      type: input.type,
      templateVars: buildPushTemplateVars(input),
      deepLink: safeDeepLink,
      bypassQuietHours: input.bypassQuietHours ?? false,
    };

    try {
      if (
        'enqueueNotificationsPush' in deps.queues &&
        typeof deps.queues.enqueueNotificationsPush === 'function'
      ) {
        await deps.queues.enqueueNotificationsPush(pushPayload);
      } else if (typeof deps.queues.enqueue === 'function') {
        await deps.queues.enqueue(QUEUE_NAMES.NOTIFICATIONS_PUSH, pushPayload);
      }
    } catch (err) {
      deps.logger?.warn(
        { err, userId: input.userId, notificationId: persisted.id },
        'Failed to enqueue notifications.push job',
      );
    }
  }

  return {
    id: persisted.id,
    unreadCount,
  };
}
