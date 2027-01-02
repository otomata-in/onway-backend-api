import {
  ArchiveConversationBodySchema,
  ArchiveConversationResponseSchema,
  ConversationDetailDtoSchema,
  ConversationIdParamSchema,
  ConversationsQuerySchema,
  CreateConversationBodySchema,
  MarkConversationReadBodySchema,
  MarkConversationReadResponseSchema,
  MessageDtoSchema,
  MessagesQuerySchema,
  PaginationMetaSchema,
  SendMessageBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  type ConversationService,
  createPrismaConversationRepository,
  ConversationService as DomainConversationService,
} from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { ConversationsApiService } from './service.js';

export interface ConversationsRoutesOptions {
  readonly conversationService?: ConversationService;
  readonly broadcaster?: Broadcaster;
  readonly now?: () => Date;
}

const PaginatedConversationsSchema = z.object({
  data: z.array(ConversationDetailDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

const PaginatedMessagesSchema = z.object({
  data: z.array(MessageDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

const conversationsRoutes: FastifyPluginAsync<ConversationsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ConversationsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const domainService =
    opts.conversationService ??
    new DomainConversationService({
      repo: createPrismaConversationRepository(app.prisma),
    });

  const service = new ConversationsApiService({
    prisma: app.prisma,
    conversationService: domainService,
    queues: app.queues,
    s3: app.s3,
    ...(opts.broadcaster !== undefined ? { broadcaster: opts.broadcaster } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/conversations',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'List authenticated user conversations ordered by most recent message',
      querystring: ConversationsQuerySchema,
      response: { 200: PaginatedConversationsSchema },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const res = await service.listConversations({
        userId: req.authUser.userId,
        role: req.query.role,
        ...(req.query.mode !== undefined ? { mode: req.query.mode } : {}),
        ...(req.query.status !== undefined ? { status: req.query.status } : {}),
        ...(req.query.listingId !== undefined ? { listingId: req.query.listingId } : {}),
        limit: req.query.limit,
        ...(req.query.cursor !== undefined ? { cursor: req.query.cursor } : {}),
      });
      return {
        data: res.data,
        meta: {
          requestId: req.requestId,
          cursor: res.cursor,
          nextCursor: res.nextCursor,
          hasMore: res.hasMore,
          limit: req.query.limit,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Start or get a conversation on a listing (phone-verified, non-owner, non-blocked, 20/day <7d cap)',
      body: CreateConversationBodySchema,
      response: {
        200: apiSuccessSchema(ConversationDetailDtoSchema),
        201: apiSuccessSchema(ConversationDetailDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const res = await service.startOrGetConversation({
        userId: req.authUser.userId,
        listingId: req.body.listingId,
        ...(req.body.initialMessage !== undefined
          ? { initialMessage: req.body.initialMessage }
          : {}),
      });
      return reply.code(res.created ? 201 : 200).send({
        data: res.data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/conversations/:id',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Fetch conversation details (participants only)',
      params: ConversationIdParamSchema,
      response: { 200: apiSuccessSchema(ConversationDetailDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getConversation(req.params.id, req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/conversations/:id/messages',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'List messages (backward cursor history or ?after= reconnect backfill)',
      params: ConversationIdParamSchema,
      querystring: MessagesQuerySchema,
      response: { 200: PaginatedMessagesSchema },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const res = await service.listMessages({
        conversationId: req.params.id,
        viewerId: req.authUser.userId,
        limit: req.query.limit,
        ...(req.query.cursor !== undefined ? { cursor: req.query.cursor } : {}),
        ...(req.query.after !== undefined ? { after: req.query.after } : {}),
      });
      return {
        data: res.data,
        meta: {
          requestId: req.requestId,
          cursor: res.cursor,
          nextCursor: res.nextCursor,
          hasMore: res.hasMore,
          limit: req.query.limit,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/messages',
    config: { rateLimit: 'RATE_CHAT_MSG', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Send a message (Idempotency-Key, 60/min, emits /rt events and offline push)',
      params: ConversationIdParamSchema,
      body: SendMessageBodySchema,
      response: { 201: apiSuccessSchema(MessageDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.sendMessage({
        conversationId: req.params.id,
        senderId: req.authUser.userId,
        type: req.body.type,
        ...(req.body.body !== undefined ? { body: req.body.body } : {}),
        ...(req.body.mediaId !== undefined ? { mediaId: req.body.mediaId } : {}),
        ...(req.body.clientTempId !== undefined ? { clientTempId: req.body.clientTempId } : {}),
      });
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/read',
    config: { rateLimit: 'RATE_DEFAULT', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Mark messages in a conversation as read and emit /rt message:read',
      params: ConversationIdParamSchema,
      body: MarkConversationReadBodySchema,
      response: { 200: apiSuccessSchema(MarkConversationReadResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.markRead({
        conversationId: req.params.id,
        userId: req.authUser.userId,
        lastReadMessageId: req.body.lastReadMessageId,
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/archive',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Archive or unarchive a conversation for the authenticated participant',
      params: ConversationIdParamSchema,
      body: ArchiveConversationBodySchema,
      response: { 200: apiSuccessSchema(ArchiveConversationResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.archiveConversation({
        conversationId: req.params.id,
        userId: req.authUser.userId,
        archived: req.body.archived,
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default conversationsRoutes;
