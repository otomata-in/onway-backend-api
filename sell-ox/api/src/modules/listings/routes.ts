import {
  CompareListingsResponseSchema,
  CreateListingDraftBodySchema,
  ListingIdOrCodeParamSchema,
  ListingStatusChangeResponseSchema,
  MarkSoldBodySchema,
  PublishListingBodySchema,
  RecordListingViewResponseSchema,
  ReserveListingBodySchema,
  SimilarListingsQuerySchema,
  SimilarListingsResponseSchema,
  UpdateListingBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { ListingService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { bulkListingActionRoutes } from './bulkAction.js';
import {
  type GetListingDetailFn,
  type GetSimilarListingsFn,
  ListingsApiService,
} from './service.js';
import { ListingViewRecorder } from './views.js';

export interface ListingsRoutesOptions {
  readonly listingService?: ListingService;
  readonly getDetail?: GetListingDetailFn;
  readonly getSimilar?: GetSimilarListingsFn;
  readonly viewDedupTtlSec?: number;
  readonly now?: () => Date;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

const CompareQuerySchema = z.object({
  ids: z.string().trim().min(1),
});

const listingsRoutes: FastifyPluginAsync<ListingsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ListingsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new ListingsApiService({
    prisma: app.prisma,
    fuzzSecret: app.config.LOCATION_FUZZ_SECRET,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.listingService !== undefined ? { listingService: opts.listingService } : {}),
    ...(opts.getDetail !== undefined ? { getDetail: opts.getDetail } : {}),
    ...(opts.getSimilar !== undefined ? { getSimilar: opts.getSimilar } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });
  const viewRecorder = new ListingViewRecorder({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.viewDedupTtlSec !== undefined ? { dedupTtlSec: opts.viewDedupTtlSec } : {}),
  });

  // Register `/compare` and `/bulk-action` BEFORE `/:id` so Fastify does not match them as `:id`.
  await app.register(bulkListingActionRoutes);

  typed.route({
    method: 'GET',
    url: '/v1/listings/compare',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Compare 2 to 4 listings side-by-side without private location or seller PII',
      querystring: CompareQuerySchema,
      response: {
        200: apiSuccessSchema(CompareListingsResponseSchema),
      },
    },
    handler: async (req) => {
      const data = await service.compareListings(
        req.query.ids,
        req.authUser?.userId ?? null,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Create a new listing draft',
      body: CreateListingDraftBodySchema,
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createDraft(
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Fetch public listing detail by UUID or publicCode',
      params: ListingIdOrCodeParamSchema,
    },
    handler: async (req) => {
      const data = await service.getListingByIdOrCode(
        req.params.id,
        req.authUser?.userId ?? null,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/listings/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Update an editable listing',
      params: UuidParamSchema,
      body: UpdateListingBodySchema,
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.updateListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/listings/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Remove a listing',
      params: UuidParamSchema,
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.deleteListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/publish',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Publish a listing draft',
      params: UuidParamSchema,
      body: PublishListingBodySchema.optional(),
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.publishListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
        req.body ?? { acceptWarnings: false },
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/mark-sold',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Mark listing as sold',
      params: UuidParamSchema,
      body: MarkSoldBodySchema.optional(),
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.markSold(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
        req.body ?? { channel: 'SELLOX_CHAT' },
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/reserve',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Temporarily reserve a listing',
      params: UuidParamSchema,
      body: ReserveListingBodySchema.optional(),
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.reserveListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
        req.body ?? { hours: 24 },
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/renew',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Renew an expiring or expired listing',
      params: UuidParamSchema,
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.renewListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/release-reservation',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Release a reservation and return the listing to ACTIVE',
      params: UuidParamSchema,
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.releaseReservation(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/duplicate',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Duplicate or relist a listing as a new draft (copies photos and plot boundary)',
      params: UuidParamSchema,
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.duplicateListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/pause',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Pause an active listing (DEC-001 REC-05)',
      params: UuidParamSchema,
      response: {
        200: apiSuccessSchema(ListingStatusChangeResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.pauseListing(
        req.authUser.userId,
        req.authUser.role,
        req.params.id,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id/similar',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Fetch similar and cheaper nearby listings',
      params: UuidParamSchema,
      querystring: SimilarListingsQuerySchema,
      response: {
        200: apiSuccessSchema(SimilarListingsResponseSchema),
      },
    },
    handler: async (req) => {
      const data = await service.getSimilar(
        req.params.id,
        req.query.limit,
        req.authUser?.userId ?? null,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id/price-history',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Fetch historical price changes for a listing',
      params: UuidParamSchema,
    },
    handler: async (req) => {
      const data = await service.getPriceHistory(req.params.id);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/listings/:id/view',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Listings'],
      summary: 'Record a session-deduplicated listing view',
      params: UuidParamSchema,
      response: {
        200: apiSuccessSchema(RecordListingViewResponseSchema),
      },
    },
    handler: async (req) => {
      const sessionHint =
        typeof req.headers['x-device-id'] === 'string'
          ? req.headers['x-device-id']
          : null;
      const data = await viewRecorder.recordView({
        listingId: req.params.id,
        viewerId: req.authUser?.userId ?? null,
        sessionHint,
        ip: req.ip,
        userAgent:
          typeof req.headers['user-agent'] === 'string'
            ? req.headers['user-agent']
            : null,
        ...(opts.now ? { now: opts.now() } : {}),
      });
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default listingsRoutes;
