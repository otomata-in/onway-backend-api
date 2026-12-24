import { loadQualifiedAtDates } from '../referrals/service.js';
import {
  SellerStatsQuerySchema,
  SellerStatsSummaryDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import { REFERRAL_REWARD_CONSTANTS, computeReferralQuota } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const meStatsRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/me/stats',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Fetch authenticated seller summary stats and active listing quota',
      querystring: SellerStatsQuerySchema,
      response: {
        200: apiSuccessSchema(SellerStatsSummaryDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const windowDays = req.query.windowDays ?? 30;
      const modeFilter =
        req.query.mode && req.query.mode !== 'all' ? { modeKey: req.query.mode } : {};

      const user = await app.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          quotaTier: true,
          isDealer: true,
          monthlyAdLimitBase: true,
          referralBonusAdsPerMonth: true,
          referralBonusAdsExpiresAt: true,
          referralBoostCreditsTotal: true,
          referralBoostCreditsUsed: true,
          ratingAvg: true,
          ratingCount: true,
          responseTimeMedianS: true,
        },
      });

      if (!user) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
      }

      const [activeCount, draftCount, soldCount, aggregate, qualifiedReferralsCount] =
        await Promise.all([
          app.prisma.listing.count({
            where: {
              sellerId: userId,
              deletedAt: null,
              status: { in: ['ACTIVE', 'RESERVED', 'PENDING_REVIEW'] },
              ...modeFilter,
            },
          }),
          app.prisma.listing.count({
            where: {
              sellerId: userId,
              deletedAt: null,
              status: 'DRAFT',
              ...modeFilter,
            },
          }),
          app.prisma.listing.count({
            where: {
              sellerId: userId,
              deletedAt: null,
              status: 'SOLD',
              ...modeFilter,
            },
          }),
          app.prisma.listing.aggregate({
            where: {
              sellerId: userId,
              deletedAt: null,
              ...modeFilter,
            },
            _sum: {
              viewsCount: true,
              savesCount: true,
              chatsCount: true,
            },
          }),
          typeof app.prisma.referral?.count === 'function'
            ? app.prisma.referral.count({
                where: {
                  referrerUserId: userId,
                  status: 'QUALIFIED',
                },
              })
            : Promise.resolve(0),
        ]);

      const qualifiedAtDates = await loadQualifiedAtDates(app.prisma, userId);
      const computedQuota = computeReferralQuota(
        {
          ...(qualifiedAtDates !== undefined ? { qualifiedAtDates } : {}),
          qualifiedReferralsCount,
          quotaTier: user.quotaTier,
          isDealer: user.isDealer,
          monthlyAdLimitBase:
            user.monthlyAdLimitBase ?? REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS,
          referralBonusAdsPerMonth: user.referralBonusAdsPerMonth ?? 0,
          referralBonusAdsExpiresAt: user.referralBonusAdsExpiresAt ?? null,
          referralBoostCreditsTotal: user.referralBoostCreditsTotal ?? 0,
          referralBoostCreditsUsed: user.referralBoostCreditsUsed ?? 0,
        },
        new Date(),
      );
      const quotaLimit = computedQuota.effectiveMonthlyAdsLimit;

      return {
        data: {
          activeCount,
          draftCount,
          soldCount,
          quotaLimit,
          windowDays,
          totalViews: aggregate._sum.viewsCount ?? 0,
          totalSaves: aggregate._sum.savesCount ?? 0,
          totalChats: aggregate._sum.chatsCount ?? 0,
          avgResponseTimeMinutes:
            user.responseTimeMedianS !== null
              ? Math.round(user.responseTimeMedianS / 60)
              : null,
          ratingAvg: user.ratingAvg !== null ? Number(user.ratingAvg) : null,
          ratingCount: user.ratingCount,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meStatsRoutes;
