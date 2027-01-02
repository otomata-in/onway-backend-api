import {
  AdminAppealsListQuerySchema,
  AdminAppealsListResponseSchema,
  AdminMetricsDtoSchema,
  ApiErrorEnvelopeSchema,
  ApiTokenKindSchema,
  CATEGORY_KEY_REGEX,
  CategorySchemaDtoSchema,
  CreateListingImportBodySchema,
  DecideListingImportBodySchema,
  DecideModerationAppealRequestSchema,
  GeoPointSchema,
  GeoPolygonSchema,
  ListingImportActionResultDtoSchema,
  ListingImportBatchDtoSchema,
  ListingImportDetailDtoSchema,
  ListingImportPhotoBodySchema,
  ListingImportPhotoCompleteDtoSchema,
  ListingImportPhotoUploadDtoSchema,
  ListingImportSelectionBodySchema,
  LocalizedTextSchema,
  ModerateListingBodySchema,
  ModerateListingResponseSchema,
  ModerationAppealDtoSchema,
  ModerationQueueItemDtoSchema,
  ModerationQueueQuerySchema,
  OtpRequestBodySchema,
  OtpRequestResponseSchema,
  PaginationMetaSchema,
  PublishListingImportBodySchema,
  QuotaTierSchema,
  RevokePatTokenResponseSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  SuspendUserBodySchema,
  SuspendUserResponseSchema,
  UndoListingImportBodySchema,
  UpdateListingImportItemBodySchema,
  VerificationStatusSchema,
  VerificationTypeSchema,
  apiSuccessSchema,
  type AdminAppealsListQuery,
  type AdminAppealsListResponse,
  type AdminMetricsDto,
  type ApiErrorDetail,
  type CategorySchemaDto,
  type CreateListingImportBody,
  type DecideListingImportBody,
  type DecideModerationAppealRequest,
  type ErrorCode,
  type ListingImportActionResultDto,
  type ListingImportBatchDto,
  type ListingImportDetailDto,
  type ListingImportPhotoBody,
  type ListingImportPhotoCompleteDto,
  type ListingImportPhotoUploadDto,
  type ListingImportSelectionBody,
  type ModerateListingBody,
  type ModerateListingResponse,
  type ModerationAppealDto,
  type ModerationQueueItemDto,
  type ModerationQueueQuery,
  type OtpRequestResponse,
  type PaginationMeta,
  type PublishListingImportBody,
  type RevokePatTokenResponse,
  type SuspendUserBody,
  type SuspendUserResponse,
  type UndoListingImportBody,
  type UpdateListingImportItemBody,
} from '@sellox/contracts';
import { z } from 'zod';

// ============================================================================
// Typed `/v1/admin/*` HTTPS Client (`P3-ADM-01`, `02 §3`, `04 §2.14`, `09 §12.5`)
//
// DAG BOUNDARY INVARIANT (`tooling/eslint/boundaries.mjs` #10):
// `admin/` communicates strictly over HTTP with `api/` using `@sellox/contracts`
// schemas. Zero direct imports of `@sellox/db`, `@sellox/domain`, Prisma, or Redis.
// ============================================================================

export const DEFAULT_ADMIN_API_BASE_URL = 'http://localhost:4100';

/** On a public address nginx serves the API from the same origin. Tunnels and local runs use localhost. */
function publicSiteOrigin(): string | undefined {
  const location = globalThis.location as Location | undefined;
  return location?.protocol === 'https:' ? location.origin : undefined;
}

export const AdminLocalityPatchBodySchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  names: LocalizedTextSchema.optional(),
  district: z.string().trim().min(1).max(80).optional(),
  state: z.string().trim().min(1).max(80).optional(),
  center: GeoPointSchema.optional(),
  boundary: GeoPolygonSchema.optional(),
  defaultRadiusKm: z.number().positive().max(100).optional(),
  enabledForSelling: z.boolean().optional(),
  aliases: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
});
export type AdminLocalityPatchBody = z.infer<typeof AdminLocalityPatchBodySchema>;

export const AdminLocalityRecordDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  names: LocalizedTextSchema,
  district: z.string().min(1),
  state: z.string().min(1),
  center: GeoPointSchema,
  boundary: GeoPolygonSchema.nullable().optional(),
  defaultRadiusKm: z.number().positive(),
  enabledForSelling: z.boolean(),
  aliases: z.array(z.string().min(1)).default([]),
  activeListingsCount: z.number().int().nonnegative().optional(),
  updatedAt: z.string().datetime().optional(),
});
export type AdminLocalityRecordDto = z.infer<typeof AdminLocalityRecordDtoSchema>;

export const McpScrapingPatternSchema = z.enum([
  'GRID_SWEEPING',
  'ID_ENUMERATION',
  'QUOTA_HAMMERING',
  'HIGH_ERROR_RATE',
]);
export type McpScrapingPattern = z.infer<typeof McpScrapingPatternSchema>;

export const McpScrapingAlertDtoSchema = z.object({
  signalId: z.string().uuid(),
  signalType: z.literal(RiskSignalTypeSchema.enum.SUSPICIOUS_MCP_SCRAPING),
  riskLevel: RiskLevelSchema,
  score: z.number().int().min(0).max(100),
  pattern: McpScrapingPatternSchema,
  tokenId: z.string().uuid(),
  tokenPrefix: z.string().min(6),
  tokenKind: ApiTokenKindSchema,
  userId: z.string().uuid(),
  clientName: z.string().min(1).nullable(),
  callsLast5m: z.number().int().nonnegative(),
  callsLast24h: z.number().int().nonnegative(),
  exportRowsLast24h: z.number().int().nonnegative(),
  notFoundRatePct: z.number().min(0).max(100),
  revokedAt: z.string().datetime().nullable().default(null),
  detectedAt: z.string().datetime(),
});
export type McpScrapingAlertDto = z.infer<typeof McpScrapingAlertDtoSchema>;

export const McpTopTokenUsageDtoSchema = z.object({
  tokenId: z.string().uuid(),
  tokenPrefix: z.string().min(6),
  tokenKind: ApiTokenKindSchema,
  clientName: z.string().min(1).nullable(),
  userId: z.string().uuid(),
  quotaTier: QuotaTierSchema,
  callsLast24h: z.number().int().nonnegative(),
  exportRowsLast24h: z.number().int().nonnegative(),
  errorRatePct: z.number().min(0).max(100),
  rateLimitedCount24h: z.number().int().nonnegative().default(0),
  revokedAt: z.string().datetime().nullable().default(null),
  lastUsedAt: z.string().datetime().nullable(),
});
export type McpTopTokenUsageDto = z.infer<typeof McpTopTokenUsageDtoSchema>;

export const AdminMcpUsageDtoSchema = z.object({
  totalCalls24h: z.number().int().nonnegative(),
  totalExportRows24h: z.number().int().nonnegative(),
  rateLimitedCalls24h: z.number().int().nonnegative(),
  suspiciousAlerts: z.array(McpScrapingAlertDtoSchema),
  topTokens: z.array(McpTopTokenUsageDtoSchema),
  generatedAt: z.string().datetime(),
});
export type AdminMcpUsageDto = z.infer<typeof AdminMcpUsageDtoSchema>;

export const AdminVerificationListQuerySchema = z.object({
  status: VerificationStatusSchema.optional(),
  type: VerificationTypeSchema.optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
export type AdminVerificationListQuery = z.infer<
  typeof AdminVerificationListQuerySchema
>;

export const AdminVerificationUserDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().nullable().optional(),
  phoneMasked: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  status: z.string().optional(),
  trustScore: z.number().optional(),
  govtIdVerified: z.boolean().optional(),
  createdAt: z.string().optional(),
});
export type AdminVerificationUserDto = z.infer<
  typeof AdminVerificationUserDtoSchema
>;

export const AdminVerificationItemDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: VerificationTypeSchema,
  status: VerificationStatusSchema,
  providerRef: z.string().nullable().optional(),
  maskedTarget: z.string().nullable().optional(),
  metadata: z.record(z.unknown()).default({}),
  verifiedAt: z.string().nullable().optional(),
  rejectedReason: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  user: AdminVerificationUserDtoSchema.nullable().optional(),
});
export type AdminVerificationItemDto = z.infer<
  typeof AdminVerificationItemDtoSchema
>;

export const AdminVerificationDecisionResultSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().optional(),
  type: VerificationTypeSchema.optional(),
  status: VerificationStatusSchema,
  verifiedAt: z.string().nullable().optional(),
  rejectedReason: z.string().nullable().optional(),
  moderationActionId: z.string().uuid().optional(),
  updatedAt: z.string().optional(),
});
export type AdminVerificationDecisionResult = z.infer<
  typeof AdminVerificationDecisionResultSchema
>;

export interface AdminVerificationListResult {
  readonly items: AdminVerificationItemDto[];
  readonly total: number;
  readonly nextCursor?: string | null;
  readonly hasMore?: boolean;
}

const AdminVerificationArrayEnvelopeSchema = z.object({
  data: z.array(AdminVerificationItemDtoSchema),
  meta: z
    .object({
      total: z.number().int().nonnegative().optional(),
      nextCursor: z.string().nullable().optional(),
      hasMore: z.boolean().optional(),
    })
    .passthrough()
    .optional(),
});

const AdminVerificationObjectEnvelopeSchema = z.object({
  data: z.object({
    items: z.array(AdminVerificationItemDtoSchema),
    total: z.number().int().nonnegative().optional(),
    nextCursor: z.string().nullable().optional(),
    hasMore: z.boolean().optional(),
  }),
});

const ListingImportListEnvelopeSchema = z.object({
  data: z.array(ListingImportBatchDtoSchema),
  meta: z.object({
    nextCursor: z.string().nullable().default(null),
    hasMore: z.boolean().default(false),
  }),
});

export interface ListingImportListResult {
  readonly items: ListingImportBatchDto[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

const PaginatedQueueEnvelopeSchema = z.object({
  data: z.array(ModerationQueueItemDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1).optional(),
  }),
});

export type ModerationQueueRequestParams = Partial<ModerationQueueQuery> & {
  readonly filter?: ModerationQueueQuery['kind'];
};

export type SuspendUserRequestBody =
  | SuspendUserBody
  | {
      readonly action: SuspendUserBody['action'];
      readonly reasonCode: string;
      readonly reason?: string;
      readonly note?: string;
      readonly durationDays?: number | null;
    };

export type DecideAppealRequestBody =
  | DecideModerationAppealRequest
  | {
      readonly decision: 'UPHELD' | 'OVERTURNED';
      readonly decisionNote: string;
      readonly reasonCode?: string;
      readonly expectedVersion?: number;
    };

const SYSTEM_APPEAL_SENTINEL_UUID = '00000000-0000-4000-8000-000000000000';

function parseAppealItemLenient(rawItem: unknown): ModerationAppealDto {
  const direct = ModerationAppealDtoSchema.safeParse(rawItem);
  if (direct.success) {
    return direct.data;
  }
  // System auto-quarantine actions can have `originalModeratorId: null`;
  // validate the rest of the contract while preserving `originalModeratorId: null`.
  if (
    rawItem !== null &&
    typeof rawItem === 'object' &&
    'originalModeratorId' in rawItem &&
    (rawItem as { originalModeratorId: unknown }).originalModeratorId === null
  ) {
    const parsedWithSentinel = ModerationAppealDtoSchema.parse({
      ...(rawItem as Record<string, unknown>),
      originalModeratorId: SYSTEM_APPEAL_SENTINEL_UUID,
    });
    return {
      ...parsedWithSentinel,
      originalModeratorId: null as unknown as string,
    };
  }
  return ModerationAppealDtoSchema.parse(rawItem);
}

export interface PaginatedQueueResult {
  readonly items: ModerationQueueItemDto[];
  readonly pagination: PaginationMeta;
  readonly requestId?: string;
}

export class AdminApiHttpError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode | 'INTERNAL_ERROR';
  public readonly details: readonly ApiErrorDetail[];
  public readonly requestId: string | null;

  public constructor(params: {
    status: number;
    code: ErrorCode | 'INTERNAL_ERROR';
    message: string;
    details?: readonly ApiErrorDetail[];
    requestId?: string | null;
  }) {
    super(params.message);
    this.name = 'AdminApiHttpError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
    this.requestId = params.requestId ?? null;
  }
}

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export type AccessTokenSource =
  | string
  | (() => string | null | undefined | Promise<string | null>);

export interface AdminApiClientOptions {
  readonly baseUrl?: string;
  readonly accessToken?: AccessTokenSource;
  /** Called once per request when the API answers 401. A new token makes the client try again. */
  readonly onUnauthorized?: (rejectedToken: string) => Promise<string | null>;
  readonly fetchImpl?: FetchLike;
}

function createIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class AdminApiClient {
  private readonly baseUrl: string;
  private readonly tokenSource: AccessTokenSource | undefined;
  private readonly onUnauthorized: AdminApiClientOptions['onUnauthorized'];
  private readonly fetchImpl: FetchLike;

  public constructor(options: AdminApiClientOptions = {}) {
    const rawBase =
      options.baseUrl ??
      process.env['NEXT_PUBLIC_API_BASE_URL'] ??
      process.env['SELLOX_API_BASE_URL'] ??
      publicSiteOrigin() ??
      DEFAULT_ADMIN_API_BASE_URL;
    this.baseUrl = rawBase.replace(/\/+$/, '');
    this.tokenSource = options.accessToken;
    this.onUnauthorized = options.onUnauthorized;
    // Browsers reject `fetch` when it is called as a method of another object.
    this.fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  }

  private async resolveToken(): Promise<string | null> {
    if (!this.tokenSource) {
      return null;
    }
    if (typeof this.tokenSource === 'function') {
      return (await this.tokenSource()) ?? null;
    }
    return this.tokenSource;
  }

  private buildUrl(
    pathname: string,
    query?: Readonly<Record<string, string | number | boolean | undefined>>,
  ): string {
    const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  /** For typed endpoint groups kept in their own file, such as `dealersApi.ts`. */
  public async requestJson<T>(params: {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    path: string;
    query?: Readonly<Record<string, string | number | boolean | undefined>>;
    body?: unknown;
    idempotencyKey?: string;
    parse: (raw: unknown) => T;
  }): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const token = await this.resolveToken();

    if (params.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (params.method !== 'GET') {
      headers['Idempotency-Key'] = params.idempotencyKey ?? createIdempotencyKey();
    }

    const send = (bearer: string | null): Promise<Response> =>
      this.fetchImpl(this.buildUrl(params.path, params.query), {
        method: params.method,
        headers: bearer
          ? { ...headers, Authorization: `Bearer ${bearer}` }
          : headers,
        cache: 'no-store',
        ...(params.body !== undefined
          ? { body: JSON.stringify(params.body) }
          : {}),
      });

    let response = await send(token);
    if (response.status === 401 && token && this.onUnauthorized) {
      const renewed = await this.onUnauthorized(token);
      if (renewed) {
        response = await send(renewed);
      }
    }

    const rawText = await response.text();
    let parsedJson: unknown = null;
    if (rawText.trim().length > 0) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        throw new AdminApiHttpError({
          status: response.status,
          code: 'INTERNAL_ERROR',
          message: `Malformed JSON response from ${params.method} ${params.path}`,
        });
      }
    }

    if (!response.ok) {
      const parsedErr = ApiErrorEnvelopeSchema.safeParse(parsedJson);
      if (parsedErr.success) {
        throw new AdminApiHttpError({
          status: response.status,
          code: parsedErr.data.error.code,
          message: parsedErr.data.error.message,
          details: parsedErr.data.error.details ?? [],
          requestId: parsedErr.data.error.requestId,
        });
      }
      throw new AdminApiHttpError({
        status: response.status,
        code:
          response.status === 401
            ? 'UNAUTHORIZED'
            : response.status === 403
              ? 'FORBIDDEN'
              : response.status === 404
                ? 'NOT_FOUND'
                : 'INTERNAL_ERROR',
        message: `Admin API request failed with HTTP ${response.status}`,
      });
    }

    return params.parse(parsedJson);
  }

  public async getMetrics(): Promise<AdminMetricsDto> {
    const envelopeSchema = apiSuccessSchema(AdminMetricsDtoSchema);
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/metrics',
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async getModerationQueue(
    query: ModerationQueueRequestParams = {},
  ): Promise<PaginatedQueueResult> {
    const normalizedQuery: Partial<ModerationQueueQuery> = {
      ...query,
      ...(query.kind === undefined && query.filter !== undefined
        ? { kind: query.filter }
        : {}),
    };
    const validatedQuery = ModerationQueueQuerySchema.parse(normalizedQuery);
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/moderation/queue',
      query: {
        kind: validatedQuery.kind,
        mode: validatedQuery.mode,
        limit: validatedQuery.limit,
        cursor: validatedQuery.cursor,
      },
      parse: (raw) => {
        const parsed = PaginatedQueueEnvelopeSchema.parse(raw);
        const { requestId, ...pagination } = parsed.meta;
        return {
          items: parsed.data,
          pagination,
          ...(requestId !== undefined ? { requestId } : {}),
        };
      },
    });
  }

  public async moderateListing(
    listingId: string,
    body: ModerateListingBody,
    idempotencyKey?: string,
  ): Promise<ModerateListingResponse> {
    const id = z.string().uuid().parse(listingId);
    const validatedBody = ModerateListingBodySchema.parse(body);
    const envelopeSchema = apiSuccessSchema(ModerateListingResponseSchema);
    return this.requestJson({
      method: 'POST',
      path: `/v1/admin/listings/${id}/moderate`,
      body: validatedBody,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async suspendUser(
    userId: string,
    body: SuspendUserRequestBody,
    idempotencyKey?: string,
  ): Promise<SuspendUserResponse> {
    const id = z.string().uuid().parse(userId);
    const resolvedReason =
      'reason' in body &&
      typeof body.reason === 'string' &&
      body.reason.trim().length >= 3
        ? body.reason.trim()
        : 'note' in body &&
            typeof body.note === 'string' &&
            body.note.trim().length >= 3
          ? body.note.trim()
          : body.reasonCode && body.reasonCode.trim().length >= 3
            ? body.reasonCode.trim()
            : 'Trust & safety enforcement action';
    const validatedBody = SuspendUserBodySchema.parse({
      action: body.action,
      reason: resolvedReason,
      ...(body.reasonCode !== undefined ? { reasonCode: body.reasonCode } : {}),
      ...(body.durationDays !== undefined
        ? { durationDays: body.durationDays }
        : {}),
    });
    const envelopeSchema = apiSuccessSchema(SuspendUserResponseSchema);
    return this.requestJson({
      method: 'POST',
      path: `/v1/admin/users/${id}/suspend`,
      body: validatedBody,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async getAppeals(
    query: Partial<AdminAppealsListQuery> = {},
  ): Promise<AdminAppealsListResponse> {
    const validatedQuery = AdminAppealsListQuerySchema.parse(query);
    const envelopeSchema = apiSuccessSchema(AdminAppealsListResponseSchema);
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/appeals',
      query: {
        status: validatedQuery.status,
        targetType: validatedQuery.targetType,
        excludeModeratorId: validatedQuery.excludeModeratorId,
        limit: validatedQuery.limit,
        cursor: validatedQuery.cursor,
      },
      parse: (raw) => {
        const wrapped = envelopeSchema.safeParse(raw);
        if (wrapped.success) {
          return wrapped.data.data;
        }
        const unwrapped = AdminAppealsListResponseSchema.safeParse(raw);
        if (unwrapped.success) {
          return unwrapped.data;
        }
        const container =
          raw !== null &&
          typeof raw === 'object' &&
          'data' in raw &&
          (raw as { data: unknown }).data !== null &&
          typeof (raw as { data: unknown }).data === 'object'
            ? (raw as { data: Record<string, unknown> }).data
            : (raw as Record<string, unknown>);
        const rawItems = Array.isArray(container['items'])
          ? container['items']
          : [];
        const pagination = PaginationMetaSchema.parse(container['pagination']);
        return {
          items: rawItems.map((item) => parseAppealItemLenient(item)),
          pagination,
        };
      },
    });
  }

  public async decideAppeal(
    appealId: string,
    body: DecideAppealRequestBody,
    idempotencyKey?: string,
  ): Promise<ModerationAppealDto> {
    const id = z.string().uuid().parse(appealId);
    const normalizedDecision =
      body.decision === 'UPHELD'
        ? 'REJECT_UPHOLD'
        : body.decision === 'OVERTURNED'
          ? 'APPROVE_OVERTURN'
          : body.decision;
    const normalizedReasonCode =
      body.reasonCode && body.reasonCode.trim().length >= 2
        ? body.reasonCode.trim()
        : normalizedDecision === 'APPROVE_OVERTURN'
          ? 'APPEAL_OVERTURNED'
          : 'APPEAL_UPHELD';
    const validatedBody = DecideModerationAppealRequestSchema.parse({
      decision: normalizedDecision,
      reasonCode: normalizedReasonCode,
      ...(body.decisionNote !== undefined && body.decisionNote.trim().length > 0
        ? { decisionNote: body.decisionNote.trim() }
        : {}),
      ...(body.expectedVersion !== undefined
        ? { expectedVersion: body.expectedVersion }
        : {}),
    });
    const envelopeSchema = apiSuccessSchema(ModerationAppealDtoSchema);
    return this.requestJson({
      method: 'POST',
      path: `/v1/admin/appeals/${id}/decide`,
      body: validatedBody,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => {
        const wrapped = envelopeSchema.safeParse(raw);
        if (wrapped.success) {
          return wrapped.data.data;
        }
        const payload =
          raw !== null && typeof raw === 'object' && 'data' in raw
            ? (raw as { data: unknown }).data
            : raw;
        return parseAppealItemLenient(payload);
      },
    });
  }

  public async requestSignInCode(phone: string): Promise<OtpRequestResponse> {
    return this.requestJson({
      method: 'POST',
      path: '/v1/auth/otp/request',
      body: OtpRequestBodySchema.parse({ phone }),
      parse: (raw) => apiSuccessSchema(OtpRequestResponseSchema).parse(raw).data,
    });
  }

  public async updateLocality(
    localityId: string,
    body: AdminLocalityPatchBody,
    idempotencyKey?: string,
  ): Promise<AdminLocalityRecordDto> {
    const id = z.string().uuid().parse(localityId);
    const validatedBody = AdminLocalityPatchBodySchema.parse(body);
    const envelopeSchema = apiSuccessSchema(AdminLocalityRecordDtoSchema);
    return this.requestJson({
      method: 'PATCH',
      path: `/v1/admin/localities/${id}`,
      body: validatedBody,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async getCategorySchema(
    categoryKey: string,
  ): Promise<CategorySchemaDto> {
    const key = z.string().regex(CATEGORY_KEY_REGEX).parse(categoryKey);
    const envelopeSchema = apiSuccessSchema(CategorySchemaDtoSchema);
    return this.requestJson({
      method: 'GET',
      path: `/v1/categories/${encodeURIComponent(key)}/schema`,
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async updateCategorySchema(
    categoryKey: string,
    schema: CategorySchemaDto,
    idempotencyKey?: string,
  ): Promise<CategorySchemaDto> {
    const key = z.string().regex(CATEGORY_KEY_REGEX).parse(categoryKey);
    const validatedSchema = CategorySchemaDtoSchema.parse(schema);
    if (validatedSchema.categoryKey !== key) {
      throw new Error(
        `Category key mismatch: path key '${key}' !== payload categoryKey '${validatedSchema.categoryKey}'`,
      );
    }
    const envelopeSchema = apiSuccessSchema(CategorySchemaDtoSchema);
    return this.requestJson({
      method: 'PATCH',
      path: `/v1/admin/categories/${encodeURIComponent(key)}/schema`,
      body: validatedSchema,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async getMcpUsage(): Promise<AdminMcpUsageDto> {
    const envelopeSchema = apiSuccessSchema(AdminMcpUsageDtoSchema);
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/mcp-usage',
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async revokeApiToken(
    tokenId: string,
    idempotencyKey?: string,
  ): Promise<RevokePatTokenResponse> {
    const id = z.string().uuid().parse(tokenId);
    const envelopeSchema = apiSuccessSchema(RevokePatTokenResponseSchema);
    return this.requestJson({
      method: 'DELETE',
      path: `/v1/admin/api-tokens/${id}`,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async listVerifications(
    query: AdminVerificationListQuery = {},
  ): Promise<AdminVerificationListResult> {
    const validatedQuery = AdminVerificationListQuerySchema.parse(query);
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/verifications',
      query: {
        status: validatedQuery.status,
        type: validatedQuery.type,
        limit: validatedQuery.limit,
      },
      parse: (raw) => {
        const asArrayEnvelope =
          AdminVerificationArrayEnvelopeSchema.safeParse(raw);
        if (asArrayEnvelope.success) {
          const items = asArrayEnvelope.data.data;
          const meta = asArrayEnvelope.data.meta;
          return {
            items,
            total: meta?.total ?? items.length,
            ...(meta?.nextCursor !== undefined
              ? { nextCursor: meta.nextCursor }
              : {}),
            ...(meta?.hasMore !== undefined ? { hasMore: meta.hasMore } : {}),
          };
        }

        const asObjectEnvelope =
          AdminVerificationObjectEnvelopeSchema.safeParse(raw);
        if (asObjectEnvelope.success) {
          const payload = asObjectEnvelope.data.data;
          return {
            items: payload.items,
            total: payload.total ?? payload.items.length,
            ...(payload.nextCursor !== undefined
              ? { nextCursor: payload.nextCursor }
              : {}),
            ...(payload.hasMore !== undefined
              ? { hasMore: payload.hasMore }
              : {}),
          };
        }

        const directItems = z
          .object({
            items: z.array(AdminVerificationItemDtoSchema),
            total: z.number().int().nonnegative().optional(),
            nextCursor: z.string().nullable().optional(),
            hasMore: z.boolean().optional(),
          })
          .parse(raw);

        return {
          items: directItems.items,
          total: directItems.total ?? directItems.items.length,
          ...(directItems.nextCursor !== undefined
            ? { nextCursor: directItems.nextCursor }
            : {}),
          ...(directItems.hasMore !== undefined
            ? { hasMore: directItems.hasMore }
            : {}),
        };
      },
    });
  }

  public async approveVerification(
    id: string,
    note?: string,
    idempotencyKey?: string,
  ): Promise<AdminVerificationDecisionResult> {
    const verificationId = z.string().uuid().parse(id);
    const trimmedNote = note?.trim();
    const body =
      trimmedNote && trimmedNote.length > 0 ? { note: trimmedNote } : {};
    const envelopeSchema = apiSuccessSchema(
      AdminVerificationDecisionResultSchema,
    );
    return this.requestJson({
      method: 'POST',
      path: `/v1/admin/verifications/${verificationId}/approve`,
      body,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => {
        const wrapped = envelopeSchema.safeParse(raw);
        if (wrapped.success) {
          return wrapped.data.data;
        }
        return AdminVerificationDecisionResultSchema.parse(raw);
      },
    });
  }

  public async rejectVerification(
    id: string,
    reason: string,
    idempotencyKey?: string,
  ): Promise<AdminVerificationDecisionResult> {
    const verificationId = z.string().uuid().parse(id);
    const validatedReason = z.string().trim().min(1).max(500).parse(reason);
    const envelopeSchema = apiSuccessSchema(
      AdminVerificationDecisionResultSchema,
    );
    return this.requestJson({
      method: 'POST',
      path: `/v1/admin/verifications/${verificationId}/reject`,
      body: { reason: validatedReason },
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
      parse: (raw) => {
        const wrapped = envelopeSchema.safeParse(raw);
        if (wrapped.success) {
          return wrapped.data.data;
        }
        return AdminVerificationDecisionResultSchema.parse(raw);
      },
    });
  }

  // Listing Import Portal (`/v1/admin/imports*`, docs/16_LISTING_IMPORT_PORTAL.md)

  private listingImportPath(batchId: string, suffix = ''): string {
    return `/v1/admin/imports/${z.string().uuid().parse(batchId)}${suffix}`;
  }

  private async postListingImportAction(
    batchId: string,
    action: 'decide' | 'apply' | 'publish' | 'undo' | 'reopen',
    body: unknown,
  ): Promise<ListingImportActionResultDto> {
    const envelopeSchema = apiSuccessSchema(ListingImportActionResultDtoSchema);
    return this.requestJson({
      method: 'POST',
      path: this.listingImportPath(batchId, `/${action}`),
      body,
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async listListingImports(
    query: { readonly limit?: number; readonly cursor?: string } = {},
  ): Promise<ListingImportListResult> {
    return this.requestJson({
      method: 'GET',
      path: '/v1/admin/imports',
      query: { limit: query.limit, cursor: query.cursor },
      parse: (raw) => {
        const { data, meta } = ListingImportListEnvelopeSchema.parse(raw);
        return {
          items: data,
          nextCursor: meta.nextCursor,
          hasMore: meta.hasMore,
        };
      },
    });
  }

  public async createListingImport(
    body: CreateListingImportBody,
  ): Promise<ListingImportDetailDto> {
    const envelopeSchema = apiSuccessSchema(ListingImportDetailDtoSchema);
    return this.requestJson({
      method: 'POST',
      path: '/v1/admin/imports',
      body: CreateListingImportBodySchema.parse(body),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async getListingImport(
    batchId: string,
  ): Promise<ListingImportDetailDto> {
    const envelopeSchema = apiSuccessSchema(ListingImportDetailDtoSchema);
    return this.requestJson({
      method: 'GET',
      path: this.listingImportPath(batchId),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async updateListingImportItem(
    batchId: string,
    itemId: string,
    body: UpdateListingImportItemBody,
  ): Promise<ListingImportDetailDto> {
    const id = z.string().uuid().parse(itemId);
    const envelopeSchema = apiSuccessSchema(ListingImportDetailDtoSchema);
    return this.requestJson({
      method: 'PATCH',
      path: this.listingImportPath(batchId, `/items/${id}`),
      body: UpdateListingImportItemBodySchema.parse(body),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async revalidateListingImport(
    batchId: string,
  ): Promise<ListingImportDetailDto> {
    const envelopeSchema = apiSuccessSchema(ListingImportDetailDtoSchema);
    return this.requestJson({
      method: 'POST',
      path: this.listingImportPath(batchId, '/revalidate'),
      body: {},
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async decideListingImport(
    batchId: string,
    body: DecideListingImportBody,
  ): Promise<ListingImportActionResultDto> {
    return this.postListingImportAction(
      batchId,
      'decide',
      DecideListingImportBodySchema.parse(body),
    );
  }

  public async applyListingImport(
    batchId: string,
    body: ListingImportSelectionBody = {},
  ): Promise<ListingImportActionResultDto> {
    return this.postListingImportAction(
      batchId,
      'apply',
      ListingImportSelectionBodySchema.parse(body),
    );
  }

  public async publishListingImport(
    batchId: string,
    body: PublishListingImportBody,
  ): Promise<ListingImportActionResultDto> {
    return this.postListingImportAction(
      batchId,
      'publish',
      PublishListingImportBodySchema.parse(body),
    );
  }

  public async undoListingImport(
    batchId: string,
    body: UndoListingImportBody,
  ): Promise<ListingImportActionResultDto> {
    return this.postListingImportAction(
      batchId,
      'undo',
      UndoListingImportBodySchema.parse(body),
    );
  }

  public async reopenListingImport(
    batchId: string,
    body: ListingImportSelectionBody = {},
  ): Promise<ListingImportActionResultDto> {
    return this.postListingImportAction(
      batchId,
      'reopen',
      ListingImportSelectionBodySchema.parse(body),
    );
  }

  public async requestListingImportPhoto(
    batchId: string,
    itemId: string,
    body: ListingImportPhotoBody,
  ): Promise<ListingImportPhotoUploadDto> {
    const id = z.string().uuid().parse(itemId);
    const envelopeSchema = apiSuccessSchema(ListingImportPhotoUploadDtoSchema);
    return this.requestJson({
      method: 'POST',
      path: this.listingImportPath(batchId, `/items/${id}/photos`),
      body: ListingImportPhotoBodySchema.parse(body),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async completeListingImportPhoto(
    batchId: string,
    itemId: string,
    mediaId: string,
  ): Promise<ListingImportPhotoCompleteDto> {
    const id = z.string().uuid().parse(itemId);
    const media = z.string().uuid().parse(mediaId);
    const envelopeSchema = apiSuccessSchema(
      ListingImportPhotoCompleteDtoSchema,
    );
    return this.requestJson({
      method: 'POST',
      path: this.listingImportPath(
        batchId,
        `/items/${id}/photos/${media}/complete`,
      ),
      body: {},
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }
}

export function createAdminApiClient(
  options: AdminApiClientOptions = {},
): AdminApiClient {
  return new AdminApiClient(options);
}
