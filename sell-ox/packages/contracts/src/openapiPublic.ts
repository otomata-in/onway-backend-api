import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);

import {
  CreatePartnerBookingRequestSchema,
  CreatePublicApiKeyRequestSchema,
  CreateReservationHoldRequestSchema,
  CreatedPublicApiKeyResponseSchema,
  InspectionVerdictSchema,
  ListingCardSpecDtoSchema,
  ListingMediaDtoSchema,
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  MediaVariantsSchema,
  ModeSummaryDtoSchema,
  ModesQuerySchema,
  PartnerBookingDtoSchema,
  PartnerBookingStatusSchema,
  PartnerInspectionReportSummaryDtoSchema,
  PartnerQuoteDtoSchema,
  PartnerQuoteRequestSchema,
  PartnerQuotesResponseSchema,
  PartnerServiceLocationSchema,
  PartnerSlaStatusSchema,
  PartnerSlaSummaryDtoSchema,
  PartnerTypeSchema,
  PartnerWebhookAckResponseSchema,
  PartnerWebhookEventDtoSchema,
  PartnerWebhookEventTypeSchema,
  PaymentProviderSchema,
  PublicApiKeyDtoSchema,
  PublicApiKeyStatusSchema,
  PublicApiScopeSchema,
  PublicApiTierLimitsDtoSchema,
  PublicApiTierSchema,
  PublicListingDtoSchema,
  PublicListingIdParamSchema,
  PublicListingRiskSignalDtoSchema,
  PublicListingSellerDtoSchema,
  PublicListingsQuerySchema,
  PublicListingsResponseSchema,
  RefundReservationRequestSchema,
  ReleaseReservationRequestSchema,
  ReservationHoldDtoSchema,
  ReservationHoldStatusSchema,
  ReservationRefundReasonSchema,
} from './dto/index.js';
import {
  ItemConditionSchema,
  ListingStatusSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  MediaStatusSchema,
  ModeKeySchema,
  PriceVerdictSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  SortOrderSchema,
  VerificationTypeSchema,
} from './enums.js';
import {
  FairPriceBandSchema,
  GeoPointSchema,
  GeoPolygonSchema,
  LocalizedTextSchema,
  PaginationMetaSchema,
  PriceDisplaySchema,
  PricePerUnitDisplaySchema,
  ResponseMetaSchema,
  createSuccessEnvelopeSchema,
} from './envelopes.js';
import {
  ApiErrorBodySchema,
  ApiErrorDetailSchema,
  ApiErrorEnvelopeSchema,
  ErrorCodeSchema,
} from './errors.js';
import { canonicalSortJson, type SellOxOpenApiDocument } from './openapi.js';

export const PUBLIC_OPENAPI_SPEC_VERSION = '1.0.0';

function jsonResponse(description: string, schema: z.ZodTypeAny) {
  return {
    description,
    content: {
      'application/json': {
        schema,
      },
    },
  };
}

function errorResponses(codes: readonly number[]) {
  const map: Record<string, ReturnType<typeof jsonResponse>> = {};
  for (const code of codes) {
    map[String(code)] = jsonResponse(
      `Canonical Sell-Ox error envelope (HTTP ${code})`,
      ApiErrorEnvelopeSchema,
    );
  }
  return map;
}

/**
 * Registers a schema into the Public Developer OpenAPIRegistry.
 * For Phase 4-exclusive schemas (`attachInPlace = true`), attaches refId metadata
 * so nested references emit clean `$ref` links without mutating Phase 0/1 shared
 * schemas in ways that could diverge from `openapi.ts`.
 */
function registerPublicSchema<T extends z.ZodTypeAny>(
  registry: OpenAPIRegistry,
  refId: string,
  schema: T,
  attachInPlace = true,
): T {
  const tagged = registry.register(refId, schema);
  if (attachInPlace) {
    (schema._def as unknown as Record<string, unknown>).openapi = (
      tagged._def as unknown as Record<string, unknown>
    ).openapi;
  }
  return tagged;
}

export function createSellOxPublicOpenApiRegistry(): OpenAPIRegistry {
  const registry = new OpenAPIRegistry();

  // Security Schemes
  registry.registerComponent('securitySchemes', 'publicApiKey', {
    type: 'apiKey',
    in: 'header',
    name: 'X-SellOx-Api-Key',
    description:
      'Tiered third-party developer API key (`sx_pub_test_*` for SANDBOX or `sx_pub_live_*` for STARTER/PARTNER).',
  });

  registry.registerComponent('securitySchemes', 'partnerWebhookSignature', {
    type: 'apiKey',
    in: 'header',
    name: 'X-SellOx-Partner-Signature',
    description:
      'HMAC-SHA256 hex signature computed over the raw UTF-8 JSON request body using the partner webhook secret.',
  });

  // Shared Primitives (registered with identical canonical refIds as `openapi.ts`)
  registerPublicSchema(registry, 'ModeKey', ModeKeySchema);
  registerPublicSchema(registry, 'ListingType', ListingTypeSchema);
  registerPublicSchema(registry, 'ListingStatus', ListingStatusSchema);
  registerPublicSchema(registry, 'ItemCondition', ItemConditionSchema);
  registerPublicSchema(registry, 'LocationPrecision', LocationPrecisionSchema);
  registerPublicSchema(registry, 'MediaStatus', MediaStatusSchema);
  registerPublicSchema(registry, 'PriceVerdict', PriceVerdictSchema);
  registerPublicSchema(registry, 'SortOrder', SortOrderSchema);
  registerPublicSchema(registry, 'VerificationType', VerificationTypeSchema);
  registerPublicSchema(registry, 'RiskLevel', RiskLevelSchema);
  registerPublicSchema(registry, 'RiskSignalType', RiskSignalTypeSchema);
  registerPublicSchema(registry, 'ErrorCode', ErrorCodeSchema);

  registerPublicSchema(registry, 'LocalizedText', LocalizedTextSchema);
  registerPublicSchema(registry, 'GeoPoint', GeoPointSchema);
  registerPublicSchema(registry, 'GeoPolygon', GeoPolygonSchema);
  registerPublicSchema(registry, 'PricePerUnitDisplay', PricePerUnitDisplaySchema);
  registerPublicSchema(registry, 'PriceDisplay', PriceDisplaySchema);
  registerPublicSchema(registry, 'FairPriceBand', FairPriceBandSchema);
  registerPublicSchema(registry, 'PaginationMeta', PaginationMetaSchema);
  registerPublicSchema(registry, 'ResponseMeta', ResponseMetaSchema);
  registerPublicSchema(registry, 'ApiErrorDetail', ApiErrorDetailSchema);
  registerPublicSchema(registry, 'ApiErrorBody', ApiErrorBodySchema);
  registerPublicSchema(registry, 'ApiErrorEnvelope', ApiErrorEnvelopeSchema);

  registerPublicSchema(registry, 'MediaVariants', MediaVariantsSchema);
  registerPublicSchema(registry, 'ListingMediaDto', ListingMediaDtoSchema);
  registerPublicSchema(registry, 'ListingCardSpecDto', ListingCardSpecDtoSchema);
  registerPublicSchema(registry, 'ModeSummaryDto', ModeSummaryDtoSchema);
  registerPublicSchema(registry, 'LocalityDto', LocalityDtoSchema);

  // Phase 4 Public API Key & Redacted Listing Schemas
  registerPublicSchema(registry, 'PublicApiTier', PublicApiTierSchema);
  registerPublicSchema(
    registry,
    'PublicApiTierLimitsDto',
    PublicApiTierLimitsDtoSchema,
  );
  registerPublicSchema(registry, 'PublicApiScope', PublicApiScopeSchema);
  registerPublicSchema(registry, 'PublicApiKeyStatus', PublicApiKeyStatusSchema);
  registerPublicSchema(
    registry,
    'CreatePublicApiKeyRequest',
    CreatePublicApiKeyRequestSchema,
  );
  registerPublicSchema(registry, 'PublicApiKeyDto', PublicApiKeyDtoSchema);
  registerPublicSchema(
    registry,
    'CreatedPublicApiKeyResponse',
    CreatedPublicApiKeyResponseSchema,
  );
  registerPublicSchema(
    registry,
    'PublicListingSellerDto',
    PublicListingSellerDtoSchema,
  );
  registerPublicSchema(
    registry,
    'PublicListingRiskSignalDto',
    PublicListingRiskSignalDtoSchema,
  );
  registerPublicSchema(registry, 'PublicListingDto', PublicListingDtoSchema);
  registerPublicSchema(
    registry,
    'PublicListingsResponse',
    PublicListingsResponseSchema,
  );

  // Phase 4 Partner Quotes, Bookings & Webhooks Schemas
  registerPublicSchema(registry, 'PartnerType', PartnerTypeSchema);
  registerPublicSchema(
    registry,
    'PartnerBookingStatus',
    PartnerBookingStatusSchema,
  );
  registerPublicSchema(registry, 'PartnerSlaStatus', PartnerSlaStatusSchema);
  registerPublicSchema(registry, 'InspectionVerdict', InspectionVerdictSchema);
  registerPublicSchema(
    registry,
    'PartnerWebhookEventType',
    PartnerWebhookEventTypeSchema,
  );
  registerPublicSchema(
    registry,
    'PartnerServiceLocation',
    PartnerServiceLocationSchema,
  );
  registerPublicSchema(
    registry,
    'PartnerSlaSummaryDto',
    PartnerSlaSummaryDtoSchema,
  );
  registerPublicSchema(
    registry,
    'PartnerInspectionReportSummaryDto',
    PartnerInspectionReportSummaryDtoSchema,
  );
  registerPublicSchema(
    registry,
    'PartnerQuoteRequest',
    PartnerQuoteRequestSchema,
  );
  registerPublicSchema(registry, 'PartnerQuoteDto', PartnerQuoteDtoSchema);
  registerPublicSchema(
    registry,
    'PartnerQuotesResponse',
    PartnerQuotesResponseSchema,
  );
  registerPublicSchema(
    registry,
    'CreatePartnerBookingRequest',
    CreatePartnerBookingRequestSchema,
  );
  registerPublicSchema(registry, 'PartnerBookingDto', PartnerBookingDtoSchema);
  registerPublicSchema(
    registry,
    'PartnerWebhookEventDto',
    PartnerWebhookEventDtoSchema,
  );
  registerPublicSchema(
    registry,
    'PartnerWebhookAckResponse',
    PartnerWebhookAckResponseSchema,
  );

  // Phase 4 Protected Reservation / Token Hold Schemas (Compliance-Gated)
  registerPublicSchema(registry, 'PaymentProvider', PaymentProviderSchema);
  registerPublicSchema(
    registry,
    'ReservationHoldStatus',
    ReservationHoldStatusSchema,
  );
  registerPublicSchema(
    registry,
    'ReservationRefundReason',
    ReservationRefundReasonSchema,
  );
  registerPublicSchema(
    registry,
    'CreateReservationHoldRequest',
    CreateReservationHoldRequestSchema,
  );
  registerPublicSchema(
    registry,
    'ReservationHoldDto',
    ReservationHoldDtoSchema,
  );
  registerPublicSchema(
    registry,
    'ReleaseReservationRequest',
    ReleaseReservationRequestSchema,
  );
  registerPublicSchema(
    registry,
    'RefundReservationRequest',
    RefundReservationRequestSchema,
  );

  // ==========================================================================
  // Public Developer REST API Endpoints (`/public/v1/*`)
  // ==========================================================================

  registry.registerPath({
    method: 'get',
    path: '/public/v1/listings',
    operationId: 'listPublicListings',
    tags: ['Public Listings'],
    security: [{ publicApiKey: [] }],
    summary:
      'Search and paginate active public listings with strict PII & approximate-location redaction',
    request: {
      query: PublicListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated redacted public listings',
        createSuccessEnvelopeSchema(PublicListingsResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/public/v1/listings/{id}',
    operationId: 'getPublicListing',
    tags: ['Public Listings'],
    security: [{ publicApiKey: [] }],
    summary:
      'Fetch a single redacted public listing by UUID or SX-* publicCode (MCP redaction parity)',
    request: {
      params: PublicListingIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Redacted public listing detail',
        createSuccessEnvelopeSchema(PublicListingDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/public/v1/modes',
    operationId: 'listPublicModes',
    tags: ['Public Catalog'],
    security: [{ publicApiKey: [] }],
    summary: 'List enabled Sell-Ox marketplace modes and default search radii',
    request: {
      query: ModesQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Enabled marketplace modes',
        createSuccessEnvelopeSchema(z.array(ModeSummaryDtoSchema)),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/public/v1/localities',
    operationId: 'listPublicLocalities',
    tags: ['Public Catalog'],
    security: [{ publicApiKey: [] }],
    summary:
      'Search Kerala & South India gazetteer localities by query, district, or coordinates',
    request: {
      query: LocalitySearchQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Matching localities',
        createSuccessEnvelopeSchema(z.array(LocalityDtoSchema)),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/public/v1/partners/quotes',
    operationId: 'requestPublicPartnerQuotes',
    tags: ['Partner Integrations'],
    security: [{ publicApiKey: [] }],
    summary:
      'Request instant movers, vehicle inspection, or property legal check quotes for a listing',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: PartnerQuoteRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Partner service quotes with SLA commitments',
        createSuccessEnvelopeSchema(PartnerQuotesResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/public/v1/partners/webhooks',
    operationId: 'receivePublicPartnerWebhook',
    tags: ['Partner Integrations'],
    security: [{ partnerWebhookSignature: [] }],
    summary:
      'Inbound HMAC-verified partner booking lifecycle, SLA status, and inspection report webhook',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: PartnerWebhookEventDtoSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Idempotent webhook receipt acknowledgement',
        createSuccessEnvelopeSchema(PartnerWebhookAckResponseSchema),
      ),
      ...errorResponses([400, 401, 409, 422, 429]),
    },
  });

  return registry;
}

/**
 * Generates the canonical, recursively key-sorted OpenAPI 3.1.0 specification
 * for the Sell-Ox Public Developer & Partner REST API (`openapi_public.json`).
 */
export function buildPublicOpenApiDocument(): SellOxOpenApiDocument {
  const registry = createSellOxPublicOpenApiRegistry();
  const generator = new OpenApiGeneratorV31(registry.definitions);

  const rawDoc = generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Sell-Ox Public Developer & Partner REST API',
      version: PUBLIC_OPENAPI_SPEC_VERSION,
      description:
        'Versioned OpenAPI 3.1 specification for third-party developers, logistics movers, and vehicle/property inspection partners (`/public/v1/*`). Enforces strict PII and approximate-location redaction in parity with MCP.',
      contact: {
        name: 'Sell-Ox Platform & Partner Engineering',
        url: 'https://onwaymarket.in/developers',
      },
    },
    servers: [
      {
        url: 'http://localhost:4100',
        description: 'Local development API',
      },
      {
        url: 'https://api.onwaymarket.in',
        description: 'Staging API (Sandbox & Partner testing)',
      },
      {
        url: 'https://api.onwaymarket.in',
        description: 'Production Public API',
      },
    ],
    tags: [
      {
        name: 'Public Listings',
        description:
          'Read-only public listing search and detail with MCP-grade PII & approximate-location redaction',
      },
      {
        name: 'Public Catalog',
        description:
          'Marketplace modes and Kerala / South India locality gazetteer lookup',
      },
      {
        name: 'Partner Integrations',
        description:
          'Movers, vehicle inspection, and property legal-check quotes and signed webhooks',
      },
    ],
  });

  return canonicalSortJson(rawDoc) as unknown as SellOxOpenApiDocument;
}

export function serializePublicOpenApiDocument(): string {
  return `${JSON.stringify(buildPublicOpenApiDocument(), null, 2)}\n`;
}

export function getPublicOpenApiOutputPath(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url));
  return resolve(thisDir, '../openapi_public.json');
}

function isCliMain(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return resolve(entry) === fileURLToPath(import.meta.url);
}

if (isCliMain() && process.argv.includes('--write')) {
  const outputPath = getPublicOpenApiOutputPath();
  writeFileSync(outputPath, serializePublicOpenApiDocument(), 'utf8');
}
