import {
  AdminMetricsDtoSchema,
  ModerateListingBodySchema,
  ModerateListingResponseSchema,
  ModerationQueueItemDtoSchema,
  ModerationQueueQuerySchema,
  PaginationMetaSchema,
  SuspendUserBodySchema,
  SuspendUserResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  ModerationService as DomainModerationService,
  type ModerationRepository,
  type ModerationService,
  type ModerationTx,
  createPrismaModerationRepository,
} from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { AdminService } from './service.js';
import { adminVerificationsRoutes } from './verifications.js';

export interface AdminRoutesOptions {
  readonly moderationService?: ModerationService;
  readonly now?: () => Date;
}

const UuidIdParamSchema = z.object({
  id: z.string().uuid(),
});

const PaginatedModerationQueueSchema = z.object({
  data: z.array(ModerationQueueItemDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

/**
 * Phase 1 Minimal Moderation & Admin API (`P1-API-10`, `04 §2.14`).
 * Every route strictly requires `MODERATOR` or `ADMIN` (`403 FORBIDDEN` for `USER`).
 */
const adminRoutes: FastifyPluginAsync<AdminRoutesOptions> = async (
  app: FastifyInstance,
  opts: AdminRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const baseModerationRepo = createPrismaModerationRepository(app.prisma);
  const safeModerationRepo: ModerationRepository = {
    runInTransaction<T>(fn: (tx: ModerationTx) => Promise<T>): Promise<T> {
      return baseModerationRepo.runInTransaction((tx) =>
        fn({
          ...tx,
          async applyUserEnforcement(input) {
            let clampedDelta = input.trustScoreDelta;
            if (typeof app.prisma.user?.findUnique === 'function') {
              const current = await app.prisma.user.findUnique({
                where: { id: input.userId },
                select: { trustScore: true },
              });
              if (typeof current?.trustScore === 'number') {
                const clampedTarget = Math.max(
                  0,
                  Math.min(100, current.trustScore + input.trustScoreDelta),
                );
                clampedDelta = clampedTarget - current.trustScore;
              }
            }
            return tx.applyUserEnforcement({
              ...input,
              trustScoreDelta: clampedDelta,
            });
          },
        }),
      );
    },
  };

  const domainModerationService =
    opts.moderationService ??
    new DomainModerationService({
      repo: safeModerationRepo,
    });

  const service = new AdminService({
    prisma: app.prisma,
    moderationService: domainModerationService,
    redis: app.redis,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');

  typed.route({
    method: 'GET',
    url: '/v1/admin/moderation/queue',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Fetch prioritized moderation queue (MODERATOR/ADMIN only)',
      querystring: ModerationQueueQuerySchema,
      response: { 200: PaginatedModerationQueueSchema },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const res = await service.getModerationQueue({
        kind: req.query.kind,
        ...(req.query.mode !== undefined ? { mode: req.query.mode } : {}),
        limit: req.query.limit,
        ...(req.query.cursor !== undefined ? { cursor: req.query.cursor } : {}),
      });
      return {
        data: res.data,
        meta: {
          requestId: req.requestId,
          cursor: res.cursor,
          nextCursor: res.nextCursor,
          hasMore: res.hasMore,
          limit: req.query.limit,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/listings/:id/moderate',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Approve, reject, remove, or restore a listing with immutable audit record',
      params: UuidIdParamSchema,
      body: ModerateListingBodySchema,
      response: { 200: apiSuccessSchema(ModerateListingResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.moderateListing({
        actor: { userId: req.authUser.userId, role: req.authUser.role },
        listingId: req.params.id,
        action: req.body.action,
        reasonCode: req.body.reasonCode,
        ...(req.body.note !== undefined ? { note: req.body.note } : {}),
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/users/:id/suspend',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Warn, suspend, or unsuspend a user (MODERATOR/ADMIN only; ADMIN required for moderators)',
      params: UuidIdParamSchema,
      body: SuspendUserBodySchema,
      response: { 200: apiSuccessSchema(SuspendUserResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.suspendUser({
        actor: { userId: req.authUser.userId, role: req.authUser.role },
        targetUserId: req.params.id,
        action: req.body.action,
        reason: req.body.reason,
        ...(req.body.reasonCode !== undefined ? { reasonCode: req.body.reasonCode } : {}),
        ...(req.body.durationDays !== undefined ? { durationDays: req.body.durationDays } : {}),
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/metrics',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Fetch minimal operational moderation and MCP usage metrics (MODERATOR/ADMIN only)',
      response: { 200: apiSuccessSchema(AdminMetricsDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const data = await service.getMetrics();
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  await app.register(
    adminVerificationsRoutes,
    opts.now !== undefined ? { now: opts.now } : {},
  );
};

export default adminRoutes;
