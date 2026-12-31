import crypto from 'node:crypto';
import {
  AiDraftJobDtoSchema,
  type AiDraftJobDto,
  type AiListingDraftJobPayload,
  CreateAiDraftRequestSchema,
  QUEUE_NAMES,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  buildAiLanguageSteeringInstruction,
  resolveUserLanguage,
} from '../../i18n/index.js';

export type AiDraftJobProducer = (payload: AiListingDraftJobPayload) => Promise<unknown>;

export interface AiListingDraftRoutesOptions {
  /** Injectable queue producer for `ai.listing_draft` jobs (defaults to `app.queues.enqueue`). */
  readonly enqueueDraftJob?: AiDraftJobProducer;
  readonly providerName?: string;
  readonly now?: () => Date;
}

const aiListingDraftRoutes: FastifyPluginAsync<AiListingDraftRoutesOptions> = async (
  app: FastifyInstance,
  opts: AiListingDraftRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const nowFn = opts.now ?? (() => new Date());
  const providerName = opts.providerName ?? app.config.AI_PROVIDER ?? 'mock';

  const enqueue: AiDraftJobProducer =
    opts.enqueueDraftJob ??
    ((payload: AiListingDraftJobPayload) =>
      app.queues.enqueue(QUEUE_NAMES.AI_LISTING_DRAFT, payload, {
        jobId: payload.aiJobId,
      }));

  typed.route({
    method: 'POST',
    url: '/v1/ai/listing-draft',
    config: { rateLimit: 'RATE_AI', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI'],
      summary: 'Queue an asynchronous AI listing draft generation job',
      body: CreateAiDraftRequestSchema,
      response: { 202: apiSuccessSchema(AiDraftJobDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = nowFn();
      const jobId = crypto.randomUUID();
      const language = resolveUserLanguage(req.body.locale);
      const languageInstruction = buildAiLanguageSteeringInstruction(language);
      const inputJson = {
        mediaIds: req.body.mediaIds,
        ...(req.body.modeKeyHint !== undefined ? { modeKeyHint: req.body.modeKeyHint } : {}),
        ...(req.body.categoryKeyHint !== undefined
          ? { categoryKeyHint: req.body.categoryKeyHint }
          : {}),
        ...(req.body.listingTypeHint !== undefined
          ? { listingTypeHint: req.body.listingTypeHint }
          : {}),
        ...(req.body.userNote !== undefined ? { userNote: req.body.userNote } : {}),
        locale: language,
        ...(languageInstruction !== null ? { languageInstruction } : {}),
      };

      const created = await app.prisma.aiJob.create({
        data: {
          id: jobId,
          userId: req.authUser.userId,
          type: 'LISTING_DRAFT',
          status: 'QUEUED',
          draftResolution: 'PENDING',
          provider: providerName,
          inputJson,
          createdAt: now,
          updatedAt: now,
        },
      });

      const queuePayload: AiListingDraftJobPayload = {
        aiJobId: created.id,
        userId: req.authUser.userId,
        mediaIds: req.body.mediaIds,
        ...(req.body.modeKeyHint !== undefined ? { modeHint: req.body.modeKeyHint } : {}),
        ...(req.body.userNote !== undefined ? { voiceTranscript: req.body.userNote } : {}),
        language,
      };

      await enqueue(queuePayload);

      const data: AiDraftJobDto = {
        id: created.id,
        status: created.status,
        mediaIds: req.body.mediaIds,
        suggestion: null,
        errorMessage: null,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        completedAt: null,
      };

      return reply.code(202).send({ data, meta: { requestId: req.requestId } });
    },
  });
};

export default aiListingDraftRoutes;
