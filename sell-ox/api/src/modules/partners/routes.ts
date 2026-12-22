import {
  CreatePartnerBookingRequestSchema,
  ListingIdOrCodeParamSchema,
  PartnerBookingDtoSchema,
  PartnerQuoteRequestSchema,
  PartnerQuotesResponseSchema,
  PartnerWebhookAckResponseSchema,
  PartnerWebhookEventDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PartnerService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  authenticateAndRateLimitPublicKey,
  getAuthenticatedPublicApiKey,
} from '../public-api/routes.js';
import { PublicApiService } from '../public-api/service.js';
import {
  ListingInspectionStatusDtoSchema,
  PartnersApiService,
  verifyPartnerWebhookSignature,
} from './service.js';

const TEST_DEFAULT_PARTNER_WEBHOOK_SECRET =
  'test-partner-webhook-secret-min-32-chars!!';

export interface PartnersRoutesOptions {
  /** Override HMAC-SHA256 partner webhook secret (defaults to `PARTNER_WEBHOOK_SECRET` or `PAYMENT_WEBHOOK_SECRET`). */
  readonly webhookSecret?: string;
  readonly partnerService?: PartnerService;
  readonly now?: () => Date;
}

/**
 * Phase 4 Movers & Vehicle/Property Inspection Partner Integrations (`P4-API-02`):
 * - `POST /v1/partners/quotes`
 * - `POST /public/v1/partners/quotes`
 * - `POST /v1/partners/bookings`
 * - `GET /v1/listings/:id/inspection`
 * - `POST /public/v1/partners/webhooks`
 */
const partnersRoutes: FastifyPluginAsync<PartnersRoutesOptions> = async (
  app: FastifyInstance,
  opts: PartnersRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new PartnersApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.partnerService !== undefined
      ? { partnerService: opts.partnerService }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });
  const publicApiService = new PublicApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  const resolveWebhookSecret = (): string | undefined => {
    const explicit =
      opts.webhookSecret ??
      process.env.PARTNER_WEBHOOK_SECRET?.trim() ??
      app.config.PAYMENT_WEBHOOK_SECRET;
    if (explicit && explicit.length > 0) {
      return explicit;
    }
    if (app.config.NODE_ENV === 'test') {
      return TEST_DEFAULT_PARTNER_WEBHOOK_SECRET;
    }
    return undefined;
  };

  typed.route({
    method: 'POST',
    url: '/v1/partners/quotes',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partners'],
      summary: 'Request movers, vehicle inspection, or property legal-check quotes',
      body: PartnerQuoteRequestSchema,
      response: {
        200: apiSuccessSchema(PartnerQuotesResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.requestQuotes(
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/public/v1/partners/quotes',
    config: { rateLimit: false },
    preValidation: [
      async (req, reply) => {
        await authenticateAndRateLimitPublicKey(
          app,
          publicApiService,
          req,
          reply,
          'public:partners:quotes',
        );
      },
    ],
    schema: {
      tags: ['Partner Integrations'],
      summary: 'Request partner quotes via third-party developer/partner API key',
      body: PartnerQuoteRequestSchema,
      response: {
        200: apiSuccessSchema(PartnerQuotesResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const authKey = getAuthenticatedPublicApiKey(req);
      if (!authKey) {
        throw new ApiHttpError('UNAUTHORIZED', 'Public API key required');
      }
      const data = await service.requestQuotes(
        authKey.ownerUserId,
        'USER',
        req.body,
        req.requestId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/partners/bookings',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partners'],
      summary: 'Confirm a partner booking from a valid quote with SLA tracking',
      body: CreatePartnerBookingRequestSchema,
      response: {
        201: apiSuccessSchema(PartnerBookingDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createBooking(
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/listings/:id/inspection',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Partners'],
      summary: 'Fetch inspection badge status and latest partner inspection report summary for a listing',
      params: ListingIdOrCodeParamSchema,
      response: {
        200: apiSuccessSchema(ListingInspectionStatusDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const data = await service.getListingInspectionStatus(req.params.id);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/public/v1/partners/webhooks',
    config: { rateLimit: 'RATE_WRITE' },
    preValidation: [
      async (req) => {
        const sigHeader =
          req.headers['x-sellox-partner-signature'] ??
          req.headers['x-partner-signature'] ??
          req.headers['x-webhook-signature'];
        const rawBody =
          typeof req.rawBody === 'string' && req.rawBody.length > 0
            ? req.rawBody
            : req.body !== undefined
              ? JSON.stringify(req.body)
              : '';
        const secret = resolveWebhookSecret();

        if (
          !verifyPartnerWebhookSignature({
            rawBody,
            headerSignature: sigHeader,
            secret,
          })
        ) {
          throw new ApiHttpError(
            'UNAUTHORIZED',
            'Invalid or missing partner webhook HMAC-SHA256 signature',
          );
        }
      },
    ],
    schema: {
      tags: ['Partner Integrations'],
      summary: 'Receive HMAC-SHA256 signed partner booking, SLA, and inspection report webhooks',
      body: PartnerWebhookEventDtoSchema,
      response: {
        200: apiSuccessSchema(PartnerWebhookAckResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const data = await service.processWebhook(req.body, req.requestId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default partnersRoutes;

