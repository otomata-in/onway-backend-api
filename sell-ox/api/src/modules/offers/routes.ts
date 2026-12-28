import {
  AcceptOfferRequestSchema,
  ConversationIdParamSchema,
  CounterOfferRequestSchema,
  CreateOfferRequestSchema,
  DeclineOfferRequestSchema,
  OfferActionResponseSchema,
  OfferIdParamSchema,
  OfferSummaryDtoSchema,
  WithdrawOfferRequestSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { OfferService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { OffersApiService } from './service.js';

export interface OffersRoutesOptions {
  readonly offerService?: OfferService;
  readonly now?: () => Date;
}

const offersRoutes: FastifyPluginAsync<OffersRoutesOptions> = async (
  app: FastifyInstance,
  opts: OffersRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new OffersApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.offerService !== undefined ? { offerService: opts.offerService } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/offers',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'Submit a structured offer inside a conversation',
      params: ConversationIdParamSchema,
      body: CreateOfferRequestSchema,
      response: { 201: apiSuccessSchema(OfferActionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createOffer(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return reply.code(201).send({ data, meta: { requestId: req.requestId } });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/conversations/:id/offers',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'List structured offers in a conversation (participants only)',
      params: ConversationIdParamSchema,
      response: { 200: apiSuccessSchema(z.array(OfferSummaryDtoSchema)) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listConversationOffers(
        req.params.id,
        req.authUser.userId,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/offers/:id/accept',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'Accept a pending offer and reserve the listing',
      params: OfferIdParamSchema,
      body: AcceptOfferRequestSchema.optional(),
      response: { 200: apiSuccessSchema(OfferActionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.acceptOffer(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/offers/:id/decline',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'Decline a pending offer',
      params: OfferIdParamSchema,
      body: DeclineOfferRequestSchema.optional(),
      response: { 200: apiSuccessSchema(OfferActionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.declineOffer(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/offers/:id/counter',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'Counter a pending offer with strict turn-taking',
      params: OfferIdParamSchema,
      body: CounterOfferRequestSchema,
      response: { 201: apiSuccessSchema(OfferActionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.counterOffer(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return reply.code(201).send({ data, meta: { requestId: req.requestId } });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/offers/:id/withdraw',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Offers'],
      summary: 'Withdraw your own pending offer',
      params: OfferIdParamSchema,
      body: WithdrawOfferRequestSchema.optional(),
      response: { 200: apiSuccessSchema(OfferActionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.withdrawOffer(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default offersRoutes;
