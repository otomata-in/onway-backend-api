import {
  ConversationIdParamSchema,
  CreateDealReviewRequestSchema,
  DealReviewDtoSchema,
  DealReviewIdParamSchema,
  UpdateDealReviewRequestSchema,
  UserIdParamSchema,
  UserReviewsListQuerySchema,
  UserReviewsListResponseSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { ReviewsApiService } from './service.js';

export interface ReviewsRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Phase 3 Post-Deal Verified Reviews (`P3-API-01`, `04 §2.8`, `10 §13`):
 * - `POST /v1/conversations/:id/review`
 * - `PATCH /v1/reviews/:id`
 * - `GET /v1/users/:id/reviews`
 */
const reviewsRoutes: FastifyPluginAsync<ReviewsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ReviewsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new ReviewsApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/review',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Submit a verified post-deal review (requires COMPLETED/SOLD deal within 14d window)',
      params: ConversationIdParamSchema,
      body: CreateDealReviewRequestSchema,
      response: { 201: apiSuccessSchema(DealReviewDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.submitReview(
        req.params.id,
        req.authUser.userId,
        req.body,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/reviews/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Edit your deal review once within 48 hours of submission',
      params: DealReviewIdParamSchema,
      body: UpdateDealReviewRequestSchema,
      response: { 200: apiSuccessSchema(DealReviewDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.updateReview(
        req.params.id,
        req.authUser.userId,
        req.body,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/users/:id/reviews',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Reviews'],
      summary: 'List public verified post-deal reviews received by a user (zero PII)',
      params: UserIdParamSchema,
      querystring: UserReviewsListQuerySchema,
      response: { 200: apiSuccessSchema(UserReviewsListResponseSchema) },
    },
    handler: async (req) => {
      const data = await service.listUserReviews(req.params.id, req.query);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default reviewsRoutes;

