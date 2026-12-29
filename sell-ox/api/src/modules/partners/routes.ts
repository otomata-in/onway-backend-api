import { randomBytes, randomUUID } from 'node:crypto';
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
import { Prisma } from '@sellox/db';
import type { PartnerService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  authenticateAndRateLimitPublicKey,
  getAuthenticatedPublicApiKey,
} from '../public-api/routes.js';
import { PublicApiService } from '../public-api/service.js';
import {
  type NormalizedVehicleRecord,
  PARTNER_SYNC_USER_AGENT,
  assertAllowedFirstPartyCatalogUrl,
  computeVehicleHash,
  extractVehiclesFromJsonLdHtml,
  isAllowedByRobotsTxt,
  normalizeGoogleSheetCsvUrl,
  parseVehicleCsv,
  parseWhatsappCarBroadcast,
} from './catalogIngestion.js';
import {
  discoverShowroomsViaOverpass,
  getKeralaDistrictCenter,
} from './overpassDiscovery.js';
import {
  ListingInspectionStatusDtoSchema,
  PartnersApiService,
  verifyPartnerWebhookSignature,
} from './service.js';

const TEST_DEFAULT_PARTNER_WEBHOOK_SECRET =
  'test-partner-webhook-secret-min-32-chars!!';

const DEFAULT_MOTORS_CATEGORY_ID = '00000000-0000-4000-8000-000000000099';

const DealerLeadStageSchema = z.enum([
  'DISCOVERED',
  'CONTACTED',
  'CONSENTED',
  'LIVE_SYNCING',
  'REJECTED',
]);

const DealerCatalogSourceTypeSchema = z.enum([
  'GOOGLE_SHEET',
  'CSV',
  'WHATSAPP_BATCH',
  'OWN_WEBSITE_FEED',
  'API_PUSH',
]);

const DiscoverPartnersBodySchema = z.object({
  district: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80).default('Kerala'),
});

const ListDealerLeadsQuerySchema = z.object({
  district: z.string().trim().min(1).max(80).optional(),
  stage: DealerLeadStageSchema.optional(),
  q: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

const UuidIdParamSchema = z.object({
  id: z.string().uuid(),
});

const PatchDealerLeadBodySchema = z.object({
  stage: DealerLeadStageSchema.optional(),
  notes: z.string().max(2000).nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  websiteUrl: z.string().max(500).nullable().optional(),
});

const WhatsappParseBodySchema = z.object({
  text: z.string().min(1).max(50_000),
});

const CreateCatalogSourceBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  sourceType: DealerCatalogSourceTypeSchema,
  sourceUrl: z.string().trim().max(1000).nullable().optional(),
  dealerLeadId: z.string().uuid().nullable().optional(),
  syncIntervalHours: z.number().int().min(1).max(168).default(24),
  consentAccepted: z.boolean(),
});

const ApiPushVehicleItemSchema = z.object({
  externalSku: z.string().trim().min(1).max(120),
  title: z.string().trim().min(2).max(200),
  brand: z.string().trim().max(80).nullable().optional(),
  model: z.string().trim().max(80).nullable().optional(),
  variant: z.string().trim().max(80).nullable().optional(),
  year: z.number().int().min(1980).max(2030).nullable().optional(),
  fuelType: z.string().trim().max(40).nullable().optional(),
  transmission: z.string().trim().max(40).nullable().optional(),
  odometerKm: z.number().int().min(0).nullable().optional(),
  owners: z.number().int().min(1).max(10).nullable().optional(),
  registrationCode: z.string().trim().max(20).nullable().optional(),
  priceInr: z.number().int().min(0),
  locality: z.string().trim().max(100).nullable().optional(),
  status: z.enum(['ACTIVE', 'SOLD']).default('ACTIVE'),
  description: z.string().max(4000).optional(),
  imageUrls: z.array(z.string().url()).max(20).optional(),
});

const SyncCatalogSourceBodySchema = z
  .object({
    csvText: z.string().max(500_000).optional(),
    whatsappText: z.string().max(200_000).optional(),
    items: z.array(ApiPushVehicleItemSchema).max(500).optional(),
    publishImmediately: z.boolean().default(false),
    district: z.string().trim().min(2).max(80).default('Thrissur'),
  })
  .default({});

function generateListingPublicCode(): string {
  return `SX-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function buildVehicleAttributes(item: NormalizedVehicleRecord): Record<string, unknown> {
  return {
    ...(item.brand ? { brand: item.brand } : {}),
    ...(item.model ? { model: item.model } : {}),
    ...(item.variant ? { variant: item.variant } : {}),
    ...(item.year !== null ? { year: item.year } : {}),
    ...(item.fuelType ? { fuel_type: item.fuelType } : {}),
    ...(item.transmission ? { transmission: item.transmission } : {}),
    ...(item.odometerKm !== null ? { km_driven: item.odometerKm } : {}),
    ...(item.owners !== null ? { owners: item.owners } : {}),
    ...(item.registrationCode ? { registration_code: item.registrationCode } : {}),
    external_sku: item.externalSku,
    ...(item.imageUrls && item.imageUrls.length > 0 ? { image_urls: item.imageUrls } : {}),
  };
}

function parseJsonFeedPayload(payload: unknown): NormalizedVehicleRecord[] {
  const rawList = Array.isArray(payload)
    ? payload
    : typeof payload === 'object' && payload !== null
      ? Array.isArray((payload as Record<string, unknown>).vehicles)
        ? ((payload as Record<string, unknown>).vehicles as unknown[])
        : Array.isArray((payload as Record<string, unknown>).items)
          ? ((payload as Record<string, unknown>).items as unknown[])
          : []
      : [];

  const records: NormalizedVehicleRecord[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const entry = rawList[i];
    if (typeof entry !== 'object' || entry === null) continue;
    const rec = entry as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : typeof rec.name === 'string' ? rec.name.trim() : '';
    const externalSku =
      typeof rec.externalSku === 'string' && rec.externalSku.trim()
        ? rec.externalSku.trim()
        : typeof rec.sku === 'string' && rec.sku.trim()
          ? rec.sku.trim()
          : `feed-${i + 1}`;
    if (!title) continue;
    const statusRaw = typeof rec.status === 'string' ? rec.status.toUpperCase() : 'ACTIVE';
    records.push({
      externalSku,
      title,
      brand: typeof rec.brand === 'string' ? rec.brand : null,
      model: typeof rec.model === 'string' ? rec.model : null,
      variant: typeof rec.variant === 'string' ? rec.variant : null,
      year: typeof rec.year === 'number' ? rec.year : null,
      fuelType: typeof rec.fuelType === 'string' ? rec.fuelType : null,
      transmission: typeof rec.transmission === 'string' ? rec.transmission : null,
      odometerKm: typeof rec.odometerKm === 'number' ? rec.odometerKm : null,
      owners: typeof rec.owners === 'number' ? rec.owners : null,
      registrationCode: typeof rec.registrationCode === 'string' ? rec.registrationCode : null,
      priceInr: typeof rec.priceInr === 'number' ? Math.max(0, Math.round(rec.priceInr)) : 0,
      locality: typeof rec.locality === 'string' ? rec.locality : null,
      status: statusRaw === 'SOLD' ? 'SOLD' : 'ACTIVE',
      description: typeof rec.description === 'string' && rec.description.trim() ? rec.description.trim() : title,
    });
  }
  return records;
}

export interface PartnersRoutesOptions {
  /** Override HMAC-SHA256 partner webhook secret (defaults to `PARTNER_WEBHOOK_SECRET` or `PAYMENT_WEBHOOK_SECRET`). */
  readonly webhookSecret?: string;
  readonly partnerService?: PartnerService;
  readonly fetchImpl?: typeof fetch;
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

  // =========================================================================
  // Legal Dealer Discovery & Authorized First-Party Catalog Sync Engine
  // =========================================================================

  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const nowFn = opts.now ?? (() => new Date());

  typed.route({
    method: 'POST',
    url: '/v1/admin/partners/discover',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate, requireModerator],
    schema: {
      tags: ['Partner Discovery'],
      summary: 'Discover public car showrooms in a Kerala district via OpenStreetMap Overpass API',
      body: DiscoverPartnersBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { district, state } = req.body;

      let discovered;
      try {
        discovered = await discoverShowroomsViaOverpass(district, state, fetchImpl);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Overpass discovery failed';
        if (message.includes('Unsupported Kerala district')) {
          throw new ApiHttpError('VALIDATION_ERROR', message, { statusCode: 400 });
        }
        throw new ApiHttpError('UPSTREAM_UNAVAILABLE', message, { statusCode: 503 });
      }

      let createdCount = 0;
      let updatedCount = 0;
      const items = [];

      for (const lead of discovered) {
        const existing = await app.prisma.dealerLead.findUnique({
          where: { externalRef: lead.externalRef },
        });
        if (existing) {
          const updated = await app.prisma.dealerLead.update({
            where: { id: existing.id },
            data: {
              district: lead.district,
              state: lead.state,
              name: lead.name,
              locality: lead.locality ?? existing.locality,
              address: lead.address ?? existing.address,
              lat: lead.lat ?? existing.lat,
              lng: lead.lng ?? existing.lng,
              phone: lead.phone ?? existing.phone,
              websiteUrl: lead.websiteUrl ?? existing.websiteUrl,
            },
          });
          updatedCount++;
          items.push(updated);
        } else {
          const created = await app.prisma.dealerLead.create({
            data: {
              district: lead.district,
              state: lead.state,
              name: lead.name,
              locality: lead.locality,
              address: lead.address,
              lat: lead.lat,
              lng: lead.lng,
              phone: lead.phone,
              websiteUrl: lead.websiteUrl,
              source: 'OSM',
              externalRef: lead.externalRef,
              stage: 'DISCOVERED',
            },
          });
          createdCount++;
          items.push(created);
        }
      }

      return {
        data: {
          district,
          discoveredCount: discovered.length,
          createdCount,
          updatedCount,
          items,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/partners/leads',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate, requireModerator],
    schema: {
      tags: ['Partner Discovery'],
      summary: 'List discovered dealer showroom leads with optional filters and stage summary counts',
      querystring: ListDealerLeadsQuerySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { district, stage, q, limit } = req.query;

      const where: Prisma.DealerLeadWhereInput = {
        ...(district ? { district: { equals: district, mode: 'insensitive' } } : {}),
        ...(stage ? { stage } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { locality: { contains: q, mode: 'insensitive' } },
                { address: { contains: q, mode: 'insensitive' } },
                { phone: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const items = await app.prisma.dealerLead.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: limit,
      });

      const summary = {
        DISCOVERED: 0,
        CONTACTED: 0,
        CONSENTED: 0,
        LIVE_SYNCING: 0,
        REJECTED: 0,
        total: items.length,
      };
      for (const lead of items) {
        if (lead.stage in summary) {
          summary[lead.stage as keyof typeof summary] += 1;
        }
      }

      return {
        data: {
          items,
          summary,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/admin/partners/leads/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate, requireModerator],
    schema: {
      tags: ['Partner Discovery'],
      summary: 'Update dealer lead onboarding stage, contact details, or notes',
      params: UuidIdParamSchema,
      body: PatchDealerLeadBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const existing = await app.prisma.dealerLead.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) {
        throw new ApiHttpError('NOT_FOUND', 'Dealer lead not found');
      }

      const updated = await app.prisma.dealerLead.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.stage !== undefined ? { stage: req.body.stage } : {}),
          ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
          ...(req.body.phone !== undefined ? { phone: req.body.phone } : {}),
          ...(req.body.websiteUrl !== undefined ? { websiteUrl: req.body.websiteUrl } : {}),
        },
      });

      return {
        data: updated,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/partners/whatsapp-parse',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partner Catalog Sync'],
      summary: 'Parse a dealer WhatsApp car stock broadcast into structured vehicle records',
      body: WhatsappParseBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const items = parseWhatsappCarBroadcast(req.body.text);
      return {
        data: { items },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/partners/sources',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partner Catalog Sync'],
      summary: 'List authorized dealer catalog sources owned by the authenticated dealer (or all for ADMIN)',
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const isAdmin = req.authUser.role === 'ADMIN' || req.authUser.role === 'MODERATOR';
      const items = await app.prisma.dealerCatalogSource.findMany({
        ...(isAdmin ? {} : { where: { dealerUserId: req.authUser.userId } }),
        orderBy: { createdAt: 'desc' },
      });
      return {
        data: { items },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/partners/sources',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partner Catalog Sync'],
      summary: 'Register an authorized first-party dealer catalog sync source with explicit consent',
      body: CreateCatalogSourceBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      if (!req.body.consentAccepted) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          'Explicit first-party catalog authorization consent is required (consentAccepted must be true).',
          { statusCode: 400 },
        );
      }

      const rawUrl = req.body.sourceUrl?.trim() ?? null;
      if (
        (req.body.sourceType === 'GOOGLE_SHEET' || req.body.sourceType === 'OWN_WEBSITE_FEED') &&
        !rawUrl
      ) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `sourceUrl is required for ${req.body.sourceType} catalog sources`,
          { statusCode: 400 },
        );
      }

      if (rawUrl) {
        assertAllowedFirstPartyCatalogUrl(rawUrl, req.body.sourceType);
      }

      const created = await app.prisma.dealerCatalogSource.create({
        data: {
          dealerUserId: req.authUser.userId,
          dealerLeadId: req.body.dealerLeadId ?? null,
          name: req.body.name,
          sourceType: req.body.sourceType,
          sourceUrl: rawUrl,
          consentAcceptedAt: nowFn(),
          consentIp: req.ip ?? null,
          syncIntervalHours: req.body.syncIntervalHours,
          enabled: true,
        },
      });

      return reply.code(201).send({
        data: created,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/partners/sources/:id/sync',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Partner Catalog Sync'],
      summary: 'Execute an authorized catalog sync, diff listings, log price history, and auto-mark sold SKUs',
      params: UuidIdParamSchema,
      body: SyncCatalogSourceBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const source = await app.prisma.dealerCatalogSource.findUnique({
        where: { id: req.params.id },
      });
      if (!source) {
        throw new ApiHttpError('NOT_FOUND', 'Dealer catalog source not found');
      }

      const isAdmin = req.authUser.role === 'ADMIN' || req.authUser.role === 'MODERATOR';
      if (source.dealerUserId !== req.authUser.userId && !isAdmin) {
        throw new ApiHttpError('FORBIDDEN', 'You do not own this catalog source');
      }

      const { csvText, whatsappText, items: pushedItems, publishImmediately, district } = req.body;
      let parsedItems: NormalizedVehicleRecord[] = [];

      if (source.sourceType === 'GOOGLE_SHEET') {
        if (typeof csvText === 'string' && csvText.trim().length > 0) {
          parsedItems = parseVehicleCsv(csvText);
        } else {
          if (!source.sourceUrl) {
            throw new ApiHttpError('VALIDATION_ERROR', 'GOOGLE_SHEET source requires sourceUrl', {
              statusCode: 400,
            });
          }
          assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'GOOGLE_SHEET');
          const csvUrl = normalizeGoogleSheetCsvUrl(source.sourceUrl);
          const resp = await fetchImpl(csvUrl, {
            method: 'GET',
            headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
          });
          if (!resp.ok) {
            throw new ApiHttpError(
              'UPSTREAM_UNAVAILABLE',
              `Failed to fetch Google Sheet CSV (HTTP ${resp.status})`,
            );
          }
          parsedItems = parseVehicleCsv(await resp.text());
        }
      } else if (source.sourceType === 'CSV') {
        if (typeof csvText === 'string' && csvText.trim().length > 0) {
          parsedItems = parseVehicleCsv(csvText);
        } else if (source.sourceUrl) {
          assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'CSV');
          const resp = await fetchImpl(source.sourceUrl, {
            method: 'GET',
            headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
          });
          if (!resp.ok) {
            throw new ApiHttpError(
              'UPSTREAM_UNAVAILABLE',
              `Failed to fetch CSV feed (HTTP ${resp.status})`,
            );
          }
          parsedItems = parseVehicleCsv(await resp.text());
        } else {
          throw new ApiHttpError('VALIDATION_ERROR', 'csvText or sourceUrl is required for CSV sync', {
            statusCode: 400,
          });
        }
      } else if (source.sourceType === 'WHATSAPP_BATCH') {
        if (!whatsappText || !whatsappText.trim()) {
          throw new ApiHttpError(
            'VALIDATION_ERROR',
            'whatsappText is required for WHATSAPP_BATCH sync',
            { statusCode: 400 },
          );
        }
        parsedItems = parseWhatsappCarBroadcast(whatsappText);
      } else if (source.sourceType === 'OWN_WEBSITE_FEED') {
        if (!source.sourceUrl) {
          throw new ApiHttpError(
            'VALIDATION_ERROR',
            'OWN_WEBSITE_FEED source requires sourceUrl',
            { statusCode: 400 },
          );
        }
        assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'OWN_WEBSITE_FEED');
        const robotsAllowed = await isAllowedByRobotsTxt(source.sourceUrl, fetchImpl);
        if (!robotsAllowed) {
          await app.prisma.dealerCatalogSource.update({
            where: { id: source.id },
            data: {
              lastSyncedAt: nowFn(),
              lastSyncStatus: 'BLOCKED_BY_ROBOTS',
              lastSyncSummary: { reason: 'Disallowed by robots.txt' },
            },
          });
          throw new ApiHttpError(
            'FORBIDDEN',
            'Dealer website robots.txt disallows automated catalog sync for this URL.',
          );
        }
        const resp = await fetchImpl(source.sourceUrl, {
          method: 'GET',
          headers: {
            'User-Agent': PARTNER_SYNC_USER_AGENT,
            Accept: 'application/json,text/html',
          },
        });
        if (!resp.ok) {
          throw new ApiHttpError(
            'UPSTREAM_UNAVAILABLE',
            `Failed to fetch dealer website feed (HTTP ${resp.status})`,
          );
        }
        const contentType = resp.headers.get('content-type') ?? '';
        const bodyText = await resp.text();
        if (
          contentType.includes('application/json') ||
          bodyText.trim().startsWith('{') ||
          bodyText.trim().startsWith('[')
        ) {
          parsedItems = parseJsonFeedPayload(JSON.parse(bodyText));
        } else {
          parsedItems = extractVehiclesFromJsonLdHtml(bodyText, source.sourceUrl);
        }
      } else if (source.sourceType === 'API_PUSH') {
        if (!pushedItems) {
          throw new ApiHttpError('VALIDATION_ERROR', 'items array is required for API_PUSH sync', {
            statusCode: 400,
          });
        }
        parsedItems = pushedItems.map((item) => ({
          externalSku: item.externalSku,
          title: item.title,
          brand: item.brand ?? null,
          model: item.model ?? null,
          variant: item.variant ?? null,
          year: item.year ?? null,
          fuelType: item.fuelType ?? null,
          transmission: item.transmission ?? null,
          odometerKm: item.odometerKm ?? null,
          owners: item.owners ?? null,
          registrationCode: item.registrationCode ?? null,
          priceInr: item.priceInr,
          locality: item.locality ?? null,
          status: item.status,
          description: item.description ?? item.title,
          ...(item.imageUrls ? { imageUrls: item.imageUrls } : {}),
        }));
      }

      const now = nowFn();
      const existingMaps = await app.prisma.dealerCatalogItemMap.findMany({
        where: { sourceId: source.id },
      });
      const existingBySku = new Map(existingMaps.map((m) => [m.externalSku, m]));
      const seenSkus = new Set<string>();

      const categoryRow =
        typeof app.prisma.category?.findFirst === 'function'
          ? await app.prisma.category.findFirst({
              where: { key: { in: ['motors.cars', 'motors.car'] } },
              select: { id: true, key: true },
            })
          : null;
      const categoryId = categoryRow?.id ?? DEFAULT_MOTORS_CATEGORY_ID;
      const coords = getKeralaDistrictCenter(district);

      let createdCount = 0;
      let updatedCount = 0;
      let unchangedCount = 0;
      let markedSoldCount = 0;

      for (const item of parsedItems) {
        seenSkus.add(item.externalSku);
        const nextHash = computeVehicleHash(item);
        const existingMap = existingBySku.get(item.externalSku);
        const attributes = buildVehicleAttributes(item);

        if (!existingMap) {
          if (item.status === 'SOLD') {
            unchangedCount++;
            continue;
          }

          const listingId = randomUUID();
          const publicCode = generateListingPublicCode();
          const listingStatus = publishImmediately ? 'ACTIVE' : 'DRAFT';
          const publishedAt = publishImmediately ? now : null;
          const localityName = item.locality ?? district;

          await app.prisma.$executeRaw(Prisma.sql`
            INSERT INTO public.listings (
              id, public_code, seller_id, mode_key, category_id, category_key,
              locality_name, district, listing_type, status,
              title, description, language, price_inr, negotiable, open_to_exchange,
              condition, attributes, location, public_location, location_precision,
              public_lat, public_lng, fuzz_epoch, relist_count, version,
              published_at, created_at, updated_at
            ) VALUES (
              ${listingId}::uuid,
              ${publicCode},
              ${source.dealerUserId}::uuid,
              'motors',
              ${categoryId}::uuid,
              'motors.cars',
              ${localityName},
              ${district},
              'SALE'::"ListingType",
              ${listingStatus}::"ListingStatus",
              ${item.title},
              ${item.description},
              'en'::"Language",
              ${item.priceInr},
              true,
              false,
              'GOOD'::"ItemCondition",
              ${JSON.stringify(attributes)}::jsonb,
              ST_SetSRID(ST_MakePoint(${coords.lng}::double precision, ${coords.lat}::double precision), 4326)::geography,
              ST_SetSRID(ST_MakePoint(${coords.lng}::double precision, ${coords.lat}::double precision), 4326)::geography,
              'APPROXIMATE'::"LocationPrecision",
              ${coords.lat},
              ${coords.lng},
              0,
              0,
              1,
              ${publishedAt},
              ${now},
              ${now}
            )
          `);

          await app.prisma.dealerCatalogItemMap.create({
            data: {
              sourceId: source.id,
              externalSku: item.externalSku,
              listingId,
              lastHash: nextHash,
              status: 'ACTIVE',
            },
          });
          createdCount++;
        } else if (item.status === 'SOLD') {
          if (existingMap.status !== 'SOLD') {
            await app.prisma.listing.update({
              where: { id: existingMap.listingId },
              data: { status: 'SOLD', soldAt: now },
            });
            await app.prisma.dealerCatalogItemMap.update({
              where: { id: existingMap.id },
              data: { status: 'SOLD', lastHash: nextHash },
            });
            markedSoldCount++;
          } else {
            unchangedCount++;
          }
        } else if (existingMap.lastHash !== nextHash || existingMap.status === 'SOLD') {
          const currentListing = await app.prisma.listing.findUnique({
            where: { id: existingMap.listingId },
            select: { id: true, priceInr: true, status: true },
          });

          await app.prisma.listing.update({
            where: { id: existingMap.listingId },
            data: {
              title: item.title,
              description: item.description,
              priceInr: item.priceInr,
              localityName: item.locality ?? district,
              attributes: attributes as Prisma.InputJsonValue,
              ...(existingMap.status === 'SOLD'
                ? { status: publishImmediately ? 'ACTIVE' : 'DRAFT', soldAt: null }
                : {}),
            },
          });

          if (currentListing && currentListing.priceInr !== item.priceInr) {
            await app.prisma.listingPriceHistory.create({
              data: {
                listingId: existingMap.listingId,
                oldPriceInr: currentListing.priceInr,
                newPriceInr: item.priceInr,
                changedById: req.authUser.userId,
                source: 'IMPORT',
              },
            });
          }

          await app.prisma.dealerCatalogItemMap.update({
            where: { id: existingMap.id },
            data: { lastHash: nextHash, status: 'ACTIVE' },
          });
          updatedCount++;
        } else {
          unchangedCount++;
        }
      }

      // Auto-sold reconciliation: mark previously active SKUs missing from this sync as SOLD
      for (const existingMap of existingMaps) {
        if (existingMap.status !== 'SOLD' && !seenSkus.has(existingMap.externalSku)) {
          await app.prisma.listing.update({
            where: { id: existingMap.listingId },
            data: { status: 'SOLD', soldAt: now },
          });
          await app.prisma.dealerCatalogItemMap.update({
            where: { id: existingMap.id },
            data: { status: 'SOLD' },
          });
          markedSoldCount++;
        }
      }

      const activeCarsCount = await app.prisma.dealerCatalogItemMap.count({
        where: { sourceId: source.id, status: 'ACTIVE' },
      });

      const summary = {
        parsedCount: parsedItems.length,
        createdCount,
        updatedCount,
        unchangedCount,
        markedSoldCount,
        activeCarsCount,
      };

      await app.prisma.dealerCatalogSource.update({
        where: { id: source.id },
        data: {
          lastSyncedAt: now,
          lastSyncStatus: 'SUCCESS',
          lastSyncSummary: summary,
          activeCarsCount,
        },
      });

      return {
        data: {
          sourceId: source.id,
          status: 'SUCCESS',
          ...summary,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default partnersRoutes;

