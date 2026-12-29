import { apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const LeadStageEnum = z.enum(['NEW', 'OFFER', 'VISIT', 'CLOSED']);
export const LeadStageFilterEnum = z.enum(['ALL', 'NEW', 'OFFER', 'VISIT', 'CLOSED']);

export const MeLeadsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(30),
  stage: LeadStageFilterEnum.default('ALL'),
});

const MeLeadItemSchema = z.object({
  conversationId: z.string().uuid(),
  leadStage: LeadStageEnum,
  status: z.string(),
  dealStage: z.string(),
  unreadCount: z.number().int().min(0),
  lastMessagePreview: z.string().nullable(),
  lastMessageAt: z.string(),
  listing: z.object({
    id: z.string().uuid(),
    publicCode: z.string(),
    title: z.string(),
    priceInr: z.number().int().min(0),
    modeKey: z.string(),
    status: z.string(),
  }),
  buyer: z.object({
    id: z.string().uuid(),
    displayName: z.string(),
    phoneVerified: z.boolean(),
    govtIdVerified: z.boolean(),
    isDealer: z.boolean(),
  }),
  latestOffer: z
    .object({
      id: z.string().uuid(),
      amountInr: z.number().int().min(0),
      status: z.string(),
    })
    .nullable(),
  upcomingVisit: z
    .object({
      id: z.string().uuid(),
      scheduledAt: z.string(),
      status: z.string(),
    })
    .nullable(),
});

export const MeLeadsResponseSchema = z.object({
  summary: z.object({
    totalLeads: z.number().int().min(0),
    unreadChats: z.number().int().min(0),
    pendingOffers: z.number().int().min(0),
    upcomingVisits: z.number().int().min(0),
  }),
  items: z.array(MeLeadItemSchema),
});

export const meLeadsRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/me/leads',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Fetch unified seller CRM leads with stage, latest offer, and upcoming visit',
      querystring: MeLeadsQuerySchema,
      response: {
        200: apiSuccessSchema(MeLeadsResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const sellerId = req.authUser.userId;
      const { limit, stage } = req.query;

      const conversations = await app.prisma.conversation.findMany({
        where: { sellerId },
        orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
        take: 200,
        select: {
          id: true,
          status: true,
          dealStage: true,
          sellerUnreadCount: true,
          lastMessageAt: true,
          updatedAt: true,
          listing: {
            select: {
              id: true,
              publicCode: true,
              title: true,
              priceInr: true,
              modeKey: true,
              status: true,
            },
          },
          buyer: {
            select: {
              id: true,
              displayName: true,
              phoneVerified: true,
              govtIdVerified: true,
              isDealer: true,
            },
          },
          lastMessage: {
            select: {
              id: true,
              type: true,
              body: true,
              createdAt: true,
            },
          },
          offers: {
            where: {
              status: { in: ['PENDING', 'COUNTERED', 'ACCEPTED'] },
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              amountInr: true,
              status: true,
            },
          },
          visits: {
            where: {
              status: { in: ['PROPOSED', 'CONFIRMED', 'RESCHEDULED'] },
            },
            orderBy: { scheduledAt: 'asc' },
            take: 1,
            select: {
              id: true,
              scheduledAt: true,
              status: true,
            },
          },
        },
      });

      let unreadChats = 0;
      let pendingOffers = 0;
      let upcomingVisits = 0;

      const mapped = conversations.map((conv) => {
        const latestOffer = conv.offers[0] ?? null;
        const upcomingVisit = conv.visits[0] ?? null;

        if (conv.sellerUnreadCount > 0) {
          unreadChats += 1;
        }
        if (
          latestOffer &&
          (latestOffer.status === 'PENDING' || latestOffer.status === 'COUNTERED')
        ) {
          pendingOffers += 1;
        }
        if (upcomingVisit) {
          upcomingVisits += 1;
        }

        let leadStage: z.infer<typeof LeadStageEnum> = 'NEW';
        if (conv.listing.status === 'SOLD' || latestOffer?.status === 'ACCEPTED') {
          leadStage = 'CLOSED';
        } else if (upcomingVisit) {
          leadStage = 'VISIT';
        } else if (latestOffer) {
          leadStage = 'OFFER';
        }

        const lastMessagePreview =
          conv.lastMessage?.body ??
          (conv.lastMessage ? `[${conv.lastMessage.type}]` : null);
        const lastMessageTimestamp =
          conv.lastMessage?.createdAt ?? conv.lastMessageAt ?? conv.updatedAt;

        return {
          conversationId: conv.id,
          leadStage,
          status: conv.status,
          dealStage: conv.dealStage,
          unreadCount: conv.sellerUnreadCount,
          lastMessagePreview,
          lastMessageAt: lastMessageTimestamp.toISOString(),
          listing: {
            id: conv.listing.id,
            publicCode: conv.listing.publicCode,
            title: conv.listing.title,
            priceInr: conv.listing.priceInr,
            modeKey: conv.listing.modeKey,
            status: conv.listing.status,
          },
          buyer: {
            id: conv.buyer.id,
            displayName: conv.buyer.displayName,
            phoneVerified: conv.buyer.phoneVerified,
            govtIdVerified: conv.buyer.govtIdVerified,
            isDealer: conv.buyer.isDealer,
          },
          latestOffer: latestOffer
            ? {
                id: latestOffer.id,
                amountInr: latestOffer.amountInr,
                status: latestOffer.status,
              }
            : null,
          upcomingVisit: upcomingVisit
            ? {
                id: upcomingVisit.id,
                scheduledAt: upcomingVisit.scheduledAt.toISOString(),
                status: upcomingVisit.status,
              }
            : null,
        };
      });

      const filtered =
        stage === 'ALL'
          ? mapped.slice(0, limit)
          : mapped.filter((item) => item.leadStage === stage).slice(0, limit);

      return {
        data: {
          summary: {
            totalLeads: mapped.length,
            unreadChats,
            pendingOffers,
            upcomingVisits,
          },
          items: filtered,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default meLeadsRoutes;
