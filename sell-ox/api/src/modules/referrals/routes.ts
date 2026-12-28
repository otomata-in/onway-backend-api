import {
  ClaimReferralCodeBodySchema,
  ClaimReferralCodeResponseSchema,
  MeReferralsDashboardDtoSchema,
  PublicReferralCodeLookupDtoSchema,
  RedeemReferralBoostBodySchema,
  RedeemReferralBoostResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { ReferralsApiService } from './service.js';

export interface ReferralsRoutesOptions {
  readonly now?: () => Date;
}

const ReferralCodeParamsSchema = z.object({
  code: z.string().trim().min(3).max(24),
});

const ListingBoostParamsSchema = z.object({
  id: z.string().uuid(),
});

const OptionalListingBoostBodySchema = z
  .object({
    listingId: z.string().uuid().optional(),
  })
  .optional();

const referralsRoutes: FastifyPluginAsync<ReferralsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ReferralsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new ReferralsApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/referrals/code/:code',
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: ['Referrals'],
      summary: 'Public zero-PII referral code lookup for invite landing pages',
      params: ReferralCodeParamsSchema,
      response: {
        200: apiSuccessSchema(PublicReferralCodeLookupDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'public, max-age=60');
      const data = await service.lookupPublicCode(req.params.code);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/referrals',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me', 'Referrals'],
      summary:
        'Fetch authenticated user referral code, milestones, monthly ad quota, and free 5-day boost credits',
      response: {
        200: apiSuccessSchema(MeReferralsDashboardDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getMyReferralsDashboard(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/me/referrals/claim',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me', 'Referrals'],
      summary: 'Claim a friend referral code within 48 hours of account creation',
      body: ClaimReferralCodeBodySchema,
      response: {
        200: apiSuccessSchema(ClaimReferralCodeResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.claimReferralCode(
        req.authUser.userId,
        req.body.referralCode,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/boosts/redeem-referral',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Boosts', 'Referrals'],
      summary:
        'Redeem 1 free 5-day referral boost credit on an owned ACTIVE listing',
      body: RedeemReferralBoostBodySchema,
      response: {
        201: apiSuccessSchema(RedeemReferralBoostResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.redeemReferralBoost(
        req.authUser.userId,
        req.body.listingId,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/boost/referral',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Boosts', 'Listings', 'Referrals'],
      summary:
        'Redeem 1 free 5-day referral boost credit on an owned ACTIVE listing by ID',
      params: ListingBoostParamsSchema,
      body: OptionalListingBoostBodySchema,
      response: {
        201: apiSuccessSchema(RedeemReferralBoostResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const listingId = req.body?.listingId ?? req.params.id;
      const data = await service.redeemReferralBoost(
        req.authUser.userId,
        listingId,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });
};

export default referralsRoutes;
