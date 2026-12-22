import {
  CompleteUploadBodySchema,
  CompleteUploadResponseSchema,
  DeleteMediaResponseSchema,
  ListingMediaDtoSchema,
  MediaIdParamSchema,
  MediaPurposeSchema,
  MediaTypeSchema,
  PresignUploadResponseSchema,
  ReorderMediaBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { ListingService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { MediaService } from './service.js';

export interface MediaRoutesOptions {
  readonly listingService?: ListingService;
  readonly allowVideoUploads?: boolean;
  readonly generateMediaId?: () => string;
  readonly now?: () => Date;
}

/**
 * Route-level presign schema intentionally permits arbitrary `mimeType` strings
 * and integer `sizeBytes` so `MediaService.validateUploadMimeAndSize` can emit
 * canonical `415 UNSUPPORTED_MEDIA_TYPE` (for non-image / SVG) and `413 PAYLOAD_TOO_LARGE`
 * (for >15 MB images) rather than Fastify's default `400 VALIDATION_ERROR`.
 */
const PresignUploadRouteBodySchema = z.object({
  purpose: MediaPurposeSchema,
  listingId: z.string().uuid().optional(),
  type: MediaTypeSchema.default('IMAGE'),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  takenInApp: z.boolean().default(false),
  clientExifCapturedAt: z.string().datetime().optional(),
});

const ListingIdParamSchema = z.object({
  id: z.string().uuid(),
});

const mediaRoutes: FastifyPluginAsync<MediaRoutesOptions> = async (
  app: FastifyInstance,
  opts: MediaRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new MediaService({
    prisma: app.prisma,
    s3: app.s3,
    queues: app.queues,
    ...(opts.allowVideoUploads !== undefined
      ? { allowVideoUploads: opts.allowVideoUploads }
      : {}),
    ...(opts.listingService !== undefined
      ? { listingService: opts.listingService }
      : {}),
    ...(opts.generateMediaId !== undefined
      ? { generateMediaId: opts.generateMediaId }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/media/upload-url',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Media'],
      summary: 'Generate a 10-minute presigned S3/R2 PUT URL for direct media upload',
      body: PresignUploadRouteBodySchema,
      response: {
        201: apiSuccessSchema(PresignUploadResponseSchema),
      },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await service.createUploadUrl(req.authUser.userId, req.body);
      reply.code(201);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/media/:id/complete',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Media'],
      summary: 'Verify uploaded media via HeadObject and enqueue media.process',
      params: MediaIdParamSchema,
      body: CompleteUploadBodySchema.optional(),
      response: {
        202: apiSuccessSchema(CompleteUploadResponseSchema),
      },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await service.completeUpload(
        req.authUser.userId,
        req.params.id,
        req.body,
      );
      reply.code(202);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/media/:id',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Media'],
      summary: 'Delete a listing media item (protects last READY photo on live listings)',
      params: MediaIdParamSchema,
      response: {
        200: apiSuccessSchema(DeleteMediaResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await service.deleteMedia(req.authUser.userId, req.params.id);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/listings/:id/media/order',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Media'],
      summary: 'Reorder media items attached to a listing',
      params: ListingIdParamSchema,
      body: ReorderMediaBodySchema,
      response: {
        200: apiSuccessSchema(z.array(ListingMediaDtoSchema)),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await service.reorderListingMedia(
        req.authUser.userId,
        req.params.id,
        req.body,
      );
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default mediaRoutes;

