import {
  CreateListingImportBodySchema,
  DecideListingImportBodySchema,
  ListingImportActionResultDtoSchema,
  ListingImportBatchDtoSchema,
  ListingImportDetailDtoSchema,
  ListingImportPhotoBodySchema,
  ListingImportPhotoCompleteDtoSchema,
  ListingImportPhotoUploadDtoSchema,
  ListingImportSelectionBodySchema,
  PaginationMetaSchema,
  PublishListingImportBodySchema,
  UndoListingImportBodySchema,
  UpdateListingImportItemBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { MediaService } from '../media/service.js';
import { ListingImportService } from './service.js';

export interface ImportsRoutesOptions {
  readonly now?: () => Date;
}

/** 1,000,000 characters take up to 6 bytes each when a client sends them as `\uXXXX`. */
const CREATE_BODY_LIMIT_BYTES = 6 * 1_000_000 + 64 * 1024;

const BatchParamsSchema = z.object({ id: z.string().uuid() });
const ItemParamsSchema = BatchParamsSchema.extend({ itemId: z.string().uuid() });
const PhotoParamsSchema = ItemParamsSchema.extend({ mediaId: z.string().uuid() });

const ListImportsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).optional(),
});

const PaginatedImportsSchema = z.object({
  data: z.array(ListingImportBatchDtoSchema),
  meta: PaginationMetaSchema.extend({ requestId: z.string().min(1) }),
});

const CursorSchema = z.object({ createdAt: z.string().datetime(), id: z.string().uuid() });

/** A request without a body reaches the validator as `null`. */
const OptionalSelectionSchema = ListingImportSelectionBodySchema.nullish();

const DetailResponseSchema = apiSuccessSchema(ListingImportDetailDtoSchema);
const ActionResponseSchema = apiSuccessSchema(ListingImportActionResultDtoSchema);

function encodeCursor(batch: { readonly createdAt: string; readonly id: string }): string {
  return Buffer.from(
    JSON.stringify({ createdAt: batch.createdAt, id: batch.id }),
    'utf8',
  ).toString('base64url');
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  try {
    const parsed = CursorSchema.parse(
      JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')),
    );
    return { createdAt: new Date(parsed.createdAt), id: parsed.id };
  } catch (err) {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor', { cause: err });
  }
}

function staffId(req: FastifyRequest): string {
  if (!req.authUser) {
    throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
  }
  return req.authUser.userId;
}

/**
 * Listing Import Portal (`docs/16_LISTING_IMPORT_PORTAL.md`, `DEC-002`).
 * Staff only: `MODERATOR` and `ADMIN` prepare and review, only `ADMIN` writes listings.
 */
const importsRoutes: FastifyPluginAsync<ImportsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ImportsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const clock = opts.now !== undefined ? { now: opts.now } : {};
  const service = new ListingImportService({
    prisma: app.prisma,
    mediaService: new MediaService({
      prisma: app.prisma,
      s3: app.s3,
      queues: app.queues,
      ...clock,
    }),
    fuzzSecret: app.config.LOCATION_FUZZ_SECRET,
    logger: app.log,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...clock,
  });
  const requireStaff = app.requireRole('MODERATOR', 'ADMIN');
  const requireAdmin = app.requireRole('ADMIN');

  app.addHook('onRequest', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store');
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports',
    bodyLimit: CREATE_BODY_LIMIT_BYTES,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Create an import batch from pasted text, CSV or JSON and check every row',
      body: CreateListingImportBodySchema,
      response: { 201: DetailResponseSchema },
    },
    handler: async (req, reply) => {
      const data = await service.createBatch(staffId(req), req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/imports',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'List import batches, newest first',
      querystring: ListImportsQuerySchema,
      response: { 200: PaginatedImportsSchema },
    },
    handler: async (req) => {
      const { limit, cursor } = req.query;
      const { batches, hasMore } = await service.listBatches({
        limit,
        before: cursor !== undefined ? decodeCursor(cursor) : null,
      });
      const last = batches.at(-1);
      return {
        data: batches,
        meta: {
          requestId: req.requestId,
          cursor: cursor ?? null,
          nextCursor: hasMore && last ? encodeCursor(last) : null,
          hasMore,
          limit,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/imports/:id',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Fetch one import batch with its rows, photos and activity',
      params: BatchParamsSchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.getDetail(req.params.id),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/admin/imports/:id/items/:itemId',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Edit one row that is not applied yet and check it again',
      params: ItemParamsSchema,
      body: UpdateListingImportItemBodySchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.updateItem(staffId(req), req.params.id, req.params.itemId, req.body),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/revalidate',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Run the checks again on rows that are not applied yet',
      params: BatchParamsSchema,
      body: OptionalSelectionSchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.revalidate(staffId(req), req.params.id, req.body?.itemIds),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/decide',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Approve or reject rows',
      params: BatchParamsSchema,
      body: DecideListingImportBodySchema,
      response: { 200: ActionResponseSchema },
    },
    handler: async (req) => ({
      data: await service.decide(staffId(req), req.params.id, req.body),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/reopen',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Bring undone or rejected rows back to review',
      params: BatchParamsSchema,
      body: OptionalSelectionSchema,
      response: { 200: ActionResponseSchema },
    },
    handler: async (req) => ({
      data: await service.reopen(staffId(req), req.params.id, req.body?.itemIds),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/apply',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireAdmin],
    schema: {
      tags: ['Admin'],
      summary: 'Write approved rows to the database as drafts or updates (ADMIN only)',
      params: BatchParamsSchema,
      body: OptionalSelectionSchema,
      response: { 200: ActionResponseSchema },
    },
    handler: async (req) => ({
      data: await service.apply(staffId(req), req.params.id, req.body?.itemIds),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/publish',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireAdmin],
    schema: {
      tags: ['Admin'],
      summary: 'Publish applied drafts under the normal listing rules (ADMIN only)',
      params: BatchParamsSchema,
      body: PublishListingImportBodySchema,
      response: { 200: ActionResponseSchema },
    },
    handler: async (req) => ({
      data: await service.publish(staffId(req), req.params.id, req.body.itemIds),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/undo',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireAdmin],
    schema: {
      tags: ['Admin'],
      summary: 'Undo a whole batch or chosen rows (ADMIN only)',
      params: BatchParamsSchema,
      body: UndoListingImportBodySchema,
      response: { 200: ActionResponseSchema },
    },
    handler: async (req) => ({
      data: await service.undo(staffId(req), req.params.id, req.body),
      meta: { requestId: req.requestId },
    }),
  });

  // Two calls per photo: the write bucket (30/min) would stop staff after 15 photos.
  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/items/:itemId/photos',
    config: { rateLimit: 'RATE_DEFAULT', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Get a presigned upload URL for a photo of an applied row',
      params: ItemParamsSchema,
      body: ListingImportPhotoBodySchema,
      response: { 201: apiSuccessSchema(ListingImportPhotoUploadDtoSchema) },
    },
    handler: async (req, reply) => {
      const data = await service.createPhotoUpload(req.params.id, req.params.itemId, req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/imports/:id/items/:itemId/photos/:mediaId/complete',
    config: { rateLimit: 'RATE_DEFAULT', idempotency: true },
    preHandler: [requireStaff],
    schema: {
      tags: ['Admin'],
      summary: 'Confirm a photo upload and start image processing',
      params: PhotoParamsSchema,
      response: { 200: apiSuccessSchema(ListingImportPhotoCompleteDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.completePhotoUpload(
        staffId(req),
        req.params.id,
        req.params.itemId,
        req.params.mediaId,
      ),
      meta: { requestId: req.requestId },
    }),
  });
};

export default importsRoutes;
