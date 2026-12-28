import crypto from 'node:crypto';
import {
  CATEGORY_KEY_REGEX,
  GeoPointSchema,
  GeoPolygonSchema,
  InternalMcpWriteRequestSchema,
  type InternalMcpWriteRequest,
  type InternalMcpWriteResponse,
  ItemConditionSchema,
  type ItemCondition,
  ListingTypeSchema,
  LocationPrecisionSchema,
  MAX_BATCH_LISTING_DRAFTS,
  MAX_PRIVACY_OFFSET_METERS,
  MAX_REAL_ESTATE_OFFSET_METERS,
  ModeKeySchema,
  type ModeKey,
} from '@sellox/contracts';
import type { AgentActionKind, AgentActionStatus, Prisma } from '@sellox/db';
import {
  DRAFT_TITLE_PLACEHOLDER,
  type ListingService,
} from '@sellox/domain';
import type {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { assertPetAndWildlifeCompliant } from '../listings/batchDraft.js';
import { ListingsApiService } from '../listings/service.js';
import { dispatchNotification } from '../notifications/dispatcher.js';
import { SavedSearchesService } from '../saved-searches/service.js';

export const INTERNAL_MCP_TOKEN_HEADER = 'x-internal-mcp-token';
export const INTERNAL_MCP_ACTOR_HEADER = 'x-actor-user-id';

const DEFAULT_FALLBACK_LOCATION = { lat: 9.9312, lng: 76.2673 } as const;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface InternalMcpRoutesOptions {
  /** Override expected internal token (defaults to `MCP_INTERNAL_SERVICE_TOKEN` or `INTERNAL_MCP_TOKEN`). */
  readonly internalToken?: string;
  readonly listingService?: ListingService;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'>;
  readonly now?: () => Date;
}

/**
 * Constant-time token comparison using `crypto.timingSafeEqual`.
 */
export function verifyInternalMcpToken(
  providedHeader: string | string[] | undefined,
  expectedToken: string | undefined,
): boolean {
  if (!expectedToken || expectedToken.length === 0) {
    return false;
  }
  const provided = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;
  if (!provided || provided.length === 0) {
    return false;
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expectedToken, 'utf8');
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function collectExpectedTokens(
  overrideToken: string | undefined,
  configToken: string | undefined,
): string[] {
  const sources =
    overrideToken !== undefined && overrideToken.length > 0
      ? [overrideToken]
      : [
          configToken,
          process.env['MCP_INTERNAL_SERVICE_TOKEN'],
          process.env['INTERNAL_MCP_TOKEN'],
        ];

  const seen = new Set<string>();
  for (const src of sources) {
    if (!src) continue;
    for (const part of src.split(',')) {
      const trimmed = part.trim();
      if (trimmed.length > 0) {
        seen.add(trimmed);
      }
    }
  }
  return [...seen];
}

function canonicalizeJson(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalizeJson);
  }
  const record = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(record).sort()) {
    const v = record[key];
    if (v !== undefined) {
      sorted[key] = canonicalizeJson(v);
    }
  }
  return sorted;
}

function computePayloadDigest(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(canonicalizeJson(payload));
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

function geoDistanceMeters(
  a: { readonly lat: number; readonly lng: number },
  b: { readonly lat: number; readonly lng: number },
): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function validatePrivacyOffset(params: {
  readonly categoryKey: string;
  readonly location?: { readonly lat: number; readonly lng: number } | undefined;
  readonly anchorLocation?: { readonly lat: number; readonly lng: number } | undefined;
  readonly privacyRadiusM?: number | undefined;
  readonly fieldPrefix?: string;
}): void {
  const prefix = params.fieldPrefix ? `${params.fieldPrefix}.` : '';
  const isRealEstate = params.categoryKey.startsWith('real_estate.');
  const maxAllowed = isRealEstate
    ? MAX_REAL_ESTATE_OFFSET_METERS
    : MAX_PRIVACY_OFFSET_METERS;

  if (params.privacyRadiusM !== undefined && params.privacyRadiusM > maxAllowed) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      isRealEstate
        ? `real_estate.* listings cannot shift location beyond ${MAX_REAL_ESTATE_OFFSET_METERS} m`
        : `privacyRadiusM cannot exceed ${MAX_PRIVACY_OFFSET_METERS} m`,
      {
        details: [
          {
            field: `${prefix}privacyRadiusM`,
            issue: 'privacy_radius_exceeded',
            message: `Must be <= ${maxAllowed} m`,
          },
        ],
      },
    );
  }

  if (params.anchorLocation && params.location) {
    const distM = geoDistanceMeters(params.anchorLocation, params.location);
    if (distM > maxAllowed) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        isRealEstate
          ? `Real estate listing pin must be within ${MAX_REAL_ESTATE_OFFSET_METERS} m of property location`
          : `Public listing location must be within ${MAX_PRIVACY_OFFSET_METERS / 1000} km of your listing area`,
        {
          details: [
            {
              field: `${prefix}location`,
              issue: 'anchor_offset_exceeded',
              message: `Offset ${Math.round(distM)} m exceeds ${maxAllowed} m limit`,
            },
          ],
        },
      );
    }
  }
}

function resolveActorUserId(
  req: FastifyRequest,
  explicitUserId?: string | null,
): string {
  const headerRaw = req.headers[INTERNAL_MCP_ACTOR_HEADER];
  const headerUserId = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
  const candidate = (explicitUserId ?? headerUserId ?? '').trim();
  if (!UUID_REGEX.test(candidate)) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'A valid UUID userId (in request body/query or X-Actor-User-Id header) is required',
    );
  }
  return candidate;
}

function resolveOptionalActorUserId(
  req: FastifyRequest,
  explicitUserId?: string | null,
): string | null {
  const headerRaw = req.headers[INTERNAL_MCP_ACTOR_HEADER];
  const headerUserId = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
  const candidate = (explicitUserId ?? headerUserId ?? '').trim();
  if (!candidate) return null;
  if (!UUID_REGEX.test(candidate)) {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid actor userId UUID');
  }
  return candidate;
}

function resolveWebBaseUrl(app: FastifyInstance): string {
  const raw =
    process.env['WEB_PUBLIC_BASE_URL'] ??
    process.env['NEXT_PUBLIC_WEB_URL'] ??
    app.config.MCP_PUBLIC_BASE_URL ??
    'https://sellox.in';
  return raw.trim().replace(/\/+$/, '');
}

function isLegacyWriteRequest(
  body: unknown,
): body is InternalMcpWriteRequest {
  return (
    typeof body === 'object' &&
    body !== null &&
    'payloadDigest' in body &&
    'kind' in body &&
    'tokenId' in body
  );
}

interface CursorPayload {
  readonly v: 1;
  readonly s: string | null;
  readonly id: string;
}

function encodeCursor(date: Date | null, id: string): string {
  const payload: CursorPayload = {
    v: 1,
    s: date ? date.toISOString() : null,
    id,
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(raw: string): CursorPayload {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as Partial<CursorPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.id !== 'string' ||
      (parsed.s !== null &&
        (typeof parsed.s !== 'string' || Number.isNaN(Date.parse(parsed.s))))
    ) {
      throw new Error('Invalid cursor');
    }
    return { v: 1, s: parsed.s, id: parsed.id };
  } catch {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
  }
}

// ============================================================================
// Zod Schemas for Clean InternalMcpBridgeClient Payloads
// ============================================================================

const InternalListingDraftPayloadSchema = z.object({
  userId: z.string().uuid().optional(),
  clientRefId: z.string().trim().min(1).max(64).optional(),
  modeKey: z.string().min(1).max(40).optional(),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema.default('SALE'),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().max(4000).optional(),
  priceInr: z.number().min(0).optional(),
  negotiable: z.boolean().default(true),
  openToExchange: z.boolean().default(false),
  condition: z.string().nullable().optional(),
  location: GeoPointSchema.optional(),
  anchorLocation: GeoPointSchema.optional(),
  privacyRadiusM: z
    .number()
    .int()
    .min(0)
    .max(MAX_PRIVACY_OFFSET_METERS)
    .optional(),
  locationPrecision: LocationPrecisionSchema.default('APPROXIMATE'),
  localityId: z.string().uuid().optional(),
  locality: z.string().trim().min(1).max(120).optional(),
  boundary: GeoPolygonSchema.nullable().optional(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  mediaIds: z.array(z.string().uuid()).max(16).optional(),
  externalVideoUrl: z.string().url().max(500).nullable().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
});
type InternalListingDraftPayload = z.infer<
  typeof InternalListingDraftPayloadSchema
>;

const InternalBatchDraftRequestSchema = z.object({
  userId: z.string().uuid().optional(),
  source: z
    .enum(['CSV_IMPORT', 'MCP_BATCH', 'DEALER_API'])
    .default('MCP_BATCH')
    .optional(),
  items: z
    .array(InternalListingDraftPayloadSchema)
    .min(1)
    .max(MAX_BATCH_LISTING_DRAFTS),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

const InternalSavedSearchDirectSchema = z.object({
  userId: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(80),
  filters: z.record(z.string(), z.unknown()).default({}),
  alertEnabled: z.boolean().default(true),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

const InternalWatchlistDirectSchema = z.object({
  userId: z.string().uuid().optional(),
  listingId: z.string().trim().min(1).max(64),
  watching: z.boolean().default(true),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

const SUPPORTED_CLEAN_ACTION_TYPES = [
  'PUBLISH_LISTING',
  'UPDATE_LISTING',
  'MARK_LISTING_SOLD',
  'MARK_SOLD',
  'RENEW_LISTING',
  'DELETE_LISTING',
  'PAUSE_LISTING',
  'SEND_OFFER',
  'SEND_MESSAGE',
  'ASK_SELLER_QUESTION',
  'ASK_QUESTION',
  'CREATE_LISTING_DRAFT',
  'BATCH_CREATE_LISTING_DRAFTS',
  'SAVE_SEARCH',
  'WATCH_LISTING',
] as const;

const InternalAgentActionDirectSchema = z.object({
  userId: z.string().uuid().optional(),
  actionType: z.enum(SUPPORTED_CLEAN_ACTION_TYPES),
  targetType: z
    .enum(['listing', 'offer', 'conversation', 'saved_search', 'watchlist'])
    .optional(),
  targetId: z.string().min(1).max(128).nullable().optional(),
  summary: z.string().trim().min(1).max(500),
  payload: z.record(z.string(), z.unknown()).default({}),
  inlineConfirmed: z.boolean().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
  expiresInMinutes: z.number().int().min(1).max(10_080).default(1440),
});

const AgentActionIdParamSchema = z.object({
  id: z.string().uuid(),
});

const AgentActionStatusQuerySchema = z.object({
  userId: z.string().uuid().optional(),
});

const InternalConversationsQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  cursor: z.string().min(1).max(512).optional(),
});

const ConversationIdParamSchema = z.object({
  id: z.string().uuid(),
});

const InternalMessagesQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(512).optional(),
});

// ============================================================================
// ActionType <-> Prisma AgentActionKind & Status Mapping
// ============================================================================

const ACTION_TYPE_TO_PRISMA_KIND: Record<
  (typeof SUPPORTED_CLEAN_ACTION_TYPES)[number],
  AgentActionKind
> = {
  PUBLISH_LISTING: 'PUBLISH_LISTING',
  UPDATE_LISTING: 'UPDATE_LISTING',
  MARK_LISTING_SOLD: 'MARK_SOLD',
  MARK_SOLD: 'MARK_SOLD',
  RENEW_LISTING: 'RENEW_LISTING',
  DELETE_LISTING: 'UPDATE_LISTING',
  PAUSE_LISTING: 'UPDATE_LISTING',
  SEND_OFFER: 'SEND_OFFER',
  SEND_MESSAGE: 'SEND_MESSAGE',
  ASK_SELLER_QUESTION: 'ASK_QUESTION',
  ASK_QUESTION: 'ASK_QUESTION',
  CREATE_LISTING_DRAFT: 'UPDATE_LISTING',
  BATCH_CREATE_LISTING_DRAFTS: 'UPDATE_LISTING',
  SAVE_SEARCH: 'UPDATE_LISTING',
  WATCH_LISTING: 'UPDATE_LISTING',
};

type BridgeActionStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'EXECUTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'FAILED';

function mapPrismaActionStatusToBridge(
  status: AgentActionStatus,
  expiresAt: Date,
  now: Date,
): BridgeActionStatus {
  if (status === 'PENDING') {
    return expiresAt.getTime() <= now.getTime() ? 'EXPIRED' : 'PENDING_APPROVAL';
  }
  if (status === 'EXECUTING') {
    return 'APPROVED';
  }
  return status;
}

function normalizeCondition(
  categoryKey: string,
  rawCondition: string | null | undefined,
): ItemCondition | null {
  if (categoryKey.startsWith('real_estate.') || !rawCondition) {
    return null;
  }
  const upper = rawCondition.trim().toUpperCase().replace(/[\s-]+/g, '_');
  const parsed = ItemConditionSchema.safeParse(upper);
  return parsed.success ? parsed.data : null;
}

// ============================================================================
// Plugin Registration
// ============================================================================

const internalMcpRoutes: FastifyPluginAsync<InternalMcpRoutesOptions> = async (
  app: FastifyInstance,
  opts: InternalMcpRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const nowFn = opts.now ?? (() => new Date());

  const listingsApiService = new ListingsApiService({
    prisma: app.prisma,
    fuzzSecret: app.config.LOCATION_FUZZ_SECRET,
    ...(opts.listingService !== undefined
      ? { listingService: opts.listingService }
      : {}),
    ...(opts.broadcaster !== undefined ? { broadcaster: opts.broadcaster } : {}),
    queues: app.queues,
    logger: app.log,
    now: nowFn,
  });

  const dispatchPendingAgentActionNotification = async (action: {
    id: string;
    userId: string;
    kind: AgentActionKind;
    summaryEn: string;
    summaryMl: string;
  }): Promise<void> => {
    await dispatchNotification(
      {
        prisma: app.prisma,
        ...(opts.broadcaster !== undefined ? { broadcaster: opts.broadcaster } : {}),
        ...(app.queues !== undefined ? { queues: app.queues } : {}),
        logger: app.log,
      },
      {
        userId: action.userId,
        type: 'AGENT_ACTION_PENDING',
        titleEn: 'AI action needs your approval',
        titleMl: 'AI ആക്ഷന് നിങ്ങളുടെ അനുമതി ആവശ്യമാണ്',
        bodyEn: action.summaryEn,
        bodyMl: action.summaryMl,
        deepLink: 'sellox://inbox/agent-actions',
        entityType: 'agent_action',
        entityId: action.id,
        data: { actionId: action.id, kind: action.kind },
        dedupKey: `agent_action_pending:${action.id}`,
      },
    );
  };

  const savedSearchesService = new SavedSearchesService({
    prisma: app.prisma,
    now: nowFn,
  });

  const requireInternalMcpToken: preHandlerAsyncHookHandler = async (req) => {
    const candidates = collectExpectedTokens(
      opts.internalToken,
      app.config.MCP_INTERNAL_SERVICE_TOKEN,
    );
    const provided = req.headers[INTERNAL_MCP_TOKEN_HEADER];
    const ok = candidates.some((expected) =>
      verifyInternalMcpToken(provided, expected),
    );
    if (!ok) {
      throw new ApiHttpError(
        'UNAUTHORIZED',
        'Invalid or missing X-Internal-Mcp-Token',
      );
    }
  };

  const handleLegacyWriteProposal = async (
    body: InternalMcpWriteRequest,
  ): Promise<InternalMcpWriteResponse> => {
    const now = nowFn();
    const expiresAt = new Date(now.getTime() + body.expiresInMinutes * 60_000);
    const id = crypto.randomUUID();

    const created = await app.prisma.agentAction.create({
      data: {
        id,
        userId: body.userId,
        listingId: body.targetListingId ?? null,
        kind: body.kind,
        status: 'PENDING',
        summaryEn: body.summary,
        summaryMl: body.summary,
        payloadJson: body.payload as Prisma.InputJsonValue,
        payloadDigest: body.payloadDigest,
        expiresAt,
        createdAt: now,
        updatedAt: now,
      },
    });

    await dispatchPendingAgentActionNotification(created);

    return {
      actionId: created.id,
      status: created.status,
      payloadDigest: created.payloadDigest,
      expiresAt: created.expiresAt.toISOString(),
    };
  };

  const resolveDraftLocation = async (
    input: InternalListingDraftPayload,
  ): Promise<{ lat: number; lng: number; localityId?: string }> => {
    if (input.location) {
      return {
        lat: input.location.lat,
        lng: input.location.lng,
        ...(input.localityId !== undefined ? { localityId: input.localityId } : {}),
      };
    }

    if (typeof app.prisma.$queryRaw === 'function') {
      if (input.localityId) {
        const rows = await app.prisma
          .$queryRaw<Array<{ id: string; lat: number; lng: number }>>`
            SELECT id, ST_Y(centroid::geometry) AS lat, ST_X(centroid::geometry) AS lng
            FROM public.localities
            WHERE id = ${input.localityId}::uuid
            LIMIT 1
          `
          .catch(() => []);
        const loc = rows[0];
        if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
          return { lat: Number(loc.lat), lng: Number(loc.lng), localityId: loc.id };
        }
      }

      if (input.locality) {
        const rows = await app.prisma
          .$queryRaw<Array<{ id: string; lat: number; lng: number }>>`
            SELECT id, ST_Y(centroid::geometry) AS lat, ST_X(centroid::geometry) AS lng
            FROM public.localities
            WHERE LOWER(name_en) = LOWER(${input.locality})
            LIMIT 1
          `
          .catch(() => []);
        const loc = rows[0];
        if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
          return { lat: Number(loc.lat), lng: Number(loc.lng), localityId: loc.id };
        }
      }
    }

    return {
      lat: DEFAULT_FALLBACK_LOCATION.lat,
      lng: DEFAULT_FALLBACK_LOCATION.lng,
      ...(input.localityId !== undefined ? { localityId: input.localityId } : {}),
    };
  };

  const createListingDraftForUser = async (
    userId: string,
    input: InternalListingDraftPayload,
    fieldPrefix?: string,
  ): Promise<{
    listingId: string;
    publicCode: string;
    status: 'DRAFT';
    reviewUrl: string;
    editUrl: string;
    categoryKey: string;
  }> => {
    const derivedModeKey = input.categoryKey.split('.')[0] ?? 'all';
    const modeKey = input.modeKey ?? derivedModeKey;
    const isFreeCategory = input.categoryKey.startsWith('free.');
    const effectiveListingType = isFreeCategory ? 'GIVEAWAY' : input.listingType;

    const resolvedLocation = await resolveDraftLocation(input);
    const point = { lat: resolvedLocation.lat, lng: resolvedLocation.lng };

    validatePrivacyOffset({
      categoryKey: input.categoryKey,
      location: point,
      anchorLocation: input.anchorLocation,
      privacyRadiusM: input.privacyRadiusM,
      ...(fieldPrefix !== undefined ? { fieldPrefix } : {}),
    });

    const attributes: Record<string, unknown> = {
      ...(input.attributes ?? {}),
      ...(input.externalVideoUrl
        ? { external_video_url: input.externalVideoUrl }
        : {}),
      ...(input.privacyRadiusM !== undefined
        ? { privacy_radius_m: input.privacyRadiusM }
        : {}),
    };

    assertPetAndWildlifeCompliant({
      categoryKey: input.categoryKey,
      modeKey,
      listingType: effectiveListingType,
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      attributes,
      ...(fieldPrefix !== undefined ? { fieldPrefix } : {}),
    });

    const priceInr =
      effectiveListingType === 'GIVEAWAY'
        ? 0
        : Math.max(0, Math.round(input.priceInr ?? 0));

    const created = await listingsApiService.createDraft(userId, 'USER', {
      categoryKey: input.categoryKey,
      listingType: effectiveListingType,
      title: input.title ?? DRAFT_TITLE_PLACEHOLDER,
      description: input.description ?? '',
      priceInr,
      negotiable: input.negotiable,
      openToExchange: input.openToExchange,
      condition: normalizeCondition(input.categoryKey, input.condition),
      attributes,
      location: point,
      ...(input.anchorLocation !== undefined
        ? { anchorLocation: input.anchorLocation }
        : {}),
      ...(input.privacyRadiusM !== undefined
        ? { privacyRadiusM: input.privacyRadiusM }
        : {}),
      locationPrecision: input.locationPrecision,
      ...(input.boundary !== undefined ? { boundary: input.boundary } : {}),
      ...(resolvedLocation.localityId !== undefined
        ? { localityId: resolvedLocation.localityId }
        : {}),
    });

    if (
      input.mediaIds &&
      input.mediaIds.length > 0 &&
      typeof app.prisma.listingMedia?.updateMany === 'function'
    ) {
      await app.prisma.listingMedia
        .updateMany({
          where: { id: { in: input.mediaIds } },
          data: { listingId: created.id },
        })
        .catch(() => {
          // Non-fatal if media IDs are placeholders or belong to a different upload stage
        });
    }

    const baseUrl = resolveWebBaseUrl(app);
    const reviewUrl = `${baseUrl}/listings/${created.id}/edit`;

    return {
      listingId: created.id,
      publicCode: created.publicCode,
      status: 'DRAFT',
      reviewUrl,
      editUrl: reviewUrl,
      categoryKey: input.categoryKey,
    };
  };

  // ==========================================================================
  // 1. POST /internal/mcp/listings/draft (Real DRAFT listing creation)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/listings/draft',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Create a real DRAFT listing in Postgres for the authenticated MCP user',
      body: InternalListingDraftPayloadSchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const actorUserId = resolveActorUserId(req, req.body.userId);
      const created = await createListingDraftForUser(actorUserId, req.body);
      return reply.code(201).send({
        data: {
          listingId: created.listingId,
          publicCode: created.publicCode,
          status: created.status,
          reviewUrl: created.reviewUrl,
          editUrl: created.editUrl,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 2. POST /internal/mcp/listings/batch-draft (1..50 DRAFT listings)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/listings/batch-draft',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Create 1..50 DRAFT listings in Postgres for the authenticated MCP user',
      body: InternalBatchDraftRequestSchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const actorUserId = resolveActorUserId(req, req.body.userId);
      const { items } = req.body;

      // Pre-screen all items atomically for pet/wildlife compliance & privacy offset bounds
      for (let i = 0; i < items.length; i++) {
        const item = items[i]!;
        const modeKey = item.modeKey ?? (item.categoryKey.split('.')[0] ?? 'all');
        validatePrivacyOffset({
          categoryKey: item.categoryKey,
          location: item.location,
          anchorLocation: item.anchorLocation,
          privacyRadiusM: item.privacyRadiusM,
          fieldPrefix: `items[${i}]`,
        });
        assertPetAndWildlifeCompliant({
          categoryKey: item.categoryKey,
          modeKey,
          listingType: item.categoryKey.startsWith('free.')
            ? 'GIVEAWAY'
            : item.listingType,
          ...(item.title !== undefined ? { title: item.title } : {}),
          ...(item.description !== undefined ? { description: item.description } : {}),
          attributes: item.attributes,
          fieldPrefix: `items[${i}]`,
        });
      }

      const batchId = crypto.randomUUID();
      const createdItems: Array<{
        index: number;
        clientRefId: string | null;
        listingId: string;
        publicCode: string;
        categoryKey: string;
        status: 'DRAFT';
        reviewUrl: string;
      }> = [];
      const errors: Array<{
        index: number;
        clientRefId: string | null;
        code: string;
        message: string;
      }> = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i]!;
        try {
          const draft = await createListingDraftForUser(
            actorUserId,
            item,
            `items[${i}]`,
          );
          createdItems.push({
            index: i,
            clientRefId: item.clientRefId ?? null,
            listingId: draft.listingId,
            publicCode: draft.publicCode,
            categoryKey: draft.categoryKey,
            status: 'DRAFT',
            reviewUrl: draft.reviewUrl,
          });
        } catch (err) {
          const apiErr = err instanceof ApiHttpError ? err : null;
          errors.push({
            index: i,
            clientRefId: item.clientRefId ?? null,
            code: apiErr?.code ?? 'INTERNAL_ERROR',
            message: err instanceof Error ? err.message : 'Failed to create draft',
          });
        }
      }

      return reply.code(201).send({
        data: {
          batchId,
          createdCount: createdItems.length,
          failedCount: errors.length,
          items: createdItems,
          created: createdItems,
          errors,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 3. POST /internal/mcp/drafts (Legacy + Clean draft compatibility)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/drafts',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Internal MCP write bridge for creating drafts (legacy & direct)',
      body: z.union([
        InternalMcpWriteRequestSchema,
        InternalListingDraftPayloadSchema,
      ]),
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (isLegacyWriteRequest(req.body)) {
        const data = await handleLegacyWriteProposal(req.body);
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      }
      const actorUserId = resolveActorUserId(req, req.body.userId);
      const created = await createListingDraftForUser(actorUserId, req.body);
      return reply.code(201).send({
        data: {
          listingId: created.listingId,
          publicCode: created.publicCode,
          status: created.status,
          reviewUrl: created.reviewUrl,
          editUrl: created.editUrl,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 4. POST /internal/mcp/saved-searches (Legacy + Direct saved search)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/saved-searches',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Internal MCP bridge for creating saved searches (legacy & direct)',
      body: z.union([
        InternalMcpWriteRequestSchema,
        InternalSavedSearchDirectSchema,
      ]),
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (isLegacyWriteRequest(req.body)) {
        const data = await handleLegacyWriteProposal(req.body);
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      }

      const actorUserId = resolveActorUserId(req, req.body.userId);
      const filters = req.body.filters ?? {};
      const rawMode =
        typeof filters['modeKey'] === 'string'
          ? filters['modeKey']
          : typeof filters['mode'] === 'string'
            ? filters['mode']
            : 'all';
      const parsedMode = ModeKeySchema.safeParse(rawMode);
      const modeKey: ModeKey = parsedMode.success ? parsedMode.data : 'all';

      const categoryKey =
        typeof filters['categoryKey'] === 'string'
          ? filters['categoryKey']
          : typeof filters['category'] === 'string'
            ? filters['category']
            : undefined;

      const queryText =
        typeof filters['queryText'] === 'string'
          ? filters['queryText']
          : typeof filters['q'] === 'string'
            ? filters['q']
            : typeof filters['query'] === 'string'
              ? filters['query']
              : undefined;

      const radiusKm =
        typeof filters['radiusKm'] === 'number' && Number.isFinite(filters['radiusKm'])
          ? filters['radiusKm']
          : undefined;

      let center: { lat: number; lng: number } | undefined;
      const rawCenter = filters['center'];
      if (
        rawCenter &&
        typeof rawCenter === 'object' &&
        typeof (rawCenter as Record<string, unknown>)['lat'] === 'number' &&
        typeof (rawCenter as Record<string, unknown>)['lng'] === 'number'
      ) {
        center = {
          lat: (rawCenter as { lat: number }).lat,
          lng: (rawCenter as { lng: number }).lng,
        };
      } else if (
        typeof filters['lat'] === 'number' &&
        typeof filters['lng'] === 'number'
      ) {
        center = { lat: filters['lat'], lng: filters['lng'] };
      }

      const created = await savedSearchesService.create(actorUserId, {
        name: req.body.name,
        modeKey,
        ...(categoryKey !== undefined ? { categoryKey } : {}),
        ...(queryText !== undefined ? { queryText } : {}),
        filtersJson: filters,
        ...(center !== undefined ? { center } : {}),
        ...(radiusKm !== undefined ? { radiusKm } : {}),
        alertFrequency: req.body.alertEnabled ? 'INSTANT' : 'OFF',
      });

      return reply.code(201).send({
        data: {
          savedSearchId: created.id,
          name: created.name,
          alertEnabled: created.alertFrequency !== 'OFF',
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 5. POST /internal/mcp/watchlist (Legacy + Direct watch/unwatch)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/watchlist',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Internal MCP bridge for watching/unwatching a listing (legacy & direct)',
      body: z.union([
        InternalMcpWriteRequestSchema,
        InternalWatchlistDirectSchema,
      ]),
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (isLegacyWriteRequest(req.body)) {
        const data = await handleLegacyWriteProposal(req.body);
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      }

      const actorUserId = resolveActorUserId(req, req.body.userId);
      const rawListingId = req.body.listingId;
      const listing = UUID_REGEX.test(rawListingId)
        ? await app.prisma.listing.findUnique({
            where: { id: rawListingId },
            select: { id: true, priceInr: true },
          })
        : await app.prisma.listing.findUnique({
            where: { publicCode: rawListingId },
            select: { id: true, priceInr: true },
          });

      if (!listing) {
        throw new ApiHttpError('NOT_FOUND', `Listing "${rawListingId}" not found`);
      }

      const watching = req.body.watching;
      if (watching) {
        const existing = await app.prisma.watch.findUnique({
          where: {
            userId_listingId: { userId: actorUserId, listingId: listing.id },
          },
          select: { listingId: true },
        });
        if (!existing) {
          await app.prisma.watch.create({
            data: {
              userId: actorUserId,
              listingId: listing.id,
              priceAtWatchInr: listing.priceInr,
              notifyOnPriceDrop: true,
              createdAt: nowFn(),
            },
          });
          await app.prisma.listing
            .update({
              where: { id: listing.id },
              data: { savesCount: { increment: 1 } },
              select: { id: true },
            })
            .catch(() => undefined);
        }
      } else {
        const deleted = await app.prisma.watch.deleteMany({
          where: { userId: actorUserId, listingId: listing.id },
        });
        if (deleted.count > 0) {
          await app.prisma.listing
            .updateMany({
              where: { id: listing.id, savesCount: { gt: 0 } },
              data: { savesCount: { decrement: 1 } },
            })
            .catch(() => undefined);
        }
      }

      return reply.code(201).send({
        data: {
          listingId: listing.id,
          watching,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 6. POST /internal/mcp/agent-actions (Legacy + Clean HITL proposal)
  // ==========================================================================
  typed.route({
    method: 'POST',
    url: '/internal/mcp/agent-actions',
    config: { rateLimit: 'RATE_WRITE' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Internal MCP bridge for proposing HITL agent actions (legacy & direct)',
      body: z.union([
        InternalMcpWriteRequestSchema,
        InternalAgentActionDirectSchema,
      ]),
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (isLegacyWriteRequest(req.body)) {
        const data = await handleLegacyWriteProposal(req.body);
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      }

      const actorUserId = resolveActorUserId(req, req.body.userId);
      const now = nowFn();
      const expiresAt = new Date(now.getTime() + req.body.expiresInMinutes * 60_000);
      const id = crypto.randomUUID();

      const prismaKind = ACTION_TYPE_TO_PRISMA_KIND[req.body.actionType];
      const payloadToStore: Record<string, unknown> = {
        ...req.body.payload,
        _actionType: req.body.actionType,
        ...(req.body.targetType !== undefined
          ? { _targetType: req.body.targetType }
          : {}),
        ...(req.body.targetId !== undefined ? { _targetId: req.body.targetId } : {}),
        ...(req.body.inlineConfirmed !== undefined
          ? { _inlineConfirmed: req.body.inlineConfirmed }
          : {}),
        ...(req.body.idempotencyKey !== undefined
          ? { _idempotencyKey: req.body.idempotencyKey }
          : {}),
      };
      const payloadDigest = computePayloadDigest(payloadToStore);

      const listingId =
        req.body.targetType === 'listing' &&
        req.body.targetId &&
        UUID_REGEX.test(req.body.targetId)
          ? req.body.targetId
          : null;

      const created = await app.prisma.agentAction.create({
        data: {
          id,
          userId: actorUserId,
          listingId,
          kind: prismaKind,
          status: 'PENDING',
          summaryEn: req.body.summary,
          summaryMl: req.body.summary,
          payloadJson: payloadToStore as Prisma.InputJsonValue,
          payloadDigest,
          expiresAt,
          createdAt: now,
          updatedAt: now,
        },
      });

      await dispatchPendingAgentActionNotification(created);

      const baseUrl = resolveWebBaseUrl(app);
      const reviewUrl = `${baseUrl}/ai-connect/actions/${created.id}`;

      return reply.code(201).send({
        data: {
          actionId: created.id,
          status: mapPrismaActionStatusToBridge(created.status, created.expiresAt, now),
          actionType: req.body.actionType,
          summary: created.summaryEn,
          reviewUrl,
          payloadDigest: created.payloadDigest,
          expiresAt: created.expiresAt.toISOString(),
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 7. GET /internal/mcp/agent-actions/:id (Action status check)
  // ==========================================================================
  typed.route({
    method: 'GET',
    url: '/internal/mcp/agent-actions/:id',
    config: { rateLimit: 'RATE_SEARCH' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'Fetch status of a HITL agent action for the internal MCP bridge',
      params: AgentActionIdParamSchema,
      querystring: AgentActionStatusQuerySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const actorUserId = resolveOptionalActorUserId(req, req.query.userId);
      const row = await app.prisma.agentAction.findUnique({
        where: { id: req.params.id },
      });

      if (!row) {
        throw new ApiHttpError('NOT_FOUND', `Agent action "${req.params.id}" not found`);
      }
      if (actorUserId && row.userId !== actorUserId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'You do not have permission to view this agent action',
        );
      }

      const payloadRecord =
        row.payloadJson &&
        typeof row.payloadJson === 'object' &&
        !Array.isArray(row.payloadJson)
          ? (row.payloadJson as Record<string, unknown>)
          : {};
      const actionType =
        typeof payloadRecord['_actionType'] === 'string'
          ? payloadRecord['_actionType']
          : row.kind;
      const now = nowFn();
      const baseUrl = resolveWebBaseUrl(app);
      const resolvedAt = (row.executedAt ?? row.decidedAt)?.toISOString() ?? null;

      return reply.code(200).send({
        data: {
          actionId: row.id,
          status: mapPrismaActionStatusToBridge(row.status, row.expiresAt, now),
          actionType,
          summary: row.summaryEn,
          reviewUrl: `${baseUrl}/ai-connect/actions/${row.id}`,
          expiresAt: row.expiresAt.toISOString(),
          resolvedAt,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 8. GET /internal/mcp/conversations (Authenticated user conversations)
  // ==========================================================================
  typed.route({
    method: 'GET',
    url: '/internal/mcp/conversations',
    config: { rateLimit: 'RATE_SEARCH' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'List conversations for the authenticated MCP user (PII-free)',
      querystring: InternalConversationsQuerySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const actorUserId = resolveActorUserId(req, req.query.userId);
      const { limit, cursor } = req.query;
      const decoded = cursor ? decodeCursor(cursor) : null;

      const where: Prisma.ConversationWhereInput = {
        AND: [
          { OR: [{ buyerId: actorUserId }, { sellerId: actorUserId }] },
          ...(decoded && decoded.s
            ? [
                {
                  OR: [
                    { lastMessageAt: { lt: new Date(decoded.s) } },
                    { lastMessageAt: new Date(decoded.s), id: { gt: decoded.id } },
                  ],
                },
              ]
            : []),
        ],
      };

      const rows = await app.prisma.conversation.findMany({
        where,
        orderBy: [{ lastMessageAt: 'desc' }, { id: 'asc' }],
        take: limit + 1,
        select: {
          id: true,
          listingId: true,
          buyerId: true,
          sellerId: true,
          status: true,
          dealStage: true,
          buyerUnreadCount: true,
          sellerUnreadCount: true,
          lastMessageAt: true,
          createdAt: true,
          updatedAt: true,
          listing: {
            select: {
              id: true,
              publicCode: true,
              title: true,
              priceInr: true,
              listingType: true,
              status: true,
              modeKey: true,
              categoryKey: true,
            },
          },
          buyer: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
          seller: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
          lastMessage: {
            select: {
              id: true,
              senderId: true,
              type: true,
              body: true,
              createdAt: true,
            },
          },
        },
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const lastRow = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && lastRow ? encodeCursor(lastRow.lastMessageAt, lastRow.id) : null;

      const items = pageRows.map((row) => {
        const isBuyer = row.buyerId === actorUserId;
        const counterpart = isBuyer ? row.seller : row.buyer;
        return {
          conversationId: row.id,
          id: row.id,
          role: isBuyer ? 'buyer' : 'seller',
          status: row.status,
          dealStage: row.dealStage,
          unreadCount: isBuyer ? row.buyerUnreadCount : row.sellerUnreadCount,
          listing: {
            id: row.listing.id,
            publicCode: row.listing.publicCode,
            title: row.listing.title,
            priceInr: row.listing.priceInr,
            listingType: row.listing.listingType,
            status: row.listing.status,
            modeKey: row.listing.modeKey,
            categoryKey: row.listing.categoryKey,
          },
          counterpart: {
            id: counterpart.id,
            displayName: counterpart.displayName,
            avatarUrl: counterpart.avatarUrl,
          },
          lastMessage: row.lastMessage
            ? {
                id: row.lastMessage.id,
                senderId: row.lastMessage.senderId,
                type: row.lastMessage.type,
                body: row.lastMessage.body,
                createdAt: row.lastMessage.createdAt.toISOString(),
              }
            : null,
          lastMessageAt: row.lastMessageAt ? row.lastMessageAt.toISOString() : null,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        };
      });

      return reply.code(200).send({
        data: {
          items,
          nextCursor,
          hasMore,
        },
        meta: { requestId: req.requestId },
      });
    },
  });

  // ==========================================================================
  // 9. GET /internal/mcp/conversations/:id/messages (Conversation messages)
  // ==========================================================================
  typed.route({
    method: 'GET',
    url: '/internal/mcp/conversations/:id/messages',
    config: { rateLimit: 'RATE_SEARCH' },
    onRequest: [requireInternalMcpToken],
    schema: {
      tags: ['Internal MCP'],
      summary: 'List messages in a conversation for the authenticated MCP user',
      params: ConversationIdParamSchema,
      querystring: InternalMessagesQuerySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const actorUserId = resolveActorUserId(req, req.query.userId);
      const { id: conversationId } = req.params;
      const { limit, cursor } = req.query;

      const conv = await app.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { id: true, buyerId: true, sellerId: true },
      });
      if (!conv) {
        throw new ApiHttpError('NOT_FOUND', `Conversation "${conversationId}" not found`);
      }
      if (conv.buyerId !== actorUserId && conv.sellerId !== actorUserId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'You are not a participant in this conversation',
        );
      }

      const decoded = cursor ? decodeCursor(cursor) : null;
      const where: Prisma.MessageWhereInput = {
        conversationId,
        deletedAt: null,
        ...(decoded && decoded.s
          ? {
              OR: [
                { createdAt: { lt: new Date(decoded.s) } },
                { createdAt: new Date(decoded.s), id: { lt: decoded.id } },
              ],
            }
          : {}),
      };

      const rows = await app.prisma.message.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          type: true,
          body: true,
          mediaUrl: true,
          payloadJson: true,
          createdAt: true,
        },
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const lastRow = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && lastRow ? encodeCursor(lastRow.createdAt, lastRow.id) : null;

      const items = pageRows.map((msg) => ({
        id: msg.id,
        conversationId: msg.conversationId,
        senderId: msg.senderId,
        type: msg.type,
        body: msg.body,
        mediaUrl: msg.mediaUrl,
        payload: msg.payloadJson,
        createdAt: msg.createdAt.toISOString(),
      }));

      return reply.code(200).send({
        data: {
          conversationId,
          items,
          nextCursor,
          hasMore,
        },
        meta: { requestId: req.requestId },
      });
    },
  });
};

export default internalMcpRoutes;
