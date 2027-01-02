import {
  AddDealerLinkBodySchema,
  AssignDealersBodySchema,
  AssignDealersResultDtoSchema,
  CreateDealerBodySchema,
  CreateDealerFileBodySchema,
  CreateDealerTeamMemberBodySchema,
  DealerDetailDtoSchema,
  DealerFacetsDtoSchema,
  DealerFileUploadDtoSchema,
  DealerFileUrlDtoSchema,
  DealerFilterQuerySchema,
  DealerImportDtoSchema,
  DealerImportPreviewDtoSchema,
  DealerPortalMeDtoSchema,
  DealerTeamMemberDtoSchema,
  ImportDealersBodySchema,
  ListDealersQuerySchema,
  LogDealerContactBodySchema,
  PaginatedDealersSchema,
  UndoDealerImportResultDtoSchema,
  UpdateDealerBodySchema,
  UpdateDealerTeamMemberBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { createDealerAccessGuard, dealerActor, requireTeamManager } from './access.js';
import { DealerService } from './service.js';

export interface DealersRoutesOptions {
  readonly now?: () => Date;
}

const BASE = '/v1/admin/dealers';
const TAGS = ['Dealer Campaign'];

/** Room for 2000 sheet rows. */
const IMPORT_BODY_LIMIT_BYTES = 8 * 1024 * 1024;

const IdParamsSchema = z.object({ id: z.string().uuid() });
const FileParamsSchema = IdParamsSchema.extend({ fileId: z.string().uuid() });

const DetailResponseSchema = apiSuccessSchema(DealerDetailDtoSchema);

function encodeCursor(offset: number): string {
  return Buffer.from(String(offset), 'utf8').toString('base64url');
}

function decodeCursor(cursor: string | undefined): number {
  if (cursor === undefined) {
    return 0;
  }
  const offset = Buffer.from(cursor, 'base64url').toString('utf8');
  if (!/^\d{1,9}$/.test(offset)) {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
  }
  return Number(offset);
}

/**
 * Dealer Invite Campaign Portal (`docs/17_DEALER_CAMPAIGN_PORTAL.md`, `DEC-003`).
 * For staff and for the calling team, whose members need no staff role.
 */
const dealersRoutes: FastifyPluginAsync<DealersRoutesOptions> = async (
  app: FastifyInstance,
  opts: DealersRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new DealerService({
    prisma: app.prisma,
    s3: app.s3,
    logger: app.log,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  app.decorateRequest('dealerActor', null);
  app.addHook('onRequest', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store');
  });
  // On the whole plugin, so a new route cannot forget it.
  app.addHook('preHandler', createDealerAccessGuard(app));

  typed.route({
    method: 'GET',
    url: `${BASE}/me`,
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: TAGS,
      summary: 'Who is signed in to the dealer portal and what they may do',
      response: { 200: apiSuccessSchema(DealerPortalMeDtoSchema) },
    },
    handler: async (req) => {
      const { name, memberId, isAdmin } = dealerActor(req);
      return {
        data: { name, memberId, canManageTeam: isAdmin },
        meta: { requestId: req.requestId },
      };
    },
  });

  // --------------------------------------------------------------------------
  // Dealers
  // --------------------------------------------------------------------------

  typed.route({
    method: 'GET',
    url: BASE,
    config: { rateLimit: 'RATE_SEARCH' },
    schema: {
      tags: TAGS,
      summary: 'List dealers with filters',
      querystring: ListDealersQuerySchema,
      response: { 200: PaginatedDealersSchema },
    },
    handler: async (req) => {
      const { cursor, limit } = req.query;
      const offset = decodeCursor(cursor);
      const { dealers, total, hasMore } = await service.list(req.query, offset);
      return {
        data: dealers,
        meta: {
          requestId: req.requestId,
          cursor: cursor ?? null,
          nextCursor: hasMore ? encodeCursor(offset + limit) : null,
          hasMore,
          limit,
          total,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: `${BASE}/facets`,
    config: { rateLimit: 'RATE_SEARCH' },
    schema: {
      tags: TAGS,
      summary: 'Counts for each filter choice',
      querystring: DealerFilterQuerySchema,
      response: { 200: apiSuccessSchema(DealerFacetsDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.facets(req.query),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'GET',
    url: `${BASE}/:id`,
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: TAGS,
      summary: 'One dealer with its history and files',
      params: IdParamsSchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.getDetail(req.params.id),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: BASE,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Add one dealer by hand',
      body: CreateDealerBodySchema,
      response: { 201: DetailResponseSchema },
    },
    handler: async (req, reply) => {
      const data = await service.create(dealerActor(req), req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'PATCH',
    url: `${BASE}/:id`,
    config: { rateLimit: 'RATE_WRITE' },
    schema: {
      tags: TAGS,
      summary: 'Edit or assign a dealer',
      params: IdParamsSchema,
      body: UpdateDealerBodySchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.update(dealerActor(req), req.params.id, req.body),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/:id/contacts`,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Log a call, message, visit or note and the status that came out of it',
      params: IdParamsSchema,
      body: LogDealerContactBodySchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.logContact(dealerActor(req), req.params.id, req.body),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/assign`,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Give several dealers to one team member, or to nobody',
      body: AssignDealersBodySchema,
      response: { 200: apiSuccessSchema(AssignDealersResultDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.assign(dealerActor(req), req.body),
      meta: { requestId: req.requestId },
    }),
  });

  // --------------------------------------------------------------------------
  // Files and links. Two calls per file, so these use the larger default rate limit.
  // --------------------------------------------------------------------------

  typed.route({
    method: 'POST',
    url: `${BASE}/:id/files`,
    config: { rateLimit: 'RATE_DEFAULT', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Get an upload link for a file the dealer sent',
      params: IdParamsSchema,
      body: CreateDealerFileBodySchema,
      response: { 201: apiSuccessSchema(DealerFileUploadDtoSchema) },
    },
    handler: async (req, reply) => {
      const data = await service.createFile(dealerActor(req), req.params.id, req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/:id/files/:fileId/complete`,
    config: { rateLimit: 'RATE_DEFAULT', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Confirm that a file has been uploaded',
      params: FileParamsSchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.completeFile(dealerActor(req), req.params.id, req.params.fileId),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/:id/links`,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Keep a link the dealer sent, such as a Google Sheet',
      params: IdParamsSchema,
      body: AddDealerLinkBodySchema,
      response: { 201: DetailResponseSchema },
    },
    handler: async (req, reply) => {
      const data = await service.addLink(dealerActor(req), req.params.id, req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: `${BASE}/:id/files/:fileId/url`,
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: TAGS,
      summary: 'Get a short-lived link to open or download a file',
      params: FileParamsSchema,
      response: { 200: apiSuccessSchema(DealerFileUrlDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.getFileUrl(req.params.id, req.params.fileId),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'DELETE',
    url: `${BASE}/:id/files/:fileId`,
    config: { rateLimit: 'RATE_WRITE' },
    schema: {
      tags: TAGS,
      summary: 'Remove a file or link',
      params: FileParamsSchema,
      response: { 200: DetailResponseSchema },
    },
    handler: async (req) => ({
      data: await service.removeFile(dealerActor(req), req.params.id, req.params.fileId),
      meta: { requestId: req.requestId },
    }),
  });

  // --------------------------------------------------------------------------
  // Sheet import
  // --------------------------------------------------------------------------

  typed.route({
    method: 'POST',
    url: `${BASE}/imports/preview`,
    bodyLimit: IMPORT_BODY_LIMIT_BYTES,
    config: { rateLimit: 'RATE_WRITE' },
    schema: {
      tags: TAGS,
      summary: 'Show what an import would do with each row, without saving anything',
      body: ImportDealersBodySchema,
      response: { 200: apiSuccessSchema(DealerImportPreviewDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.previewImport(req.body),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/imports`,
    bodyLimit: IMPORT_BODY_LIMIT_BYTES,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Add the dealers of a sheet and fill blanks of known ones',
      body: ImportDealersBodySchema,
      response: { 201: apiSuccessSchema(DealerImportDtoSchema) },
    },
    handler: async (req, reply) => {
      const data = await service.runImport(dealerActor(req), req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: `${BASE}/imports`,
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: TAGS,
      summary: 'The newest 50 sheet imports',
      response: { 200: apiSuccessSchema(z.array(DealerImportDtoSchema)) },
    },
    handler: async (req) => ({
      data: await service.listImports(),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/imports/:id/undo`,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    schema: {
      tags: TAGS,
      summary: 'Remove the dealers an import added, except those already worked on',
      params: IdParamsSchema,
      response: { 200: apiSuccessSchema(UndoDealerImportResultDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.undoImport(req.params.id),
      meta: { requestId: req.requestId },
    }),
  });

  // --------------------------------------------------------------------------
  // Team
  // --------------------------------------------------------------------------

  typed.route({
    method: 'GET',
    url: `${BASE}/team`,
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: TAGS,
      summary: 'The calling team; phone numbers are for ADMIN only',
      response: { 200: apiSuccessSchema(z.array(DealerTeamMemberDtoSchema)) },
    },
    handler: async (req) => ({
      data: await service.listTeam(dealerActor(req).isAdmin),
      meta: { requestId: req.requestId },
    }),
  });

  typed.route({
    method: 'POST',
    url: `${BASE}/team`,
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireTeamManager],
    schema: {
      tags: TAGS,
      summary: 'Add someone to the calling team (ADMIN only)',
      body: CreateDealerTeamMemberBodySchema,
      response: { 201: apiSuccessSchema(DealerTeamMemberDtoSchema) },
    },
    handler: async (req, reply) => {
      const data = await service.addTeamMember(req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'PATCH',
    url: `${BASE}/team/:id`,
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [requireTeamManager],
    schema: {
      tags: TAGS,
      summary: 'Rename a team member or change their access (ADMIN only)',
      params: IdParamsSchema,
      body: UpdateDealerTeamMemberBodySchema,
      response: { 200: apiSuccessSchema(DealerTeamMemberDtoSchema) },
    },
    handler: async (req) => ({
      data: await service.updateTeamMember(req.params.id, req.body),
      meta: { requestId: req.requestId },
    }),
  });
};

export default dealersRoutes;
