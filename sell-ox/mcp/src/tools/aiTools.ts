/**
 * AI & Marketplace Assistant MCP Tools — Full In-App AI Parity:
 *   - `ai_draft_listing`
 *   - `get_ai_draft_status`
 *   - `ask_ai` (global marketplace Q&A + listing-scoped Q&A)
 *   - `find_safe_meet_spots`
 *   - `get_listing_price_insight`
 *   - `search_localities`
 */

import { z } from 'zod';
import type { Language } from '@sellox/contracts/core';
import { clampMcpLimit } from '../redact/dtoRedactor.js';
import { wrapUntrustedContent } from '../redact/sanitizer.js';
import {
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import {
  type McpToolRuntimeDeps,
  executeAuditedTool,
  formatInrParts,
  toSafeMcpListingCard,
} from './registry.js';

export const DEFAULT_AI_API_TIMEOUT_MS = 10_000 as const;

export interface AiToolsRuntimeDeps extends McpToolRuntimeDeps {
  readonly apiBaseUrl: string;
  readonly internalToken?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

interface ApiFetchResult<T = unknown> {
  readonly ok: boolean;
  readonly status: number;
  readonly data: T | null;
  readonly meta?: Record<string, unknown>;
  readonly errorCode?: string;
  readonly errorMessage?: string;
}

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://127.0.0.1:4100';
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

async function fetchSelloxApi<T = unknown>(
  deps: AiToolsRuntimeDeps,
  params: {
    readonly method: 'GET' | 'POST';
    readonly path: string;
    readonly query?: Record<string, string | number | boolean | undefined>;
    readonly body?: Record<string, unknown>;
    readonly lang?: Language;
    readonly actorUserId?: string | null;
    readonly requestId?: string;
  },
): Promise<ApiFetchResult<T>> {
  const baseUrl = normalizeBaseUrl(deps.apiBaseUrl);
  const cleanPath = params.path.startsWith('/') ? params.path : `/${params.path}`;
  const url = new URL(`${baseUrl}${cleanPath}`);

  if (params.query) {
    for (const [key, val] of Object.entries(params.query)) {
      if (val !== undefined && val !== '') {
        url.searchParams.set(key, String(val));
      }
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': params.lang ?? 'en',
  };
  if (params.requestId) {
    headers['X-Request-Id'] = params.requestId;
  }
  if (deps.internalToken) {
    headers['X-Internal-Mcp-Token'] = deps.internalToken;
  }
  if (params.actorUserId) {
    headers['X-Actor-User-Id'] = params.actorUserId;
  }
  if (params.method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }

  const fetchFn = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_AI_API_TIMEOUT_MS;

  try {
    const res = await fetchFn(url.toString(), {
      method: params.method,
      headers,
      body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText.length > 0) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const errObj =
        parsed && typeof parsed.error === 'object' && parsed.error !== null
          ? (parsed.error as Record<string, unknown>)
          : undefined;
      return {
        ok: false,
        status: res.status,
        data: null,
        errorCode: typeof errObj?.code === 'string' ? errObj.code : 'UPSTREAM_ERROR',
        errorMessage:
          typeof errObj?.message === 'string'
            ? errObj.message
            : `API returned HTTP ${res.status}`,
      };
    }

    const data =
      parsed && 'data' in parsed && parsed.data !== undefined
        ? (parsed.data as T)
        : ((parsed ?? null) as T | null);
    const meta =
      parsed && typeof parsed.meta === 'object' && parsed.meta !== null
        ? (parsed.meta as Record<string, unknown>)
        : undefined;

    return { ok: true, status: res.status, data, meta };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      errorCode: 'UPSTREAM_UNAVAILABLE',
      errorMessage: err instanceof Error ? err.message : 'Failed to reach Sell-Ox API',
    };
  }
}

const AiDraftListingInputSchema = z
  .object({
    imageUrls: z.array(z.string().url()).max(10).optional(),
    mediaIds: z.array(z.string().uuid()).max(10).optional(),
    prompt: z.string().trim().min(2).max(2000).optional(),
    userNote: z.string().trim().min(2).max(2000).optional(),
    modeKey: z.string().trim().min(1).max(64).optional(),
    categoryKey: z.string().trim().min(1).max(128).optional(),
    listingType: z.enum(['SALE', 'RENT', 'GIVEAWAY']).optional(),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict()
  .refine(
    (v) =>
      Boolean(
        (v.imageUrls && v.imageUrls.length > 0) ||
          (v.mediaIds && v.mediaIds.length > 0) ||
          v.prompt ||
          v.userNote ||
          v.categoryKey,
      ),
    {
      message: 'Provide at least one of imageUrls, mediaIds, prompt, userNote, or categoryKey',
    },
  );

const GetAiDraftStatusInputSchema = z
  .object({
    jobId: z.string().uuid(),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

const AskAiInputSchema = z
  .object({
    query: z.string().trim().min(2).max(500).optional(),
    question: z.string().trim().min(2).max(500).optional(),
    listingId: z.string().trim().min(4).max(64).optional(),
    mode: z.string().trim().min(1).max(64).optional(),
    locality: z.string().trim().min(1).max(100).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    budgetInr: z.number().int().min(0).optional(),
    limit: z.number().int().min(1).max(20).default(8),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.query || v.question), {
    message: 'Either query or question is required',
  });

const FindSafeMeetSpotsInputSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    radiusKm: z.number().min(0.5).max(50).default(5),
    limit: z.number().int().min(1).max(20).default(10),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

const GetListingPriceInsightInputSchema = z
  .object({
    listingId: z.string().trim().min(4).max(64),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

const SearchLocalitiesInputSchema = z
  .object({
    q: z.string().trim().min(1).max(80),
    limit: z.number().int().min(1).max(20).default(10),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

export function registerAiTools(
  registry: McpToolRegistry,
  deps: AiToolsRuntimeDeps,
): McpToolRegistry {
  // 1. ai_draft_listing
  registerMcpTool(registry, {
    name: 'ai_draft_listing',
    description:
      'Drafts a Sell-Ox marketplace listing using AI across all 10 modes from photos (`imageUrls` / `mediaIds`) and/or a natural-language `prompt`/`userNote`. Enqueues `POST /v1/ai/listing-draft` when mediaIds are provided and authenticated, or returns structured draft guidance with matched live category schema.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        imageUrls: { type: 'array', items: { type: 'string', format: 'uri' }, maxItems: 10 },
        mediaIds: { type: 'array', items: { type: 'string', format: 'uuid' }, maxItems: 10 },
        prompt: { type: 'string', minLength: 2, maxLength: 2000 },
        userNote: { type: 'string', minLength: 2, maxLength: 2000 },
        modeKey: { type: 'string' },
        categoryKey: { type: 'string' },
        listingType: { type: 'string', enum: ['SALE', 'RENT', 'GIVEAWAY'] },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: AiDraftListingInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      const note = args.userNote ?? args.prompt;

      return executeAuditedTool({
        toolName: 'ai_draft_listing',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          // Attempt live async AI draft job when mediaIds are provided
          if (args.mediaIds && args.mediaIds.length > 0) {
            const jobRes = await fetchSelloxApi<Record<string, unknown>>(deps, {
              method: 'POST',
              path: '/v1/ai/listing-draft',
              body: {
                mediaIds: args.mediaIds,
                ...(args.modeKey ? { modeKeyHint: args.modeKey } : {}),
                ...(args.categoryKey ? { categoryKeyHint: args.categoryKey } : {}),
                ...(args.listingType ? { listingTypeHint: args.listingType } : {}),
                ...(note ? { userNote: note } : {}),
                locale: lang,
              },
              lang,
              actorUserId: ctx.principal.userId,
              requestId: ctx.requestId,
            });

            if (jobRes.ok && jobRes.data) {
              const jobId = String(jobRes.data.id ?? '');
              return {
                resultCount: 1,
                result: {
                  isError: false,
                  content: [
                    {
                      type: 'text',
                      text: `Queued AI listing draft job ${jobId} (status: ${String(jobRes.data.status ?? 'QUEUED')}). Poll with \`get_ai_draft_status\`.`,
                    },
                  ],
                  structuredContent: {
                    mode: 'ASYNC_JOB',
                    job: jobRes.data,
                    pollTool: 'get_ai_draft_status',
                  },
                },
              };
            }
          }

          // Structured draft guidance + live NL parse + live schema match across all 10 modes
          let inferredMode = args.modeKey;
          let inferredCategory = args.categoryKey;
          let inferredListingType = args.listingType ?? 'SALE';
          let parsedChips: Record<string, unknown> | null = null;

          if (note) {
            const parseRes = await fetchSelloxApi<Record<string, unknown>>(deps, {
              method: 'POST',
              path: '/v1/search/parse',
              body: { query: note, locale: lang },
              lang,
              requestId: ctx.requestId,
            });
            if (parseRes.ok && parseRes.data) {
              parsedChips = parseRes.data;
              const filters =
                typeof parseRes.data.filters === 'object' && parseRes.data.filters !== null
                  ? (parseRes.data.filters as Record<string, unknown>)
                  : parseRes.data;
              if (!inferredMode && typeof filters.mode === 'string' && filters.mode !== 'all') {
                inferredMode = filters.mode;
              }
              if (!inferredCategory && typeof filters.category === 'string') {
                inferredCategory = filters.category;
              }
              if (!args.listingType && typeof filters.listingType === 'string') {
                const lt = filters.listingType.toUpperCase();
                if (lt === 'SALE' || lt === 'RENT' || lt === 'GIVEAWAY') {
                  inferredListingType = lt;
                }
              }
            }
          }

          const modes = await deps.dataSource.listModes({ includeDisabled: false, lang });
          const matchedMode =
            modes.find((m) => m.key === inferredMode) ??
            (inferredCategory
              ? modes.find((m) => m.categories.some((c) => c.key === inferredCategory))
              : undefined);

          if (!inferredMode && matchedMode) {
            inferredMode = matchedMode.key;
          }
          if (!inferredCategory && matchedMode && matchedMode.categories.length > 0) {
            inferredCategory = matchedMode.categories[0]!.key;
          }

          const categorySchema = inferredCategory
            ? await deps.dataSource.getCategorySchema({ categoryKey: inferredCategory, lang })
            : null;

          const requiredFields = (categorySchema?.fields ?? [])
            .filter((f) => f.requiredForPublish === true)
            .map((f) => String(f.key ?? ''));
          const optionalFields = (categorySchema?.fields ?? [])
            .filter((f) => f.requiredForPublish !== true)
            .map((f) => String(f.key ?? ''));

          const guidanceText = [
            `AI Draft Guidance${inferredCategory ? ` for **${inferredCategory}**` : ''}:`,
            `- Suggested modeKey: \`${inferredMode ?? 'undetermined'}\``,
            `- Suggested categoryKey: \`${inferredCategory ?? 'undetermined'}\``,
            `- Listing type: \`${inferredListingType}\``,
            ...(args.imageUrls?.length ? [`- Reference images provided: ${args.imageUrls.length}`] : []),
            ...(requiredFields.length > 0 ? [`- Required fields for publish: ${requiredFields.join(', ')}`] : []),
            'Use `create_listing_draft` with these fields (and `get_category_schema` if switching categories) to save a private draft.',
          ].join('\n');

          return {
            resultCount: 1,
            result: {
              isError: false,
              content: [{ type: 'text', text: guidanceText }],
              structuredContent: {
                mode: 'GUIDED_DRAFT',
                suggestedDraft: {
                  modeKey: inferredMode ?? null,
                  categoryKey: inferredCategory ?? null,
                  listingType: inferredListingType,
                  userNote: note ?? null,
                  imageUrls: args.imageUrls ?? [],
                },
                parsedQuery: parsedChips,
                categorySchema,
                requiredFields,
                optionalFields,
                availableModes: modes.map((m) => ({
                  key: m.key,
                  name: lang === 'ml' ? m.nameMl : m.nameEn,
                  categoryKeys: m.categories.map((c) => c.key),
                })),
                nextStepTool: 'create_listing_draft',
              },
            },
          };
        },
      });
    },
  });

  // 2. get_ai_draft_status
  registerMcpTool(registry, {
    name: 'get_ai_draft_status',
    description:
      'Polls `GET /v1/ai/jobs/:id` to retrieve the status and generated draft suggestion of an asynchronous AI listing draft job.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['jobId'],
      properties: {
        jobId: { type: 'string', format: 'uuid' },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: GetAiDraftStatusInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      return executeAuditedTool({
        toolName: 'get_ai_draft_status',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          const res = await fetchSelloxApi<Record<string, unknown>>(deps, {
            method: 'GET',
            path: `/v1/ai/jobs/${encodeURIComponent(args.jobId)}`,
            lang,
            actorUserId: ctx.principal.userId,
            requestId: ctx.requestId,
          });

          if (!res.ok || !res.data) {
            const code =
              res.status === 404
                ? 'NOT_FOUND'
                : res.status === 401
                  ? 'UNAUTHORIZED'
                  : res.status === 403
                    ? 'FORBIDDEN'
                    : 'UPSTREAM_UNAVAILABLE';
            return {
              statusCode: 'ERROR',
              errorCode: code,
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code,
                message: res.errorMessage ?? `Failed to fetch AI job '${args.jobId}'`,
                requestId: ctx.requestId,
              }),
            };
          }

          return {
            resultCount: 1,
            result: {
              isError: false,
              content: [
                {
                  type: 'text',
                  text: `AI draft job ${args.jobId} status: ${String(res.data.status ?? 'UNKNOWN')}.`,
                },
              ],
              structuredContent: res.data,
            },
          };
        },
      });
    },
  });

  // 3. ask_ai (unified global marketplace Q&A + listing-scoped Q&A)
  registerMcpTool(registry, {
    name: 'ask_ai',
    description:
      'Unified grounded Ask AI tool. Supports (a) listing-scoped Q&A when `listingId` + `question` are given (fetches live listing details, specs, Q&A, and fair-price insight), and (b) global marketplace Q&A when `query` is given (parses intent via `/v1/search/parse` and searches live listings).',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', minLength: 2, maxLength: 500 },
        question: { type: 'string', minLength: 2, maxLength: 500 },
        listingId: { type: 'string', minLength: 4, maxLength: 64 },
        mode: { type: 'string' },
        locality: { type: 'string' },
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lng: { type: 'number', minimum: -180, maximum: 180 },
        budgetInr: { type: 'integer', minimum: 0 },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: AskAiInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      const promptText = args.question ?? args.query ?? '';
      const cappedLimit = clampMcpLimit(args.limit);

      return executeAuditedTool({
        toolName: 'ask_ai',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        limitForRedaction: cappedLimit,
        async run() {
          // Mode A: Listing-scoped grounded Q&A
          if (args.listingId) {
            const [listing, insightRes] = await Promise.all([
              deps.dataSource.getListing({
                listingId: args.listingId,
                includeQna: true,
                viewerId: ctx.principal.userId,
                lang,
              }),
              fetchSelloxApi<Record<string, unknown>>(deps, {
                method: 'GET',
                path: `/v1/listings/${encodeURIComponent(args.listingId)}/price-insight`,
                lang,
                requestId: ctx.requestId,
              }),
            ]);

            if (!listing) {
              return {
                statusCode: 'ERROR',
                errorCode: 'NOT_FOUND',
                resultCount: 0,
                result: buildMcpToolErrorResult({
                  code: 'NOT_FOUND',
                  message: `Listing '${args.listingId}' not found`,
                  requestId: ctx.requestId,
                }),
              };
            }

            const { formatted } = formatInrParts(listing.priceInr, listing.listingType);
            const priceInsight = insightRes.ok ? insightRes.data : null;
            const verdict =
              typeof priceInsight?.verdict === 'string'
                ? priceInsight.verdict
                : listing.fairPriceVerdict;
            const untrusted = wrapUntrustedContent(
              {
                title: listing.title,
                description: listing.description ?? '',
                sellerDisplayName: listing.seller.displayName,
                qna: listing.qna ?? [],
              },
              'listing',
            );

            const answerLines = [
              `Grounded context for listing **${listing.publicCode}** (${formatted}${listing.negotiable ? ', Negotiable' : ''}):`,
              `- Question: ${promptText}`,
              `- Fair-price verdict: **${verdict}**${typeof priceInsight?.summaryText === 'string' ? ` — ${priceInsight.summaryText}` : ''}`,
              `- Location: ${listing.localityName}, ${listing.district} (${listing.locationPrecision})`,
              `- Seller trust: ${listing.seller.verifications.join(', ') || 'Standard'} (rating: ${listing.seller.ratingAvg ?? 'N/A'})`,
            ];

            return {
              resultCount: 1,
              result: {
                isError: false,
                content: [{ type: 'text', text: answerLines.join('\n') }],
                structuredContent: {
                  scope: 'LISTING',
                  question: promptText,
                  listingId: listing.id,
                  publicCode: listing.publicCode,
                  categoryKey: listing.categoryKey,
                  modeKey: listing.modeKey,
                  priceInr: listing.priceInr,
                  negotiable: listing.negotiable,
                  openToExchange: listing.openToExchange,
                  condition: listing.condition,
                  verdict,
                  priceInsight,
                  attributes: listing.attributes,
                  localityName: listing.localityName,
                  district: listing.district,
                  sellerSummary: {
                    id: listing.seller.id,
                    verifications: listing.seller.verifications,
                    ratingAvg: listing.seller.ratingAvg,
                    isProSeller: listing.seller.isProSeller,
                  },
                  ...untrusted,
                },
              },
            };
          }

          // Mode B: Global marketplace Q&A
          const parseRes = await fetchSelloxApi<Record<string, unknown>>(deps, {
            method: 'POST',
            path: '/v1/search/parse',
            body: { query: promptText, locale: lang },
            lang,
            requestId: ctx.requestId,
          });

          const parsedData = parseRes.ok && parseRes.data ? parseRes.data : null;
          const parsedFilters =
            parsedData && typeof parsedData.filters === 'object' && parsedData.filters !== null
              ? (parsedData.filters as Record<string, unknown>)
              : parsedData ?? {};

          const resolvedMode =
            args.mode ??
            (typeof parsedFilters.mode === 'string' ? parsedFilters.mode : 'all');
          const resolvedCategory =
            typeof parsedFilters.category === 'string' ? parsedFilters.category : undefined;
          const resolvedPriceMax =
            args.budgetInr ??
            (typeof parsedFilters.priceMax === 'number' ? parsedFilters.priceMax : undefined);
          const resolvedPriceMin =
            typeof parsedFilters.priceMin === 'number' ? parsedFilters.priceMin : undefined;
          const resolvedLocality =
            args.locality ??
            (typeof parsedFilters.locality === 'string' ? parsedFilters.locality : undefined);
          const resolvedQ =
            typeof parsedFilters.q === 'string' && parsedFilters.q.trim().length > 0
              ? parsedFilters.q.trim()
              : promptText;

          const searchRes = await deps.dataSource.searchListings({
            mode: resolvedMode,
            categoryKey: resolvedCategory,
            q: resolvedQ,
            priceMinInr: resolvedPriceMin,
            priceMaxInr: resolvedPriceMax,
            locality: resolvedLocality,
            lat: args.lat,
            lng: args.lng,
            sort: 'relevance',
            limit: cappedLimit,
            viewerId: ctx.principal.userId,
            lang,
          });

          const cards = searchRes.items.slice(0, cappedLimit).map(toSafeMcpListingCard);
          const summary =
            cards.length > 0
              ? `Found ${cards.length} live Sell-Ox listings matching "${promptText}"${resolvedLocality ? ` in ${resolvedLocality}` : ''}${resolvedPriceMax ? ` under ₹${resolvedPriceMax.toLocaleString('en-IN')}` : ''}.`
              : `No active listings currently matched "${promptText}". Try broadening your budget or locality.`;

          return {
            resultCount: cards.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: summary }],
              structuredContent: {
                scope: 'MARKETPLACE',
                query: promptText,
                answerSummary: summary,
                parsedFilters,
                items: cards,
                totalApprox: searchRes.totalApprox,
                hasMore: searchRes.hasMore,
              },
            },
          };
        },
      });
    },
  });

  // 4. find_safe_meet_spots
  registerMcpTool(registry, {
    name: 'find_safe_meet_spots',
    description:
      'Finds curated safe public meeting spots (metro stations, malls, police aid posts, tech parks, banks) near a user or seller location via `GET /v1/safe-meet-spots`.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['lat', 'lng'],
      properties: {
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lng: { type: 'number', minimum: -180, maximum: 180 },
        radiusKm: { type: 'number', minimum: 0.5, maximum: 50, default: 5 },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: FindSafeMeetSpotsInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      return executeAuditedTool({
        toolName: 'find_safe_meet_spots',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          const res = await fetchSelloxApi<Record<string, unknown> | unknown[]>(deps, {
            method: 'GET',
            path: '/v1/safe-meet-spots',
            query: {
              lat: args.lat,
              lng: args.lng,
              radiusKm: args.radiusKm ?? 5,
              limit: args.limit ?? 10,
            },
            lang,
            requestId: ctx.requestId,
          });

          if (!res.ok) {
            return {
              statusCode: 'ERROR',
              errorCode: 'UPSTREAM_UNAVAILABLE',
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code: 'UPSTREAM_UNAVAILABLE',
                message: res.errorMessage ?? 'Failed to fetch safe meet spots',
                requestId: ctx.requestId,
              }),
            };
          }

          const rawSpots = Array.isArray(res.data)
            ? res.data
            : res.data && typeof res.data === 'object' && Array.isArray((res.data as Record<string, unknown>).spots)
              ? ((res.data as Record<string, unknown>).spots as unknown[])
              : res.data && typeof res.data === 'object' && Array.isArray((res.data as Record<string, unknown>).items)
                ? ((res.data as Record<string, unknown>).items as unknown[])
                : [];

          const spots = rawSpots.slice(0, args.limit ?? 10);
          const text =
            spots.length > 0
              ? `Found ${spots.length} safe public meeting spots within ${args.radiusKm ?? 5} km.`
              : `No curated safe meet spots found within ${args.radiusKm ?? 5} km. Prefer a well-lit metro station, mall, or bank lobby.`;

          return {
            resultCount: spots.length,
            result: {
              isError: false,
              content: [{ type: 'text', text }],
              structuredContent: {
                center: { lat: args.lat, lng: args.lng },
                radiusKm: args.radiusKm ?? 5,
                spots,
              },
            },
          };
        },
      });
    },
  });

  // 5. get_listing_price_insight
  registerMcpTool(registry, {
    name: 'get_listing_price_insight',
    description:
      'Fetches the live fair-price insight (`GOOD`/`FAIR`/`HIGH`), peer median, IQR price band (`p25Inr`–`p75Inr`), and unit pricing for a listing via `GET /v1/listings/:id/price-insight`.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['market:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string', minLength: 4, maxLength: 64 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: GetListingPriceInsightInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      return executeAuditedTool({
        toolName: 'get_listing_price_insight',
        requiredScopes: ['market:read'],
        ctx,
        deps,
        args,
        async run() {
          const res = await fetchSelloxApi<Record<string, unknown>>(deps, {
            method: 'GET',
            path: `/v1/listings/${encodeURIComponent(args.listingId)}/price-insight`,
            lang,
            requestId: ctx.requestId,
          });

          if (!res.ok || !res.data) {
            const code = res.status === 404 ? 'NOT_FOUND' : 'UPSTREAM_UNAVAILABLE';
            return {
              statusCode: 'ERROR',
              errorCode: code,
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code,
                message: res.errorMessage ?? `No price insight found for listing '${args.listingId}'`,
                requestId: ctx.requestId,
              }),
            };
          }

          const verdict = String(res.data.verdict ?? 'UNKNOWN');
          const summaryText =
            typeof res.data.summaryText === 'string'
              ? res.data.summaryText
              : `Fair-price verdict for ${args.listingId}: ${verdict}.`;

          return {
            resultCount: 1,
            result: {
              isError: false,
              content: [{ type: 'text', text: summaryText }],
              structuredContent: {
                listingId: args.listingId,
                ...res.data,
              },
            },
          };
        },
      });
    },
  });

  // 6. search_localities
  registerMcpTool(registry, {
    name: 'search_localities',
    description:
      'Searches pan-India Sell-Ox gazetteer localities by name or alias via `GET /v1/localities/search?q=...` returning coordinates, district, state, and default radius.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['q'],
      properties: {
        q: { type: 'string', minLength: 1, maxLength: 80 },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: SearchLocalitiesInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;
      return executeAuditedTool({
        toolName: 'search_localities',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          const res = await fetchSelloxApi<unknown[]>(deps, {
            method: 'GET',
            path: '/v1/localities/search',
            query: { q: args.q, limit: args.limit ?? 10 },
            lang,
            requestId: ctx.requestId,
          });

          if (!res.ok) {
            return {
              statusCode: 'ERROR',
              errorCode: 'UPSTREAM_UNAVAILABLE',
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code: 'UPSTREAM_UNAVAILABLE',
                message: res.errorMessage ?? 'Failed to search localities',
                requestId: ctx.requestId,
              }),
            };
          }

          const localities = Array.isArray(res.data) ? res.data.slice(0, args.limit ?? 10) : [];
          const text =
            localities.length > 0
              ? `Found ${localities.length} matching localities for "${args.q}".`
              : `No localities matched "${args.q}".`;

          return {
            resultCount: localities.length,
            result: {
              isError: false,
              content: [{ type: 'text', text }],
              structuredContent: {
                query: args.q,
                localities,
              },
            },
          };
        },
      });
    },
  });

  return registry;
}
