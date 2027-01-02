import {
  CreatePartnerBookingRequestSchema,
  DealerStageSchema,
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
import { otherPhones, readPhones } from '../dealers/sheetRows.js';
import {
  authenticateAndRateLimitPublicKey,
  getAuthenticatedPublicApiKey,
} from '../public-api/routes.js';
import { PublicApiService } from '../public-api/service.js';
import {
  detectInputFormat,
  normalizeDisorderedCatalogWithAi,
} from './aiCatalogNormalizer.js';
import {
  PARTNER_SYNC_USER_AGENT,
  assertAllowedFirstPartyCatalogUrl,
  normalizeGoogleSheetCsvUrl,
  parseVehicleCsv,
  parseWhatsappCarBroadcast,
} from './catalogIngestion.js';
import {
  CATALOG_SYNC_SWEEP_MS,
  createGuardedCatalogFetch,
  executeCatalogSync,
  resolveHostAddresses,
  runDueCatalogSyncs,
} from './catalogSync.js';
import {
  discoverShowroomsViaOverpass,
} from './overpassDiscovery.js';
import {
  ListingInspectionStatusDtoSchema,
  PartnersApiService,
  verifyPartnerWebhookSignature,
} from './service.js';

const TEST_DEFAULT_PARTNER_WEBHOOK_SECRET =
  'test-partner-webhook-secret-min-32-chars!!';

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
  stage: DealerStageSchema.optional(),
  q: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().min(1).max(2000).default(100),
});

const UuidIdParamSchema = z.object({
  id: z.string().uuid(),
});

const PatchDealerLeadBodySchema = z.object({
  stage: DealerStageSchema.optional(),
  notes: z.string().max(2000).nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  websiteUrl: z.string().max(500).nullable().optional(),
});

/** One phone number in the format the dealer portal stores, or null when cleared. */
function parseLeadPhone(value: string | null): string | null {
  if (value === null || value.trim() === '') {
    return null;
  }
  const { phones, unreadable } = readPhones(value);
  const [phone] = phones;
  if (phone === undefined || phones.length > 1 || unreadable.length > 0) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Enter one 10-digit phone number, for example 98470 12345',
    );
  }
  return phone;
}

const WhatsappParseBodySchema = z.object({
  text: z.string().min(1).max(50_000),
  useAi: z.boolean().default(true),
  formatHint: z.enum(['WHATSAPP', 'CSV', 'AUTO']).default('AUTO'),
  defaultLocality: z.string().trim().min(1).max(100).optional(),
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
    useAi: z.boolean().optional(),
  })
  .default({});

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
  const catalogFetch = createGuardedCatalogFetch(
    fetchImpl,
    // Injected fetches (tests) use hostnames that do not resolve.
    opts.fetchImpl ? undefined : resolveHostAddresses,
  );

  if (app.config.NODE_ENV !== 'test') {
    let running = false;
    const timer = setInterval(() => {
      if (running) return;
      running = true;
      runDueCatalogSyncs({ prisma: app.prisma, fetchImpl: catalogFetch, now: nowFn, log: app.log })
        .catch((err: unknown) => app.log.error({ err }, 'Scheduled catalog sync sweep failed'))
        .finally(() => {
          running = false;
        });
    }, CATALOG_SYNC_SWEEP_MS);
    timer.unref();
    app.addHook('onClose', async () => clearInterval(timer));
  }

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
              // A number saved by hand wins over the one on the map.
              phone: existing.phone ?? lead.phone,
              websiteUrl: lead.websiteUrl ?? existing.websiteUrl,
              version: { increment: 1 },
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

      // Counts cover every matching lead, not just the returned page or the selected stage.
      const [items, stageCounts] = await Promise.all([
        app.prisma.dealerLead.findMany({
          where: { ...where, ...(stage ? { stage } : {}) },
          orderBy: { updatedAt: 'desc' },
          take: limit,
        }),
        app.prisma.dealerLead.groupBy({ by: ['stage'], where, _count: { _all: true } }),
      ]);

      const summary = {
        DISCOVERED: 0,
        NO_ANSWER: 0,
        CONTACTED: 0,
        CALLBACK_WAITING: 0,
        IN_PROGRESS: 0,
        CONSENTED: 0,
        LIVE_SYNCING: 0,
        REJECTED: 0,
        WRONG_NUMBER: 0,
        total: 0,
      };
      for (const row of stageCounts) {
        summary[row.stage] = row._count._all;
        summary.total += row._count._all;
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

      const phone = req.body.phone === undefined ? undefined : parseLeadPhone(req.body.phone);
      const updated = await app.prisma.dealerLead.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.stage !== undefined ? { stage: req.body.stage } : {}),
          ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
          ...(phone !== undefined
            ? { phone, altPhones: otherPhones(phone, existing.altPhones) }
            : {}),
          ...(req.body.websiteUrl !== undefined ? { websiteUrl: req.body.websiteUrl } : {}),
          version: { increment: 1 },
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
      summary: 'Parse a dealer WhatsApp car stock broadcast or custom CSV into structured vehicle records',
      body: WhatsappParseBodySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { text, useAi, formatHint, defaultLocality } = req.body;

      if (useAi !== false) {
        const result = await normalizeDisorderedCatalogWithAi({
          rawText: text,
          formatHint,
          defaultLocality,
          geminiApiKey: app.config.GEMINI_API_KEY,
          geminiModel: app.config.GEMINI_TEXT_MODEL,
          fetchImpl,
        });
        return {
          data: {
            items: result.items,
            engine: result.engine,
            warnings: result.warnings,
          },
          meta: { requestId: req.requestId },
        };
      }

      const detected = detectInputFormat(text, formatHint);
      const rawItems =
        detected === 'CSV' ? parseVehicleCsv(text) : parseWhatsappCarBroadcast(text);
      const items = defaultLocality
        ? rawItems.map((item) => (item.locality ? item : { ...item, locality: defaultLocality }))
        : rawItems;

      return {
        data: {
          items,
          engine: 'deterministic_fallback' as const,
          warnings: [] as string[],
        },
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

      if (
        req.body.useAi === true &&
        (source.sourceType === 'GOOGLE_SHEET' ||
          source.sourceType === 'CSV' ||
          source.sourceType === 'WHATSAPP_BATCH')
      ) {
        let rawText = '';
        let fetchedFromUrl = false;
        let formatHint: 'CSV' | 'WHATSAPP' = 'CSV';

        if (source.sourceType === 'WHATSAPP_BATCH') {
          if (!req.body.whatsappText || !req.body.whatsappText.trim()) {
            throw new ApiHttpError(
              'VALIDATION_ERROR',
              'whatsappText is required for WHATSAPP_BATCH sync',
              { statusCode: 400 },
            );
          }
          rawText = req.body.whatsappText;
          formatHint = 'WHATSAPP';
        } else if (source.sourceType === 'GOOGLE_SHEET') {
          if (typeof req.body.csvText === 'string' && req.body.csvText.trim().length > 0) {
            rawText = req.body.csvText;
          } else {
            if (!source.sourceUrl) {
              throw new ApiHttpError('VALIDATION_ERROR', 'GOOGLE_SHEET source requires sourceUrl', {
                statusCode: 400,
              });
            }
            assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'GOOGLE_SHEET');
            const csvUrl = normalizeGoogleSheetCsvUrl(source.sourceUrl);
            const resp = await catalogFetch(csvUrl, {
              method: 'GET',
              headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
            });
            if (!resp.ok) {
              throw new ApiHttpError(
                'UPSTREAM_UNAVAILABLE',
                `Failed to fetch Google Sheet CSV (HTTP ${resp.status})`,
              );
            }
            fetchedFromUrl = true;
            rawText = await resp.text();
          }
        } else if (source.sourceType === 'CSV') {
          if (typeof req.body.csvText === 'string' && req.body.csvText.trim().length > 0) {
            rawText = req.body.csvText;
          } else if (source.sourceUrl) {
            assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'CSV');
            const resp = await catalogFetch(source.sourceUrl, {
              method: 'GET',
              headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
            });
            if (!resp.ok) {
              throw new ApiHttpError(
                'UPSTREAM_UNAVAILABLE',
                `Failed to fetch CSV feed (HTTP ${resp.status})`,
              );
            }
            fetchedFromUrl = true;
            rawText = await resp.text();
          } else {
            throw new ApiHttpError(
              'VALIDATION_ERROR',
              'csvText or sourceUrl is required for CSV sync',
              { statusCode: 400 },
            );
          }
        }

        const normalized = await normalizeDisorderedCatalogWithAi({
          rawText,
          formatHint,
          defaultLocality: req.body.district,
          geminiApiKey: app.config.GEMINI_API_KEY,
          geminiModel: app.config.GEMINI_TEXT_MODEL,
          fetchImpl,
        });

        if (fetchedFromUrl && normalized.items.length === 0) {
          throw new ApiHttpError(
            'VALIDATION_ERROR',
            'No vehicles were found at the catalog link, so nothing was changed. Check that the link is public and has a header row.',
            { statusCode: 400 },
          );
        }

        const summary = await executeCatalogSync({
          prisma: app.prisma,
          fetchImpl: catalogFetch,
          now: nowFn,
          source: { ...source, sourceType: 'API_PUSH' },
          input: {
            publishImmediately: req.body.publishImmediately,
            district: req.body.district,
            items: normalized.items,
          },
          actorUserId: req.authUser.userId,
        });

        return {
          data: {
            sourceId: source.id,
            status: 'SUCCESS',
            ...summary,
            engine: normalized.engine,
            warnings: normalized.warnings,
          },
          meta: { requestId: req.requestId },
        };
      }

      const summary = await executeCatalogSync({
        prisma: app.prisma,
        fetchImpl: catalogFetch,
        now: nowFn,
        source,
        input: req.body,
        actorUserId: req.authUser.userId,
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

