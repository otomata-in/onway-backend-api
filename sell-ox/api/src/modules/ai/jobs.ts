import {
  AiDraftJobDtoSchema,
  type AiDraftJobDto,
  AiDraftSuggestionDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const AiJobIdParamSchema = z.object({
  id: z.string().uuid(),
});

function extractMediaIds(inputJson: unknown): string[] {
  if (inputJson && typeof inputJson === 'object' && 'mediaIds' in inputJson) {
    const raw = (inputJson as { mediaIds?: unknown }).mediaIds;
    if (Array.isArray(raw)) {
      return raw.filter((v): v is string => typeof v === 'string');
    }
  }
  return [];
}

function parseSuggestion(outputJson: unknown): AiDraftJobDto['suggestion'] {
  if (!outputJson || typeof outputJson !== 'object') {
    return null;
  }
  const parsed = AiDraftSuggestionDtoSchema.safeParse(outputJson);
  return parsed.success ? parsed.data : null;
}

const aiJobsRoutes: FastifyPluginAsync = async (app: FastifyInstance): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/ai/jobs/:id',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI'],
      summary: 'Poll owner-scoped status and output for an AI job',
      params: AiJobIdParamSchema,
      response: { 200: apiSuccessSchema(AiDraftJobDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const job = await app.prisma.aiJob.findUnique({
        where: { id: req.params.id },
      });

      if (!job) {
        throw new ApiHttpError('NOT_FOUND', `AI job "${req.params.id}" not found`);
      }

      if (job.userId !== req.authUser.userId) {
        throw new ApiHttpError('FORBIDDEN', 'Only the job owner can access this AI job');
      }

      const data: AiDraftJobDto = {
        id: job.id,
        status: job.status,
        mediaIds: extractMediaIds(job.inputJson),
        suggestion: parseSuggestion(job.outputJson),
        errorMessage: job.errorText ?? null,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString(),
        completedAt: job.completedAt ? job.completedAt.toISOString() : null,
      };

      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default aiJobsRoutes;
