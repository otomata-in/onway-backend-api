import { apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

const AppFeedbackCategorySchema = z.enum(['BUG', 'IDEA', 'PRAISE', 'OTHER']);
const AppFeedbackPlatformSchema = z.enum(['android', 'web', 'ios']);

const CreateAppFeedbackBodySchema = z.object({
  category: AppFeedbackCategorySchema,
  rating: z.number().int().min(1).max(5).optional(),
  message: z.string().trim().min(3).max(2000),
  appVersion: z.string().trim().max(40).optional(),
  platform: AppFeedbackPlatformSchema.optional(),
  locale: z.string().trim().max(20).optional(),
});

const CreateAppFeedbackResponseDataSchema = z.object({
  id: z.string().uuid(),
});

const ListAppFeedbackQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: z.string().uuid().optional(),
});

const AppFeedbackItemSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  category: z.string(),
  rating: z.number().int().nullable(),
  message: z.string(),
  appVersion: z.string().nullable(),
  platform: z.string().nullable(),
  locale: z.string().nullable(),
  createdAt: z.string(),
});

const ListAppFeedbackResponseDataSchema = z.object({
  items: z.array(AppFeedbackItemSchema),
  nextCursor: z.string().uuid().nullable(),
});

const feedbackRoutes: FastifyPluginAsync = async (app: FastifyInstance): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');

  typed.route({
    method: 'POST',
    url: '/v1/app-feedback',
    config: { rateLimit: 'RATE_REPORT' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Feedback'],
      summary: 'Submit app feedback (authenticated or anonymous)',
      body: CreateAppFeedbackBodySchema,
      response: {
        201: apiSuccessSchema(CreateAppFeedbackResponseDataSchema),
      },
    },
    handler: async (req, reply) => {
      const row = await app.prisma.appFeedback.create({
        data: {
          userId: req.authUser?.userId ?? null,
          category: req.body.category,
          rating: req.body.rating ?? null,
          message: req.body.message,
          appVersion: req.body.appVersion ?? null,
          platform: req.body.platform ?? null,
          locale: req.body.locale ?? null,
        },
        select: { id: true },
      });

      return reply.code(201).send({
        data: { id: row.id },
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/app-feedback',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'List submitted app feedback (MODERATOR/ADMIN only)',
      querystring: ListAppFeedbackQuerySchema,
      response: {
        200: apiSuccessSchema(ListAppFeedbackResponseDataSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { limit, cursor } = req.query;

      const rows = await app.prisma.appFeedback.findMany({
        take: limit + 1,
        ...(cursor !== undefined ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          userId: true,
          category: true,
          rating: true,
          message: true,
          appVersion: true,
          platform: true,
          locale: true,
          createdAt: true,
        },
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null;

      return {
        data: {
          items: pageRows.map((row) => ({
            id: row.id,
            userId: row.userId,
            category: row.category,
            rating: row.rating,
            message: row.message,
            appVersion: row.appVersion,
            platform: row.platform,
            locale: row.locale,
            createdAt: row.createdAt.toISOString(),
          })),
          nextCursor,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default feedbackRoutes;
