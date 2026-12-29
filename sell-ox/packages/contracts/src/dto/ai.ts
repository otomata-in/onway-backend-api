import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  AgentActionKindSchema,
  AiJobStatusSchema,
  ItemConditionSchema,
  LanguageSchema,
  ListingTypeSchema,
  ModeKeySchema,
} from '../enums.js';
import {
  GeoPointSchema,
  InrAmountSchema,
  LocalizedTextSchema,
} from '../envelopes.js';
import { ErrorCodeSchema } from '../errors.js';
import { ListingCardDtoSchema } from './listings.js';

// ============================================================================
// AI Listing Drafts, Visual Image Search & In-App Assistant SSE DTOs (Phase 2)
// ============================================================================

export const MAX_AI_DRAFT_MEDIA_IDS = 12;
export const MAX_AI_CHAT_HISTORY = 20;
export const MAX_IMAGE_SEARCH_RESULTS = 24;

export const CreateAiDraftRequestSchema = z.object({
  mediaIds: z.array(z.string().uuid()).min(1).max(MAX_AI_DRAFT_MEDIA_IDS),
  modeKeyHint: ModeKeySchema.optional(),
  categoryKeyHint: z.string().regex(CATEGORY_KEY_REGEX).optional(),
  listingTypeHint: ListingTypeSchema.optional(),
  userNote: z.string().trim().max(500).optional(),
  locale: LanguageSchema.default('en'),
});
export type CreateAiDraftRequest = z.infer<typeof CreateAiDraftRequestSchema>;

export const AiQualityWarningSeveritySchema = z.enum(['INFO', 'WARNING', 'ERROR']);
export type AiQualityWarningSeverity = z.infer<typeof AiQualityWarningSeveritySchema>;
export const AiQualityWarningSeverity = AiQualityWarningSeveritySchema.enum;

export const AiQualityWarningDtoSchema = z.object({
  code: z.string().min(1).max(64),
  severity: AiQualityWarningSeveritySchema,
  message: z.string().min(1).max(300),
  field: z.string().min(1).max(64).optional(),
});
export type AiQualityWarningDto = z.infer<typeof AiQualityWarningDtoSchema>;

export const AiDraftSuggestionDtoSchema = z.object({
  modeKey: ModeKeySchema,
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  condition: ItemConditionSchema.nullable(),
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  suggestedPriceInr: InrAmountSchema.nullable(),
  attributes: z.record(z.string(), z.unknown()),
  confidenceMap: z.record(z.string(), z.number().min(0).max(1)),
  qualityWarnings: z.array(AiQualityWarningDtoSchema).default([]),
});
export type AiDraftSuggestionDto = z.infer<typeof AiDraftSuggestionDtoSchema>;

export const AiDraftJobDtoSchema = z.object({
  id: z.string().uuid(),
  status: AiJobStatusSchema,
  mediaIds: z.array(z.string().uuid()).min(1).max(MAX_AI_DRAFT_MEDIA_IDS),
  suggestion: AiDraftSuggestionDtoSchema.nullable(),
  errorMessage: z.string().max(500).nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable().optional(),
});
export type AiDraftJobDto = z.infer<typeof AiDraftJobDtoSchema>;

// ============================================================================
// Visual Image Search
// ============================================================================

export const ImageSearchMatchDtoSchema = z.object({
  listing: ListingCardDtoSchema,
  similarity: z.number().min(0).max(1),
});
export type ImageSearchMatchDto = z.infer<typeof ImageSearchMatchDtoSchema>;

export const ImageSearchResponseSchema = z.object({
  queryMediaId: z.string().uuid().nullable().optional(),
  matches: z.array(ImageSearchMatchDtoSchema).max(MAX_IMAGE_SEARCH_RESULTS),
  modelVersion: z.string().min(1).max(64),
  tookMs: z.number().int().nonnegative(),
});
export type ImageSearchResponse = z.infer<typeof ImageSearchResponseSchema>;

// ============================================================================
// In-App Assistant Chat & SSE Event Stream DTOs
// ============================================================================

export const AiChatRoleSchema = z.enum(['user', 'assistant']);
export type AiChatRole = z.infer<typeof AiChatRoleSchema>;
export const AiChatRole = AiChatRoleSchema.enum;

export const AiChatHistoryMessageSchema = z.object({
  role: AiChatRoleSchema,
  content: z.string().trim().min(1).max(2000),
});
export type AiChatHistoryMessage = z.infer<typeof AiChatHistoryMessageSchema>;

export const AiChatRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(2000),
  history: z.array(AiChatHistoryMessageSchema).max(MAX_AI_CHAT_HISTORY).default([]),
  locale: LanguageSchema.default('en'),
  modeKey: ModeKeySchema.optional(),
  point: GeoPointSchema.optional(),
  listingId: z.string().uuid().optional(),
});
export type AiChatRequest = z.infer<typeof AiChatRequestSchema>;

export const AiChatTextDeltaEventSchema = z.object({
  event: z.literal('text_delta'),
  data: z.object({
    delta: z.string(),
    sequence: z.number().int().nonnegative().optional(),
  }),
});

export const AiChatToolCallEventSchema = z.object({
  event: z.literal('tool_call'),
  data: z.object({
    callId: z.string().min(1),
    tool: z.string().min(1),
    status: z.enum(['STARTED', 'SUCCEEDED', 'FAILED']),
    summary: z.string().max(240).optional(),
  }),
});

export const AiChatListingCardsEventSchema = z.object({
  event: z.literal('listing_cards'),
  data: z.object({
    listings: z.array(ListingCardDtoSchema).max(12),
    querySummary: z.string().max(240).optional(),
  }),
});

export const AiChatHitlConfirmEventSchema = z.object({
  event: z.literal('hitl_confirm'),
  data: z.object({
    agentActionId: z.string().uuid(),
    kind: AgentActionKindSchema,
    summary: z.string().min(1).max(300),
    payloadDigest: z.string().min(16).max(128),
    expiresAt: z.string().datetime(),
  }),
});

export const AiChatDoneEventSchema = z.object({
  event: z.literal('done'),
  data: z.object({
    sessionId: z.string().uuid(),
    requestId: z.string().min(1),
    finishReason: z.enum(['stop', 'length', 'tool_wait', 'cancelled']).default('stop'),
  }),
});

export const AiChatErrorEventSchema = z.object({
  event: z.literal('error'),
  data: z.object({
    code: ErrorCodeSchema,
    message: z.string().min(1).max(400),
    retryable: z.boolean().default(false),
  }),
});

export const AiChatSseEventDtoSchema = z.discriminatedUnion('event', [
  AiChatTextDeltaEventSchema,
  AiChatToolCallEventSchema,
  AiChatListingCardsEventSchema,
  AiChatHitlConfirmEventSchema,
  AiChatDoneEventSchema,
  AiChatErrorEventSchema,
]);
export type AiChatSseEventDto = z.infer<typeof AiChatSseEventDtoSchema>;
