import {
  CreateReportBodySchema,
  ReportDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  ModerationService,
  createPrismaModerationRepository,
  type MachineContext,
} from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { mapDomainErrorToApiError } from '../listings/service.js';

export interface ReportsRoutesOptions {
  readonly moderationService?: ModerationService;
  readonly now?: () => Date;
}

const reportsRoutes: FastifyPluginAsync<ReportsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ReportsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const moderationService =
    opts.moderationService ??
    new ModerationService({
      repo: createPrismaModerationRepository(app.prisma),
    });
  const now = opts.now ?? (() => new Date());

  typed.route({
    method: 'POST',
    url: '/v1/reports',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Reports'],
      summary: 'Submit a trust & safety report with per-target 24h deduplication',
      body: CreateReportBodySchema,
      response: {
        201: apiSuccessSchema(ReportDtoSchema),
      },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const reporterId = req.authUser.userId;
      let targetOwnerId = '';
      let currentListingStatus: 'ACTIVE' | 'DRAFT' | 'PENDING_REVIEW' | 'RESERVED' | 'SOLD' | 'EXPIRED' | 'PAUSED' | 'REJECTED' | 'REMOVED' | undefined;

      if (req.body.targetType === 'LISTING') {
        const listing = await app.prisma.listing.findUnique({
          where: { id: req.body.targetId },
          select: { id: true, sellerId: true, status: true },
        });
        if (!listing) {
          throw new ApiHttpError('NOT_FOUND', 'Reported listing not found');
        }
        targetOwnerId = listing.sellerId;
        currentListingStatus = listing.status;
      } else if (req.body.targetType === 'USER') {
        const user = await app.prisma.user.findUnique({
          where: { id: req.body.targetId },
          select: { id: true },
        });
        if (!user) {
          throw new ApiHttpError('NOT_FOUND', 'Reported user not found');
        }
        targetOwnerId = user.id;
      } else if (req.body.targetType === 'MESSAGE') {
        const message = await app.prisma.message.findUnique({
          where: { id: req.body.targetId },
          select: { id: true, senderId: true },
        });
        if (!message) {
          throw new ApiHttpError('NOT_FOUND', 'Reported message not found');
        }
        targetOwnerId = message.senderId ?? req.body.targetId;
      } else {
        targetOwnerId = req.body.targetId;
      }

      const ctx: MachineContext = {
        now: now(),
        actorId: reporterId,
        actorRole: req.authUser.role,
        actor: {
          kind: req.authUser.role,
          userId: reporterId,
          role: req.authUser.role,
        },
      };

      try {
        const res = await moderationService.submitUserReport(
          {
            reporterId,
            targetType: req.body.targetType,
            targetId: req.body.targetId,
            targetOwnerId,
            reason: req.body.reason,
            ...(req.body.details !== undefined ? { notes: req.body.details } : {}),
            ...(currentListingStatus !== undefined ? { currentListingStatus } : {}),
          },
          ctx,
        );

        reply.code(201);
        return {
          data: {
            reportId: res.report.id,
            targetType: res.report.targetType,
            targetId: res.report.targetId,
            reason: res.report.reason,
            status: res.report.status,
            createdAt: res.report.createdAt.toISOString(),
          },
          meta: { requestId: req.requestId },
        };
      } catch (err) {
        mapDomainErrorToApiError(err);
      }
    },
  });
};

export default reportsRoutes;
