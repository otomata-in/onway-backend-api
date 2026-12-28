import {
  AnswerQuestionRequestSchema,
  CreateQuestionRequestSchema,
  ListingQuestionDtoSchema,
  ListingQuestionsListResponseSchema,
  ListingQuestionsQuerySchema,
  QuestionIdParamSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { QuestionsApiService } from './service.js';

const ListingIdParamSchema = z.object({
  id: z.string().uuid(),
});

export interface QuestionsRoutesOptions {
  readonly now?: () => Date;
}

const questionsRoutes: FastifyPluginAsync<QuestionsRoutesOptions> = async (
  app: FastifyInstance,
  opts: QuestionsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new QuestionsApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id/questions',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Questions'],
      summary: 'List public Q&A entries for a listing without exposing PII',
      params: ListingIdParamSchema,
      querystring: ListingQuestionsQuerySchema,
      response: { 200: apiSuccessSchema(ListingQuestionsListResponseSchema) },
    },
    handler: async (req) => {
      const data = await service.listQuestions(req.params.id, req.query);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/questions',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Questions'],
      summary: 'Post a public question on a listing',
      params: ListingIdParamSchema,
      body: CreateQuestionRequestSchema,
      response: { 201: apiSuccessSchema(ListingQuestionDtoSchema) },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.askQuestion(req.params.id, req.authUser.userId, req.body);
      return reply.code(201).send({ data, meta: { requestId: req.requestId } });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/questions/:id/answer',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Questions'],
      summary: 'Answer a public question on a listing (listing owner only)',
      params: QuestionIdParamSchema,
      body: AnswerQuestionRequestSchema,
      response: { 200: apiSuccessSchema(ListingQuestionDtoSchema) },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.answerQuestion(
        req.params.id,
        req.authUser.userId,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default questionsRoutes;
