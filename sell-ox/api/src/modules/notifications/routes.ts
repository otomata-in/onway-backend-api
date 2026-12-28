import {
  MarkNotificationsReadBodySchema,
  MarkNotificationsReadResponseSchema,
  NotificationDtoSchema,
  NotificationsQuerySchema,
  UnreadCountDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as { createdAt?: string; id?: string };
    if (typeof parsed.createdAt === 'string' && typeof parsed.id === 'string') {
      const date = new Date(parsed.createdAt);
      if (!Number.isNaN(date.getTime())) {
        return { createdAt: date, id: parsed.id };
      }
    }
    return null;
  } catch {
    return null;
  }
}

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function resolveEntityReference(extra: Record<string, unknown>): {
  entityType?: string;
  entityId?: string;
} {
  let entityType = nonEmptyString(extra.entityType);
  let entityId = nonEmptyString(extra.entityId);

  if (!entityType || !entityId) {
    const fallbacks: readonly [string, string][] = [
      ['conversationId', 'CONVERSATION'],
      ['listingId', 'LISTING'],
      ['visitId', 'VISIT'],
      ['actionId', 'AGENT_ACTION'],
    ];
    for (const [key, fallbackType] of fallbacks) {
      const candidate = nonEmptyString(extra[key]);
      if (candidate) {
        entityType ??= fallbackType;
        entityId ??= candidate;
        break;
      }
    }
  }

  return {
    ...(entityType ? { entityType } : {}),
    ...(entityId ? { entityId } : {}),
  };
}

const notificationsRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/notifications',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'List authenticated user notifications with cursor pagination',
      querystring: NotificationsQuerySchema,
      response: {
        200: z.object({
          data: z.array(NotificationDtoSchema),
          meta: z.object({
            requestId: z.string(),
            nextCursor: z.string().nullable(),
            hasMore: z.boolean(),
          }),
        }),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const lang = req.headers['accept-language']?.toLowerCase().startsWith('ml')
        ? 'ml'
        : 'en';
      const limit = req.query.limit;
      const decoded = req.query.cursor ? decodeCursor(req.query.cursor) : null;
      if (req.query.cursor && !decoded) {
        throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
      }

      const rows = await app.prisma.notification.findMany({
        where: {
          userId: req.authUser.userId,
          ...(req.query.unreadOnly ? { readAt: null } : {}),
          ...(req.query.type ? { type: req.query.type } : {}),
          ...(decoded
            ? {
                OR: [
                  { createdAt: { lt: decoded.createdAt } },
                  {
                    createdAt: decoded.createdAt,
                    id: { lt: decoded.id },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        select: {
          id: true,
          type: true,
          titleEn: true,
          titleMl: true,
          bodyEn: true,
          bodyMl: true,
          deepLink: true,
          dataJson: true,
          readAt: true,
          createdAt: true,
        },
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const last = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && last ? encodeCursor(last.createdAt, last.id) : null;

      const data = pageRows.map((row) => {
        const extra =
          row.dataJson && typeof row.dataJson === 'object' && !Array.isArray(row.dataJson)
            ? (row.dataJson as Record<string, unknown>)
            : {};
        const { entityType, entityId } = resolveEntityReference(extra);
        return {
          id: row.id,
          type: row.type,
          title: lang === 'ml' ? row.titleMl : row.titleEn,
          body: lang === 'ml' ? row.bodyMl : row.bodyEn,
          deepLink: row.deepLink,
          ...(entityType ? { entityType } : {}),
          ...(entityId ? { entityId } : {}),
          isRead: row.readAt !== null,
          readAt: row.readAt ? row.readAt.toISOString() : null,
          createdAt: row.createdAt.toISOString(),
        };
      });

      return {
        data,
        meta: {
          requestId: req.requestId,
          nextCursor,
          hasMore,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/notifications/read',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'Mark selected or all notifications as read',
      body: MarkNotificationsReadBodySchema,
      response: {
        200: apiSuccessSchema(MarkNotificationsReadResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = new Date();
      const updated = await app.prisma.notification.updateMany({
        where: {
          userId: req.authUser.userId,
          readAt: null,
          ...(req.body.all === true
            ? {}
            : { id: { in: req.body.notificationIds ?? [] } }),
        },
        data: { readAt: now },
      });

      const unreadCount = await app.prisma.notification.count({
        where: { userId: req.authUser.userId, readAt: null },
      });

      return {
        data: {
          markedCount: updated.count,
          unreadCount,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/notifications/:id/read',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'Mark a single notification as read',
      params: z.object({
        id: z.string().uuid(),
      }),
      response: {
        200: apiSuccessSchema(MarkNotificationsReadResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = new Date();
      const updated = await app.prisma.notification.updateMany({
        where: {
          id: req.params.id,
          userId: req.authUser.userId,
          readAt: null,
        },
        data: { readAt: now },
      });

      const unreadCount = await app.prisma.notification.count({
        where: { userId: req.authUser.userId, readAt: null },
      });

      return {
        data: {
          markedCount: updated.count,
          unreadCount,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/notifications/read-all',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'Mark all unread notifications as read',
      response: {
        200: apiSuccessSchema(MarkNotificationsReadResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = new Date();
      const updated = await app.prisma.notification.updateMany({
        where: {
          userId: req.authUser.userId,
          readAt: null,
        },
        data: { readAt: now },
      });

      const unreadCount = await app.prisma.notification.count({
        where: { userId: req.authUser.userId, readAt: null },
      });

      return {
        data: {
          markedCount: updated.count,
          unreadCount,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/notifications/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'Delete a notification owned by the authenticated user',
      params: z.object({
        id: z.string().uuid(),
      }),
      response: {
        200: apiSuccessSchema(
          z.object({
            deleted: z.boolean(),
            id: z.string().uuid(),
            unreadCount: z.number().int().min(0),
          }),
        ),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const deleted = await app.prisma.notification.deleteMany({
        where: {
          id: req.params.id,
          userId: req.authUser.userId,
        },
      });

      if (deleted.count === 0) {
        throw new ApiHttpError('NOT_FOUND', 'Notification not found');
      }

      const unreadCount = await app.prisma.notification.count({
        where: { userId: req.authUser.userId, readAt: null },
      });

      return {
        data: {
          deleted: true,
          id: req.params.id,
          unreadCount,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/notifications/unread-count',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Notifications'],
      summary: 'Fetch unread notification, pending agent action, and unread message counts',
      response: {
        200: apiSuccessSchema(UnreadCountDtoSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const [unreadNotifications, pendingAgentActions, buyerAgg, sellerAgg] =
        await Promise.all([
          app.prisma.notification.count({
            where: { userId, readAt: null },
          }),
          app.prisma.agentAction.count({
            where: { userId, status: 'PENDING' },
          }),
          app.prisma.conversation.aggregate({
            where: { buyerId: userId, status: 'OPEN' },
            _sum: { buyerUnreadCount: true },
          }),
          app.prisma.conversation.aggregate({
            where: { sellerId: userId, status: 'OPEN' },
            _sum: { sellerUnreadCount: true },
          }),
        ]);

      const unreadMessages =
        (buyerAgg._sum.buyerUnreadCount ?? 0) +
        (sellerAgg._sum.sellerUnreadCount ?? 0);

      return {
        data: {
          unreadNotifications,
          pendingAgentActions,
          unreadMessages,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default notificationsRoutes;
