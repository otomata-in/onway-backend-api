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
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { mapDomainErrorToApiError } from '../listings/service.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

const MS_PER_HOUR = 3_600_000;

export const CreateReportResponseDtoSchema = ReportDtoSchema.extend({
  hiddenForReporter: z.boolean(),
  quarantined: z.boolean(),
  quarantineReason: z.string().nullable(),
  moderationActionId: z.string().uuid().nullable(),
});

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
        201: apiSuccessSchema(CreateReportResponseDtoSchema),
      },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const reporterId = req.authUser.userId;
      const currentNow = now();
      let targetOwnerId = '';
      let targetListingTitle: string | null = null;
      let currentListingStatus:
        | 'ACTIVE'
        | 'DRAFT'
        | 'PENDING_REVIEW'
        | 'RESERVED'
        | 'SOLD'
        | 'EXPIRED'
        | 'PAUSED'
        | 'REJECTED'
        | 'REMOVED'
        | undefined;

      const reporter =
        typeof app.prisma.user?.findUnique === 'function'
          ? await app.prisma.user.findUnique({
              where: { id: reporterId },
              select: {
                phoneVerified: true,
                govtIdVerified: true,
                trustScore: true,
                createdAt: true,
              },
            })
          : null;

      if (req.body.targetType === 'LISTING') {
        const listing = await app.prisma.listing.findUnique({
          where: { id: req.body.targetId },
          select: { id: true, sellerId: true, status: true, title: true },
        });
        if (!listing) {
          throw new ApiHttpError('NOT_FOUND', 'Reported listing not found');
        }
        targetOwnerId = listing.sellerId;
        targetListingTitle = listing.title ?? null;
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

      const reporterAccountAgeHours =
        reporter?.createdAt instanceof Date
          ? Math.max(
              0,
              (currentNow.getTime() - reporter.createdAt.getTime()) / MS_PER_HOUR,
            )
          : undefined;

      const ctx: MachineContext = {
        now: currentNow,
        actorId: reporterId,
        actorRole: req.authUser.role,
        actor: {
          kind: req.authUser.role,
          userId: reporterId,
          role: req.authUser.role,
          ...(reporter !== null
            ? {
                ...(typeof reporter.phoneVerified === 'boolean'
                  ? { phoneVerified: reporter.phoneVerified }
                  : {}),
                ...(typeof reporter.govtIdVerified === 'boolean'
                  ? { govtIdVerified: reporter.govtIdVerified }
                  : {}),
                ...(typeof reporter.trustScore === 'number'
                  ? { trustScore: reporter.trustScore }
                  : {}),
                ...(reporter.createdAt instanceof Date
                  ? { accountCreatedAt: reporter.createdAt }
                  : {}),
              }
            : {}),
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
            ...(reporterAccountAgeHours !== undefined
              ? { reporterAccountAgeHours }
              : {}),
            ...(reporter !== null && typeof reporter.govtIdVerified === 'boolean'
              ? { reporterGovtIdVerified: reporter.govtIdVerified }
              : {}),
            ...(reporter !== null && typeof reporter.trustScore === 'number'
              ? { reporterTrustScore: reporter.trustScore }
              : {}),
          },
          ctx,
        );

        if (res.quarantined && res.listingOwnerId) {
          const listingTitle = res.listingTitle ?? targetListingTitle ?? 'Your listing';
          await dispatchNotification(
            {
              prisma: app.prisma,
              ...(app.realtimeBroadcaster
                ? { broadcaster: app.realtimeBroadcaster }
                : {}),
              ...(app.queues ? { queues: app.queues } : {}),
              logger: app.log,
            },
            {
              userId: res.listingOwnerId,
              type: 'SAFETY_ALERT',
              titleEn: `Listing temporarily suspended: "${listingTitle}"`,
              titleMl: `പരസ്യം താൽക്കാലികമായി നിർത്തിവച്ചു: "${listingTitle}"`,
              bodyEn: `Your listing "${listingTitle}" has been temporarily suspended pending moderation review due to community safety reports. You can submit an appeal from your account.`,
              bodyMl: `കമ്മ്യൂണിറ്റി സുരക്ഷാ റിപ്പോർട്ടുകൾ കാരണം നിങ്ങളുടെ "${listingTitle}" എന്ന പരസ്യം മോഡറേഷൻ അവലോകനത്തിനായി താൽക്കാലികമായി നിർത്തിവച്ചിരിക്കുന്നു. നിങ്ങൾക്ക് അക്കൗണ്ടിൽ നിന്ന് അപ്പീൽ സമർപ്പിക്കാം.`,
              deepLink: `sellox://listing/${res.report.targetId}`,
              entityType: 'listing',
              entityId: res.report.targetId,
              data: {
                listingId: res.report.targetId,
                reportId: res.report.id,
                quarantineReason: res.quarantineReason,
                moderationActionId: res.moderationActionId,
              },
              dedupKey: `listing_quarantined:${res.report.targetId}:${res.moderationActionId ?? res.report.id}`,
              templateVars: { listingTitle },
            },
          );
        }

        reply.code(201);
        return {
          data: {
            reportId: res.report.id,
            targetType: res.report.targetType,
            targetId: res.report.targetId,
            reason: res.report.reason,
            status: res.report.status,
            createdAt: res.report.createdAt.toISOString(),
            hiddenForReporter: res.hiddenForReporter,
            quarantined: res.quarantined,
            quarantineReason: res.quarantineReason,
            moderationActionId: res.moderationActionId,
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
