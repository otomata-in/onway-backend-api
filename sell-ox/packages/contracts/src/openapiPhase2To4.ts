import type { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  CATEGORY_KEY_REGEX,
  CategorySchemaDtoSchema,
} from './categorySchema.js';
import {
  AcceptOfferRequestSchema,
  ActiveBoostSummaryDtoSchema,
  AdminAppealsListQuerySchema,
  AdminAppealsListResponseSchema,
  AgentActionDecisionResponseSchema,
  AgentActionDtoSchema,
  AgentActionIdParamSchema,
  AgentActionListQuerySchema,
  AgentActionListResponseSchema,
  AiChatDoneEventSchema,
  AiChatErrorEventSchema,
  AiChatHistoryMessageSchema,
  AiChatHitlConfirmEventSchema,
  AiChatListingCardsEventSchema,
  AiChatRequestSchema,
  AiChatRoleSchema,
  AiChatSseEventDtoSchema,
  AiChatTextDeltaEventSchema,
  AiChatToolCallEventSchema,
  AiDraftJobDtoSchema,
  AiDraftSuggestionDtoSchema,
  AiQualityWarningDtoSchema,
  AiQualityWarningSeveritySchema,
  AnswerQuestionRequestSchema,
  ApiTokenIdParamSchema,
  AppealableModerationActionTypeSchema,
  ApproveAgentActionRequestSchema,
  BatchCreateListingDraftsRequestSchema,
  BatchCreateListingDraftsResponseSchema,
  BatchDraftCreatedItemDtoSchema,
  BatchDraftRowErrorDtoSchema,
  BatchDraftSourceSchema,
  BatchListingDraftItemSchema,
  BoostCheckoutResponseSchema,
  BoostPlanDtoSchema,
  BoostPlansListResponseSchema,
  CancelVisitRequestSchema,
  CategoryKeyParamSchema,
  CompleteVisitRequestSchema,
  ConfirmVisitRequestSchema,
  ConnectedOAuthClientDtoSchema,
  ConnectedOAuthClientsResponseSchema,
  ConversationIdParamSchema,
  CounterOfferRequestSchema,
  CreateAiDraftRequestSchema,
  CreateBoostCheckoutRequestSchema,
  CreateDealReviewRequestSchema,
  CreateModerationAppealRequestSchema,
  CreateOfferRequestSchema,
  CreatePartnerBookingRequestSchema,
  CreatePublicApiKeyRequestSchema,
  CreateQuestionRequestSchema,
  CreateReservationHoldRequestSchema,
  CreatedPublicApiKeyResponseSchema,
  DealReviewDtoSchema,
  DealReviewIdParamSchema,
  DealReviewTagSchema,
  DealReviewerSummaryDtoSchema,
  DecideModerationAppealRequestSchema,
  DeclineOfferRequestSchema,
  GovtIdDocumentTypeSchema,
  GovtIdVerificationInitRequestSchema,
  GovtIdVerificationStatusDtoSchema,
  HeatmapCellDtoSchema,
  HeatmapMetricSchema,
  HeatmapQuerySchema,
  HeatmapResponseSchema,
  ImageSearchMatchDtoSchema,
  ImageSearchResponseSchema,
  InspectionVerdictSchema,
  InternalMcpWriteRequestSchema,
  InternalMcpWriteResponseSchema,
  ListOffersResponseSchema,
  ListingIdOrCodeParamSchema,
  ListingQuestionDtoSchema,
  ListingQuestionsListResponseSchema,
  ListingQuestionsQuerySchema,
  MAX_IMAGE_SEARCH_RESULTS,
  MAX_RESERVATION_HOLD_HOURS,
  MIN_RESERVATION_HOLD_HOURS,
  MaskedCallInitiateRequestSchema,
  MaskedCallResponseSchema,
  MaskedCallStatusSchema,
  McpClientApprovalRuleSchema,
  McpClientPolicyDtoSchema,
  MeBoostsResponseSchema,
  ModerationAppealDecisionSchema,
  ModerationAppealDtoSchema,
  ModerationAppealIdParamSchema,
  OAuthAuthCodeTokenRequestSchema,
  OAuthAuthorizeDecisionRequestSchema,
  OAuthAuthorizeRequestSchema,
  OAuthAuthorizeResponseSchema,
  OAuthClientAuthMethodSchema,
  OAuthDcrRequestSchema,
  OAuthDcrResponseSchema,
  OAuthGrantTypeSchema,
  OAuthRefreshTokenRequestSchema,
  OAuthRevokeRequestSchema,
  OAuthRevokeResponseSchema,
  OAuthTokenRequestSchema,
  OAuthTokenResponseSchema,
  OfferActionResponseSchema,
  OfferIdParamSchema,
  OfferSummaryDtoSchema,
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
  PaymentWebhookEventTypeSchema,
  PaymentWebhookPayloadDtoSchema,
  Phase3CategoryKeySchema,
  Phase3ModeKeySchema,
  PriceEstimateRequestSchema,
  PriceEstimateResponseSchema,
  PriceInsightDtoSchema,
  PriceTrendGranularitySchema,
  PriceTrendPointDtoSchema,
  PriceTrendQuerySchema,
  PriceTrendResponseSchema,
  ProposeVisitRequestSchema,
  PublicApiKeyDtoSchema,
  PublicApiKeyIdParamSchema,
  PublicApiKeyStatusSchema,
  PublicApiKeysListResponseSchema,
  PublicApiScopeSchema,
  PublicApiTierLimitsDtoSchema,
  PublicApiTierSchema,
  PublicListingDtoSchema,
  PublicListingRiskSignalDtoSchema,
  PublicListingSellerDtoSchema,
  PublicListingsResponseSchema,
  QuestionAuthorSummaryDtoSchema,
  QuestionIdParamSchema,
  RefundReservationRequestSchema,
  RejectAgentActionRequestSchema,
  ReleaseReservationRequestSchema,
  RescheduleVisitRequestSchema,
  ReservationHoldDtoSchema,
  ReservationHoldStatusSchema,
  ReservationIdParamSchema,
  ReservationRefundReasonSchema,
  RevokePublicApiKeyResponseSchema,
  SafeMeetSpotDtoSchema,
  SafeMeetSpotTypeSchema,
  SafeMeetSpotsQuerySchema,
  SafeMeetSpotsResponseSchema,
  SellerAnalyticsWindowSchema,
  SellerFunnelAnalyticsDtoSchema,
  SellerFunnelAnalyticsQuerySchema,
  SellerFunnelConversionRatesDtoSchema,
  SellerFunnelDailyPointDtoSchema,
  UpdateDealReviewRequestSchema,
  UpsertMcpClientPolicyRequestSchema,
  UserIdParamSchema,
  UserReviewsListQuerySchema,
  UserReviewsListResponseSchema,
  VisitCompletionOutcomeSchema,
  VisitDtoSchema,
  VisitIdParamSchema,
  WithdrawOfferRequestSchema,
} from './dto/index.js';
import { ListingTypeSchema, ModeKeySchema } from './enums.js';
import {
  GeoPointSchema,
  GeoPolygonSchema,
  LocalizedTextSchema,
  createSuccessEnvelopeSchema,
} from './envelopes.js';
import { ApiErrorEnvelopeSchema } from './errors.js';

// ============================================================================
// Auxiliary Route Request/Response DTOs for Phase 2–4 Endpoints
// ============================================================================

export const UuidIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type UuidIdParam = z.infer<typeof UuidIdParamSchema>;

export const McpClientIdParamSchema = z.object({
  clientId: z.string().trim().min(4).max(128),
});
export type McpClientIdParam = z.infer<typeof McpClientIdParamSchema>;

export const PriceEstimateQuerySchema = z.object({
  modeKey: ModeKeySchema.default('all'),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema.default('SALE'),
  askingPriceInr: z.coerce.number().int().positive().optional(),
  lat: z.coerce.number().finite().min(-90).max(90).optional(),
  lng: z.coerce.number().finite().min(-180).max(180).optional(),
  localityId: z.string().uuid().optional(),
  district: z.string().trim().min(1).max(80).optional(),
  radiusKm: z.coerce.number().finite().positive().max(250).default(25),
  windowDays: z.coerce.number().int().min(7).max(365).default(90),
  areaSqft: z.coerce.number().finite().positive().optional(),
  areaCent: z.coerce.number().finite().positive().optional(),
  areaAcre: z.coerce.number().finite().positive().optional(),
  odometerKm: z.coerce.number().finite().positive().optional(),
});
export type PriceEstimateQuery = z.infer<typeof PriceEstimateQuerySchema>;

export const ImageSearchRequestSchema = z.object({
  mimeType: z.string().min(1).max(128),
  imageBase64: z.string().min(1).max(8_000_000),
  queryMediaId: z.string().uuid().optional(),
  modeKey: ModeKeySchema.optional(),
  limit: z.number().int().min(1).max(MAX_IMAGE_SEARCH_RESULTS).default(12),
});
export type ImageSearchRequest = z.infer<typeof ImageSearchRequestSchema>;

export const PaymentWebhookResponseSchema = z.object({
  received: z.literal(true),
  deduplicated: z.boolean(),
  boostId: z.string().uuid().nullable(),
});
export type PaymentWebhookResponse = z.infer<typeof PaymentWebhookResponseSchema>;

export const DisconnectMcpClientResponseSchema = z.object({
  disconnected: z.boolean(),
  clientId: z.string().min(4).max(128),
  revokedAccessTokens: z.number().int().nonnegative(),
  revokedRefreshTokens: z.number().int().nonnegative(),
});
export type DisconnectMcpClientResponse = z.infer<
  typeof DisconnectMcpClientResponseSchema
>;

export const McpClientPoliciesListResponseSchema = z.object({
  policies: z.array(McpClientPolicyDtoSchema),
});
export type McpClientPoliciesListResponse = z.infer<
  typeof McpClientPoliciesListResponseSchema
>;

export const UpdateAdminLocalityBodySchema = z.object({
  isServiceActive: z.boolean().optional(),
  enabledForSelling: z.boolean().optional(),
  boundary: GeoPolygonSchema.nullable().optional(),
  center: GeoPointSchema.optional(),
  aliases: z.array(z.string().trim().min(1).max(120)).max(50).optional(),
  defaultRadiusKm: z.number().finite().positive().max(100).optional(),
  defaultRadiusM: z.number().int().min(100).max(100_000).optional(),
  launchPhase: z.number().int().min(1).max(10).optional(),
  names: LocalizedTextSchema.optional(),
});
export type UpdateAdminLocalityBody = z.infer<
  typeof UpdateAdminLocalityBodySchema
>;

export const AdminLocalityDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  names: LocalizedTextSchema,
  district: z.string().min(1),
  state: z.string().min(1),
  center: GeoPointSchema,
  defaultRadiusKm: z.number().positive(),
  isServiceActive: z.boolean(),
  aliases: z.array(z.string()),
  hasBoundary: z.boolean(),
  launchPhase: z.number().int().positive(),
  updatedAt: z.string().datetime(),
});
export type AdminLocalityDto = z.infer<typeof AdminLocalityDtoSchema>;

export const UpdateAdminCategorySchemaBodySchema = z.record(
  z.string(),
  z.unknown(),
);
export type UpdateAdminCategorySchemaBody = z.infer<
  typeof UpdateAdminCategorySchemaBodySchema
>;

export const AdminMcpUsageQuerySchema = z.object({
  windowHours: z.coerce.number().int().min(1).max(720).default(24),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type AdminMcpUsageQuery = z.infer<typeof AdminMcpUsageQuerySchema>;

export const AdminMcpTopClientDtoSchema = z.object({
  clientId: z.string(),
  clientName: z.string(),
  callCount: z.number().int().nonnegative(),
  errorCount: z.number().int().nonnegative(),
  totalResultRows: z.number().int().nonnegative(),
});
export type AdminMcpTopClientDto = z.infer<typeof AdminMcpTopClientDtoSchema>;

export const AdminFlaggedMcpSignalDtoSchema = z.object({
  signalId: z.string().uuid(),
  targetType: z.string(),
  targetId: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  riskLevel: z.string(),
  createdAt: z.string().datetime(),
});
export type AdminFlaggedMcpSignalDto = z.infer<
  typeof AdminFlaggedMcpSignalDtoSchema
>;

export const AdminMcpUsageResponseSchema = z.object({
  windowHours: z.number().int().positive(),
  totalCalls: z.number().int().nonnegative(),
  errorCalls: z.number().int().nonnegative(),
  quotaExceededCalls: z.number().int().nonnegative(),
  activePatCount: z.number().int().nonnegative(),
  activeOauthTokenCount: z.number().int().nonnegative(),
  topClients: z.array(AdminMcpTopClientDtoSchema),
  flaggedScrapingSignals: z.array(AdminFlaggedMcpSignalDtoSchema),
  generatedAt: z.string().datetime(),
});
export type AdminMcpUsageResponse = z.infer<typeof AdminMcpUsageResponseSchema>;

export const AdminRevokeApiTokenResponseSchema = z.object({
  id: z.string().uuid(),
  tokenPrefix: z.string().min(1),
  revoked: z.boolean(),
  revokedAt: z.string().datetime(),
  cacheKeyEvicted: z.boolean(),
});
export type AdminRevokeApiTokenResponse = z.infer<
  typeof AdminRevokeApiTokenResponseSchema
>;

export const InspectionPartnerTypeSchema = z.enum([
  'VEHICLE_INSPECTION',
  'PROPERTY_LEGAL_CHECK',
]);
export type InspectionPartnerType = z.infer<typeof InspectionPartnerTypeSchema>;

export const ListingInspectionStatusDtoSchema = z.object({
  listingId: z.string().uuid(),
  isInspected: z.boolean(),
  badgeLabel: z.literal('Inspected').nullable(),
  bookingId: z.string().uuid().nullable(),
  partnerId: z.string().nullable(),
  partnerName: z.string().nullable(),
  partnerType: InspectionPartnerTypeSchema.nullable(),
  status: PartnerBookingStatusSchema.nullable(),
  inspectionReport: PartnerInspectionReportSummaryDtoSchema.nullable(),
  inspectedAt: z.string().datetime().nullable(),
});
export type ListingInspectionStatusDto = z.infer<
  typeof ListingInspectionStatusDtoSchema
>;

export const CaptureReservationRequestSchema = z.object({
  providerEventId: z.string().trim().min(1).max(128).optional(),
  providerPaymentId: z.string().trim().min(1).max(128).nullable().optional(),
  holdDurationHours: z
    .number()
    .int()
    .min(MIN_RESERVATION_HOLD_HOURS)
    .max(MAX_RESERVATION_HOLD_HOURS)
    .optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type CaptureReservationRequest = z.infer<
  typeof CaptureReservationRequestSchema
>;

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

function sseResponse(description: string, schema: z.ZodTypeAny) {
  return {
    description,
    content: {
      'text/event-stream': {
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

function registerCanonicalSchema<T extends z.ZodTypeAny>(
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

/**
 * Registers all Phase 2, Phase 3, and Phase 4 enums, component DTO schemas,
 * and `/v1/*` paths into the canonical Sell-Ox OpenAPI 3.1 registry.
 */
export function registerPhase2To4OpenApi(registry: OpenAPIRegistry): void {
  // ==========================================================================
  // 1. Phase 2–4 Enums
  // ==========================================================================

  // Phase 2 Enums
  registerCanonicalSchema(registry, 'MaskedCallStatus', MaskedCallStatusSchema);
  registerCanonicalSchema(
    registry,
    'PriceTrendGranularity',
    PriceTrendGranularitySchema,
  );
  registerCanonicalSchema(registry, 'HeatmapMetric', HeatmapMetricSchema);
  registerCanonicalSchema(
    registry,
    'AiQualityWarningSeverity',
    AiQualityWarningSeveritySchema,
  );
  registerCanonicalSchema(registry, 'AiChatRole', AiChatRoleSchema);
  registerCanonicalSchema(registry, 'PaymentProvider', PaymentProviderSchema);
  registerCanonicalSchema(
    registry,
    'PaymentWebhookEventType',
    PaymentWebhookEventTypeSchema,
  );
  registerCanonicalSchema(registry, 'OAuthGrantType', OAuthGrantTypeSchema);
  registerCanonicalSchema(
    registry,
    'OAuthClientAuthMethod',
    OAuthClientAuthMethodSchema,
  );

  // Phase 3 Enums
  registerCanonicalSchema(registry, 'SafeMeetSpotType', SafeMeetSpotTypeSchema);
  registerCanonicalSchema(
    registry,
    'VisitCompletionOutcome',
    VisitCompletionOutcomeSchema,
  );
  registerCanonicalSchema(registry, 'DealReviewTag', DealReviewTagSchema);
  registerCanonicalSchema(
    registry,
    'AppealableModerationActionType',
    AppealableModerationActionTypeSchema,
  );
  registerCanonicalSchema(
    registry,
    'ModerationAppealDecision',
    ModerationAppealDecisionSchema,
  );
  registerCanonicalSchema(registry, 'Phase3ModeKey', Phase3ModeKeySchema);
  registerCanonicalSchema(
    registry,
    'Phase3CategoryKey',
    Phase3CategoryKeySchema,
  );
  registerCanonicalSchema(registry, 'BatchDraftSource', BatchDraftSourceSchema);
  registerCanonicalSchema(
    registry,
    'McpClientApprovalRule',
    McpClientApprovalRuleSchema,
  );
  registerCanonicalSchema(
    registry,
    'SellerAnalyticsWindow',
    SellerAnalyticsWindowSchema,
  );
  registerCanonicalSchema(
    registry,
    'GovtIdDocumentType',
    GovtIdDocumentTypeSchema,
  );

  // Phase 4 Enums (canonical refIds aligned with openapiPublic.ts)
  registerCanonicalSchema(registry, 'PublicApiTier', PublicApiTierSchema);
  registerCanonicalSchema(registry, 'PublicApiScope', PublicApiScopeSchema);
  registerCanonicalSchema(
    registry,
    'PublicApiKeyStatus',
    PublicApiKeyStatusSchema,
  );
  registerCanonicalSchema(registry, 'PartnerType', PartnerTypeSchema);
  registerCanonicalSchema(
    registry,
    'InspectionPartnerType',
    InspectionPartnerTypeSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerBookingStatus',
    PartnerBookingStatusSchema,
  );
  registerCanonicalSchema(registry, 'PartnerSlaStatus', PartnerSlaStatusSchema);
  registerCanonicalSchema(
    registry,
    'InspectionVerdict',
    InspectionVerdictSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerWebhookEventType',
    PartnerWebhookEventTypeSchema,
  );
  registerCanonicalSchema(
    registry,
    'ReservationHoldStatus',
    ReservationHoldStatusSchema,
  );
  registerCanonicalSchema(
    registry,
    'ReservationRefundReason',
    ReservationRefundReasonSchema,
  );

  // ==========================================================================
  // 2. Phase 2 Component Schemas
  // ==========================================================================

  // Offers & Masked Calling
  registerCanonicalSchema(
    registry,
    'CreateOfferRequest',
    CreateOfferRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'CounterOfferRequest',
    CounterOfferRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'AcceptOfferRequest',
    AcceptOfferRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'DeclineOfferRequest',
    DeclineOfferRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'WithdrawOfferRequest',
    WithdrawOfferRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OfferActionResponse',
    OfferActionResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'ListOffersResponse',
    ListOffersResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'MaskedCallInitiateRequest',
    MaskedCallInitiateRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'MaskedCallResponse',
    MaskedCallResponseSchema,
  );

  // Public Listing Q&A
  registerCanonicalSchema(
    registry,
    'QuestionAuthorSummaryDto',
    QuestionAuthorSummaryDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'CreateQuestionRequest',
    CreateQuestionRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'AnswerQuestionRequest',
    AnswerQuestionRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'ListingQuestionDto',
    ListingQuestionDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'ListingQuestionsListResponse',
    ListingQuestionsListResponseSchema,
  );

  // Fair-Price Intelligence, Trends & Heatmap
  registerCanonicalSchema(
    registry,
    'PriceEstimateRequest',
    PriceEstimateRequestSchema,
  );
  registerCanonicalSchema(registry, 'PriceInsightDto', PriceInsightDtoSchema);
  registerCanonicalSchema(
    registry,
    'PriceEstimateResponse',
    PriceEstimateResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'PriceTrendPointDto',
    PriceTrendPointDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PriceTrendResponse',
    PriceTrendResponseSchema,
  );
  registerCanonicalSchema(registry, 'HeatmapCellDto', HeatmapCellDtoSchema);
  registerCanonicalSchema(registry, 'HeatmapResponse', HeatmapResponseSchema);

  // AI Drafts, Jobs, Assistant SSE & Visual Image Search
  registerCanonicalSchema(
    registry,
    'CreateAiDraftRequest',
    CreateAiDraftRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiQualityWarningDto',
    AiQualityWarningDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiDraftSuggestionDto',
    AiDraftSuggestionDtoSchema,
  );
  registerCanonicalSchema(registry, 'AiDraftJobDto', AiDraftJobDtoSchema);
  registerCanonicalSchema(
    registry,
    'ImageSearchRequest',
    ImageSearchRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'ImageSearchMatchDto',
    ImageSearchMatchDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'ImageSearchResponse',
    ImageSearchResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiChatHistoryMessage',
    AiChatHistoryMessageSchema,
  );
  registerCanonicalSchema(registry, 'AiChatRequest', AiChatRequestSchema);
  registerCanonicalSchema(
    registry,
    'AiChatTextDeltaEvent',
    AiChatTextDeltaEventSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiChatToolCallEvent',
    AiChatToolCallEventSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiChatListingCardsEvent',
    AiChatListingCardsEventSchema,
  );
  registerCanonicalSchema(
    registry,
    'AiChatHitlConfirmEvent',
    AiChatHitlConfirmEventSchema,
  );
  registerCanonicalSchema(registry, 'AiChatDoneEvent', AiChatDoneEventSchema);
  registerCanonicalSchema(registry, 'AiChatErrorEvent', AiChatErrorEventSchema);
  registerCanonicalSchema(
    registry,
    'AiChatSseEventDto',
    AiChatSseEventDtoSchema,
  );

  // HITL Agent Actions & Internal MCP Write Envelopes
  registerCanonicalSchema(registry, 'AgentActionDto', AgentActionDtoSchema);
  registerCanonicalSchema(
    registry,
    'AgentActionListResponse',
    AgentActionListResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'ApproveAgentActionRequest',
    ApproveAgentActionRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'RejectAgentActionRequest',
    RejectAgentActionRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'AgentActionDecisionResponse',
    AgentActionDecisionResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'InternalMcpWriteRequest',
    InternalMcpWriteRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'InternalMcpWriteResponse',
    InternalMcpWriteResponseSchema,
  );

  // Boosts & Payment Webhooks
  registerCanonicalSchema(registry, 'BoostPlanDto', BoostPlanDtoSchema);
  registerCanonicalSchema(
    registry,
    'BoostPlansListResponse',
    BoostPlansListResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'CreateBoostCheckoutRequest',
    CreateBoostCheckoutRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'BoostCheckoutResponse',
    BoostCheckoutResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'PaymentWebhookPayloadDto',
    PaymentWebhookPayloadDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PaymentWebhookResponse',
    PaymentWebhookResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'ActiveBoostSummaryDto',
    ActiveBoostSummaryDtoSchema,
  );
  registerCanonicalSchema(registry, 'MeBoostsResponse', MeBoostsResponseSchema);

  // OAuth 2.1 + PKCE & Connected MCP Clients
  registerCanonicalSchema(registry, 'OAuthDcrRequest', OAuthDcrRequestSchema);
  registerCanonicalSchema(registry, 'OAuthDcrResponse', OAuthDcrResponseSchema);
  registerCanonicalSchema(
    registry,
    'OAuthAuthorizeRequest',
    OAuthAuthorizeRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthAuthorizeDecisionRequest',
    OAuthAuthorizeDecisionRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthAuthorizeResponse',
    OAuthAuthorizeResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthAuthCodeTokenRequest',
    OAuthAuthCodeTokenRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthRefreshTokenRequest',
    OAuthRefreshTokenRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthTokenRequest',
    OAuthTokenRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthTokenResponse',
    OAuthTokenResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthRevokeRequest',
    OAuthRevokeRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'OAuthRevokeResponse',
    OAuthRevokeResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'ConnectedOAuthClientDto',
    ConnectedOAuthClientDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'ConnectedOAuthClientsResponse',
    ConnectedOAuthClientsResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'DisconnectMcpClientResponse',
    DisconnectMcpClientResponseSchema,
  );

  // ==========================================================================
  // 3. Phase 3 Component Schemas
  // ==========================================================================

  // Visits & SafeMeetSpots
  registerCanonicalSchema(registry, 'SafeMeetSpotDto', SafeMeetSpotDtoSchema);
  registerCanonicalSchema(
    registry,
    'SafeMeetSpotsResponse',
    SafeMeetSpotsResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'ProposeVisitRequest',
    ProposeVisitRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'ConfirmVisitRequest',
    ConfirmVisitRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'RescheduleVisitRequest',
    RescheduleVisitRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'CancelVisitRequest',
    CancelVisitRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'CompleteVisitRequest',
    CompleteVisitRequestSchema,
  );
  registerCanonicalSchema(registry, 'VisitDto', VisitDtoSchema);

  // Post-Deal Verified Reviews
  registerCanonicalSchema(
    registry,
    'DealReviewerSummaryDto',
    DealReviewerSummaryDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'CreateDealReviewRequest',
    CreateDealReviewRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'UpdateDealReviewRequest',
    UpdateDealReviewRequestSchema,
  );
  registerCanonicalSchema(registry, 'DealReviewDto', DealReviewDtoSchema);
  registerCanonicalSchema(
    registry,
    'UserReviewsListResponse',
    UserReviewsListResponseSchema,
  );

  // Moderation Appeals & 4-Eyes Adjudication
  registerCanonicalSchema(
    registry,
    'CreateModerationAppealRequest',
    CreateModerationAppealRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'DecideModerationAppealRequest',
    DecideModerationAppealRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'ModerationAppealDto',
    ModerationAppealDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'AdminAppealsListResponse',
    AdminAppealsListResponseSchema,
  );

  // Batch Listing Drafts, MCP Client Policies, Seller Funnel Analytics & GOVT_ID
  registerCanonicalSchema(
    registry,
    'BatchListingDraftItem',
    BatchListingDraftItemSchema,
  );
  registerCanonicalSchema(
    registry,
    'BatchCreateListingDraftsRequest',
    BatchCreateListingDraftsRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'BatchDraftCreatedItemDto',
    BatchDraftCreatedItemDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'BatchDraftRowErrorDto',
    BatchDraftRowErrorDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'BatchCreateListingDraftsResponse',
    BatchCreateListingDraftsResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'McpClientPolicyDto',
    McpClientPolicyDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'McpClientPoliciesListResponse',
    McpClientPoliciesListResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'UpsertMcpClientPolicyRequest',
    UpsertMcpClientPolicyRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'SellerFunnelDailyPointDto',
    SellerFunnelDailyPointDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'SellerFunnelConversionRatesDto',
    SellerFunnelConversionRatesDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'SellerFunnelAnalyticsDto',
    SellerFunnelAnalyticsDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'GovtIdVerificationInitRequest',
    GovtIdVerificationInitRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'GovtIdVerificationStatusDto',
    GovtIdVerificationStatusDtoSchema,
  );

  // Phase 3 Admin Geography & MCP Governance
  registerCanonicalSchema(
    registry,
    'UpdateAdminLocalityBody',
    UpdateAdminLocalityBodySchema,
  );
  registerCanonicalSchema(registry, 'AdminLocalityDto', AdminLocalityDtoSchema);
  registerCanonicalSchema(
    registry,
    'AdminMcpTopClientDto',
    AdminMcpTopClientDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'AdminFlaggedMcpSignalDto',
    AdminFlaggedMcpSignalDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'AdminMcpUsageResponse',
    AdminMcpUsageResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'AdminRevokeApiTokenResponse',
    AdminRevokeApiTokenResponseSchema,
  );

  // ==========================================================================
  // 4. Phase 4 Component Schemas (canonical refIds aligned with openapiPublic.ts)
  // ==========================================================================

  // Public API Keys & Redacted Public Listings
  registerCanonicalSchema(
    registry,
    'PublicApiTierLimitsDto',
    PublicApiTierLimitsDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'CreatePublicApiKeyRequest',
    CreatePublicApiKeyRequestSchema,
  );
  registerCanonicalSchema(registry, 'PublicApiKeyDto', PublicApiKeyDtoSchema);
  registerCanonicalSchema(
    registry,
    'CreatedPublicApiKeyResponse',
    CreatedPublicApiKeyResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'PublicApiKeysListResponse',
    PublicApiKeysListResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'RevokePublicApiKeyResponse',
    RevokePublicApiKeyResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'PublicListingSellerDto',
    PublicListingSellerDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PublicListingRiskSignalDto',
    PublicListingRiskSignalDtoSchema,
  );
  registerCanonicalSchema(registry, 'PublicListingDto', PublicListingDtoSchema);
  registerCanonicalSchema(
    registry,
    'PublicListingsResponse',
    PublicListingsResponseSchema,
  );

  // Partner Quotes, Bookings, Inspection Status & Webhooks
  registerCanonicalSchema(
    registry,
    'PartnerServiceLocation',
    PartnerServiceLocationSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerSlaSummaryDto',
    PartnerSlaSummaryDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerInspectionReportSummaryDto',
    PartnerInspectionReportSummaryDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerQuoteRequest',
    PartnerQuoteRequestSchema,
  );
  registerCanonicalSchema(registry, 'PartnerQuoteDto', PartnerQuoteDtoSchema);
  registerCanonicalSchema(
    registry,
    'PartnerQuotesResponse',
    PartnerQuotesResponseSchema,
  );
  registerCanonicalSchema(
    registry,
    'CreatePartnerBookingRequest',
    CreatePartnerBookingRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerBookingDto',
    PartnerBookingDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'ListingInspectionStatusDto',
    ListingInspectionStatusDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerWebhookEventDto',
    PartnerWebhookEventDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'PartnerWebhookAckResponse',
    PartnerWebhookAckResponseSchema,
  );

  // Compliance-Gated Reservations / Token Holds
  registerCanonicalSchema(
    registry,
    'CreateReservationHoldRequest',
    CreateReservationHoldRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'CaptureReservationRequest',
    CaptureReservationRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'ReservationHoldDto',
    ReservationHoldDtoSchema,
  );
  registerCanonicalSchema(
    registry,
    'ReleaseReservationRequest',
    ReleaseReservationRequestSchema,
  );
  registerCanonicalSchema(
    registry,
    'RefundReservationRequest',
    RefundReservationRequestSchema,
  );

  // ==========================================================================
  // 5. Phase 2 Endpoint Registrations
  // ==========================================================================

  // Offers & Masked Calling
  registry.registerPath({
    method: 'get',
    path: '/v1/conversations/{id}/offers',
    operationId: 'listConversationOffers',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'List structured offers in a conversation (participants only)',
    request: {
      params: ConversationIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Structured offers in the conversation',
        createSuccessEnvelopeSchema(z.array(OfferSummaryDtoSchema)),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/offers',
    operationId: 'createConversationOffer',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'Submit a structured whole-INR offer inside a conversation',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateOfferRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created offer and updated deal stage',
        createSuccessEnvelopeSchema(OfferActionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/offers/{id}/accept',
    operationId: 'acceptOffer',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'Accept a pending offer as counterparty and reserve the listing',
    request: {
      params: OfferIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: AcceptOfferRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Accepted offer and updated deal stage',
        createSuccessEnvelopeSchema(OfferActionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/offers/{id}/decline',
    operationId: 'declineOffer',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'Decline a pending offer as counterparty',
    request: {
      params: OfferIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: DeclineOfferRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Declined offer',
        createSuccessEnvelopeSchema(OfferActionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/offers/{id}/counter',
    operationId: 'counterOffer',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'Counter a pending offer with strict turn-taking enforcement',
    request: {
      params: OfferIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: CounterOfferRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Counter-offer created and superseded parent offer',
        createSuccessEnvelopeSchema(OfferActionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/offers/{id}/withdraw',
    operationId: 'withdrawOffer',
    tags: ['Offers'],
    security: [{ bearerAuth: [] }],
    summary: 'Withdraw your own pending offer',
    request: {
      params: OfferIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: WithdrawOfferRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Withdrawn offer',
        createSuccessEnvelopeSchema(OfferActionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/call',
    operationId: 'initiateMaskedCall',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Initiate a privacy-preserving masked voice call relay between conversation participants (zero phoneE164 leak)',
    request: {
      params: ConversationIdParamSchema,
    },
    responses: {
      201: jsonResponse(
        'Synthetic virtual masked call bridge session',
        createSuccessEnvelopeSchema(MaskedCallResponseSchema),
      ),
      ...errorResponses([401, 403, 404, 429, 503]),
    },
  });

  // Public Listing Q&A
  registry.registerPath({
    method: 'get',
    path: '/v1/listings/{id}/questions',
    operationId: 'listListingQuestions',
    tags: ['Questions'],
    summary: 'List public Q&A entries for a listing without exposing PII',
    request: {
      params: UuidIdParamSchema,
      query: ListingQuestionsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated public Q&A entries',
        createSuccessEnvelopeSchema(ListingQuestionsListResponseSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/questions',
    operationId: 'createListingQuestion',
    tags: ['Questions'],
    security: [{ bearerAuth: [] }],
    summary: 'Post a public question on a listing',
    request: {
      params: UuidIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateQuestionRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created public listing question',
        createSuccessEnvelopeSchema(ListingQuestionDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/questions/{id}/answer',
    operationId: 'answerListingQuestion',
    tags: ['Questions'],
    security: [{ bearerAuth: [] }],
    summary: 'Answer a public question on a listing (listing owner only)',
    request: {
      params: QuestionIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: AnswerQuestionRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Answered public listing question',
        createSuccessEnvelopeSchema(ListingQuestionDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  // Fair-Price Intelligence, Trends & Heatmap
  registry.registerPath({
    method: 'get',
    path: '/v1/intel/price-estimate',
    operationId: 'getPriceEstimate',
    tags: ['Intelligence'],
    summary:
      'Estimate fair-price IQR band and verdict from comparable peer listings',
    request: {
      query: PriceEstimateQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Fair-price IQR band and insight payload',
        createSuccessEnvelopeSchema(PriceEstimateResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/intel/price-trend',
    operationId: 'getPriceTrend',
    tags: ['Intelligence'],
    summary:
      'Fetch k-anonymous category price trend series by week or month (suppressed when sampleCount < 5)',
    request: {
      query: PriceTrendQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'k-anonymous historical price trend points',
        createSuccessEnvelopeSchema(PriceTrendResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/map/heatmap',
    operationId: 'getMapHeatmap',
    tags: ['Search & Map'],
    summary:
      'Fetch k-anonymous spatial price heatmap grid cells (suppressed when sampleCount < 5)',
    request: {
      query: HeatmapQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'k-anonymous spatial heatmap cells',
        createSuccessEnvelopeSchema(HeatmapResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/listings/{id}/price-insight',
    operationId: 'getListingPriceInsight',
    tags: ['Intelligence'],
    summary: 'Fetch fair-price insight and IQR verdict for a listing',
    request: {
      params: UuidIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Listing fair-price insight',
        createSuccessEnvelopeSchema(PriceInsightDtoSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  // AI Drafts, Jobs, Assistant SSE & Visual Image Search
  registry.registerPath({
    method: 'post',
    path: '/v1/ai/listing-draft',
    operationId: 'createAiListingDraft',
    tags: ['AI'],
    security: [{ bearerAuth: [] }],
    summary: 'Queue an asynchronous AI listing draft generation job',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateAiDraftRequestSchema },
        },
      },
    },
    responses: {
      202: jsonResponse(
        'Queued AI draft job',
        createSuccessEnvelopeSchema(AiDraftJobDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/ai/jobs/{id}',
    operationId: 'getAiJob',
    tags: ['AI'],
    security: [{ bearerAuth: [] }],
    summary: 'Poll owner-scoped status and suggestion output for an AI job',
    request: {
      params: UuidIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'AI job status and bilingual draft suggestion',
        createSuccessEnvelopeSchema(AiDraftJobDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/ai/chat',
    operationId: 'streamAiChat',
    tags: ['AI'],
    security: [{ bearerAuth: [] }],
    summary: 'Stream in-app AI shopping/selling assistant responses over SSE',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: AiChatRequestSchema },
        },
      },
    },
    responses: {
      200: sseResponse(
        'Server-Sent Events stream of AiChatSseEventDto frames',
        AiChatSseEventDtoSchema,
      ),
      ...errorResponses([400, 401, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/search/image',
    operationId: 'searchByImage',
    tags: ['Search & Map'],
    summary:
      'Visual similarity search using an image embedding (strictly rejects SVG with 415)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: ImageSearchRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Visually similar active listings',
        createSuccessEnvelopeSchema(ImageSearchResponseSchema),
      ),
      ...errorResponses([400, 415, 429, 503]),
    },
  });

  // HITL Agent Actions
  registry.registerPath({
    method: 'get',
    path: '/v1/agent-actions',
    operationId: 'listAgentActions',
    tags: ['Agent Actions'],
    security: [{ bearerAuth: [] }],
    summary:
      'List Human-in-the-Loop (HITL) agent action proposals for the authenticated user',
    request: {
      query: AgentActionListQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated HITL agent actions and pending counter',
        createSuccessEnvelopeSchema(AgentActionListResponseSchema),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/agent-actions/{id}',
    operationId: 'getAgentAction',
    tags: ['Agent Actions'],
    security: [{ bearerAuth: [] }],
    summary: 'Fetch a single HITL agent action by ID (owner-scoped)',
    request: {
      params: AgentActionIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'HITL agent action detail',
        createSuccessEnvelopeSchema(AgentActionDtoSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/agent-actions/{id}/approve',
    operationId: 'approveAgentAction',
    tags: ['Agent Actions'],
    security: [{ bearerAuth: [] }],
    summary:
      'Approve and execute a pending HITL agent action with SHA-256 payloadDigest verification',
    request: {
      params: AgentActionIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: ApproveAgentActionRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Approved and executed agent action',
        createSuccessEnvelopeSchema(AgentActionDecisionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/agent-actions/{id}/reject',
    operationId: 'rejectAgentAction',
    tags: ['Agent Actions'],
    security: [{ bearerAuth: [] }],
    summary: 'Reject a pending HITL agent action',
    request: {
      params: AgentActionIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: RejectAgentActionRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Rejected agent action',
        createSuccessEnvelopeSchema(AgentActionDecisionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  // Boosts & Payments
  registry.registerPath({
    method: 'get',
    path: '/v1/boosts/plans',
    operationId: 'listBoostPlans',
    tags: ['Boosts & Payments'],
    summary: 'List available listing boost plans and whole-INR pricing',
    responses: {
      200: jsonResponse(
        'Available listing boost plans',
        createSuccessEnvelopeSchema(BoostPlansListResponseSchema),
      ),
      ...errorResponses([429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/boosts/checkout',
    operationId: 'createBoostCheckout',
    tags: ['Boosts & Payments'],
    security: [{ bearerAuth: [] }],
    summary: 'Create a boost checkout order for an owned listing',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateBoostCheckoutRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created boost checkout order',
        createSuccessEnvelopeSchema(BoostCheckoutResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/boosts',
    operationId: 'listMyBoosts',
    tags: ['Me', 'Boosts & Payments'],
    security: [{ bearerAuth: [] }],
    summary: 'List active and historical boosts for the authenticated user',
    responses: {
      200: jsonResponse(
        'Caller active and historical boosts',
        createSuccessEnvelopeSchema(MeBoostsResponseSchema),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/payments/webhook',
    operationId: 'receivePaymentWebhook',
    tags: ['Boosts & Payments'],
    summary:
      'Receive HMAC-SHA256 signed payment gateway webhooks with idempotent event processing',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: PaymentWebhookPayloadDtoSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Idempotent payment webhook acknowledgement',
        createSuccessEnvelopeSchema(PaymentWebhookResponseSchema),
      ),
      ...errorResponses([400, 401, 409, 429]),
    },
  });

  // Connected MCP OAuth Clients
  registry.registerPath({
    method: 'get',
    path: '/v1/me/mcp-clients',
    operationId: 'listConnectedMcpClients',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'List connected OAuth 2.1 MCP clients for the authenticated user',
    responses: {
      200: jsonResponse(
        'Connected OAuth MCP clients',
        createSuccessEnvelopeSchema(ConnectedOAuthClientsResponseSchema),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/me/mcp-clients/{clientId}',
    operationId: 'disconnectMcpClient',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary:
      'Disconnect an OAuth MCP client, revoke all access/refresh tokens, and evict Redis auth cache',
    request: {
      params: McpClientIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Disconnected MCP client summary',
        createSuccessEnvelopeSchema(DisconnectMcpClientResponseSchema),
      ),
      ...errorResponses([401, 404, 429]),
    },
  });

  // ==========================================================================
  // 6. Phase 3 Endpoint Registrations
  // ==========================================================================

  // Visits & SafeMeetSpots
  registry.registerPath({
    method: 'get',
    path: '/v1/conversations/{id}/visits',
    operationId: 'listConversationVisits',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary:
      'List visits for a conversation (participants only; exact location suppressed unless CONFIRMED)',
    request: {
      params: ConversationIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Conversation visits',
        createSuccessEnvelopeSchema(z.array(VisitDtoSchema)),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/visits',
    operationId: 'proposeConversationVisit',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary:
      'Propose an in-person inspection visit (exactLocationRevealed is strictly false while PROPOSED)',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: ProposeVisitRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Proposed visit record',
        createSuccessEnvelopeSchema(VisitDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/visits/{id}/confirm',
    operationId: 'confirmVisit',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary: 'Confirm a proposed or rescheduled visit as counterparty',
    request: {
      params: VisitIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: ConfirmVisitRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Confirmed visit record',
        createSuccessEnvelopeSchema(VisitDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/visits/{id}/reschedule',
    operationId: 'rescheduleVisit',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary:
      'Reschedule an open visit and revoke exact-location reveal until re-confirmed',
    request: {
      params: VisitIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: RescheduleVisitRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Rescheduled visit record',
        createSuccessEnvelopeSchema(VisitDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/visits/{id}/cancel',
    operationId: 'cancelVisit',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary:
      'Cancel an open visit and immediately revoke exact-location reveal',
    request: {
      params: VisitIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: CancelVisitRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Cancelled visit record',
        createSuccessEnvelopeSchema(VisitDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/visits/{id}/complete',
    operationId: 'completeVisit',
    tags: ['Visits'],
    security: [{ bearerAuth: [] }],
    summary: 'Mark a CONFIRMED visit as COMPLETED or NO_SHOW',
    request: {
      params: VisitIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: CompleteVisitRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Completed visit record',
        createSuccessEnvelopeSchema(VisitDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/safe-meet-spots',
    operationId: 'listSafeMeetSpots',
    tags: ['Visits'],
    summary:
      'Suggest nearby curated public SafeMeetSpots (police aid posts, metro stations, malls, techparks)',
    request: {
      query: SafeMeetSpotsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Nearby SafeMeetSpots',
        createSuccessEnvelopeSchema(SafeMeetSpotsResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  // Post-Deal Verified Reviews
  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/review',
    operationId: 'createConversationReview',
    tags: ['Reviews'],
    security: [{ bearerAuth: [] }],
    summary:
      'Submit a verified post-deal review (1..5 stars within 14d of COMPLETED/SOLD deal)',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateDealReviewRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created verified deal review',
        createSuccessEnvelopeSchema(DealReviewDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/reviews/{id}',
    operationId: 'updateDealReview',
    tags: ['Reviews'],
    security: [{ bearerAuth: [] }],
    summary: 'Edit your verified deal review once within 48 hours of submission',
    request: {
      params: DealReviewIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateDealReviewRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated verified deal review',
        createSuccessEnvelopeSchema(DealReviewDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/users/{id}/reviews',
    operationId: 'listUserReviews',
    tags: ['Reviews'],
    summary: 'List public verified post-deal reviews received by a user (zero PII)',
    request: {
      params: UserIdParamSchema,
      query: UserReviewsListQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated user reviews and aggregate rating',
        createSuccessEnvelopeSchema(UserReviewsListResponseSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  // Seller Analytics, Appeals, Batch Drafts, GOVT_ID & Per-Client MCP Policies
  registry.registerPath({
    method: 'get',
    path: '/v1/me/analytics',
    operationId: 'getMySellerAnalytics',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary:
      'Fetch seller funnel analytics (views -> saves -> chats -> offers -> deals) over 7d, 30d, or 90d',
    request: {
      query: SellerFunnelAnalyticsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Seller funnel analytics and conversion rates',
        createSuccessEnvelopeSchema(SellerFunnelAnalyticsDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/appeals',
    operationId: 'listMyAppeals',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary:
      'List moderation appeals submitted by the authenticated user (allows ACTIVE and SUSPENDED owners)',
    responses: {
      200: jsonResponse(
        'Caller moderation appeals',
        createSuccessEnvelopeSchema(z.array(ModerationAppealDtoSchema)),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/me/appeals',
    operationId: 'createModerationAppeal',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary:
      'Submit a moderation appeal within 7 days (allows ACTIVE and SUSPENDED owners)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateModerationAppealRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Submitted moderation appeal',
        createSuccessEnvelopeSchema(ModerationAppealDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/batch-draft',
    operationId: 'batchCreateListingDrafts',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary:
      'Batch-create up to 50 listing drafts with wildlife & underage pet policy screening',
    request: {
      body: {
        required: true,
        content: {
          'application/json': {
            schema: BatchCreateListingDraftsRequestSchema,
          },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Batch draft creation summary',
        createSuccessEnvelopeSchema(BatchCreateListingDraftsResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 409, 422, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/verification/govt-id/init',
    operationId: 'initGovtIdVerification',
    tags: ['Verification'],
    security: [{ bearerAuth: [] }],
    summary:
      'Initialize a tokenized GOVT_ID KYC session (strictly rejects raw Aadhaar/PAN)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': {
            schema: GovtIdVerificationInitRequestSchema,
          },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Initialized tokenized GOVT_ID KYC session',
        createSuccessEnvelopeSchema(GovtIdVerificationStatusDtoSchema),
      ),
      ...errorResponses([400, 401, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/verification/govt-id/status',
    operationId: 'getGovtIdVerificationStatus',
    tags: ['Verification'],
    security: [{ bearerAuth: [] }],
    summary:
      'Fetch tokenized GOVT_ID KYC verification status (maskedTarget + providerRef only)',
    responses: {
      200: jsonResponse(
        'Tokenized GOVT_ID verification status',
        createSuccessEnvelopeSchema(GovtIdVerificationStatusDtoSchema),
      ),
      ...errorResponses([401, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/mcp-client-policies',
    operationId: 'listMcpClientPolicies',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary:
      'List per-client MCP approval policies for the authenticated user',
    responses: {
      200: jsonResponse(
        'Per-client MCP approval policies',
        createSuccessEnvelopeSchema(McpClientPoliciesListResponseSchema),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'put',
    path: '/v1/me/mcp-client-policies/{clientId}',
    operationId: 'upsertMcpClientPolicy',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary:
      'Create or update per-client MCP approval policy (ALWAYS_ASK | ALLOW_LOW_RISK | NEVER_ALLOW)',
    request: {
      params: McpClientIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpsertMcpClientPolicyRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated MCP client approval policy',
        createSuccessEnvelopeSchema(McpClientPolicyDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  // Phase 3 Admin Appeals, Geography, Category Schemas & MCP Governance
  registry.registerPath({
    method: 'get',
    path: '/v1/admin/appeals',
    operationId: 'listAdminAppeals',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'List moderation appeals for 4-eyes adjudication (MODERATOR | ADMIN)',
    request: {
      query: AdminAppealsListQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated moderation appeals',
        createSuccessEnvelopeSchema(AdminAppealsListResponseSchema),
      ),
      ...errorResponses([400, 401, 403]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/admin/appeals/{id}/decide',
    operationId: 'decideModerationAppeal',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'Decide a moderation appeal (enforces strict 4-eyes rule and ADMIN-only Tier 4 overturn)',
    request: {
      params: ModerationAppealIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: DecideModerationAppealRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Adjudicated moderation appeal',
        createSuccessEnvelopeSchema(ModerationAppealDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/admin/localities/{id}',
    operationId: 'updateAdminLocality',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'Update locality service activation, PostGIS boundary polygon, aliases, or default radius (ADMIN only)',
    request: {
      params: UuidIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateAdminLocalityBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated locality configuration',
        createSuccessEnvelopeSchema(AdminLocalityDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/admin/categories/{key}/schema',
    operationId: 'updateAdminCategorySchema',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'Validate and publish an updated CategorySchemaDto, increment schemaVersion, and bust Redis caches (ADMIN only)',
    request: {
      params: CategoryKeyParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateAdminCategorySchemaBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Published category schema definition',
        createSuccessEnvelopeSchema(CategorySchemaDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/admin/mcp-usage',
    operationId: 'getAdminMcpUsage',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'Inspect MCP call volume, top OAuth clients, quota spikes, and SUSPICIOUS_MCP_SCRAPING signals (MODERATOR | ADMIN)',
    request: {
      query: AdminMcpUsageQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'MCP governance and scraping telemetry',
        createSuccessEnvelopeSchema(AdminMcpUsageResponseSchema),
      ),
      ...errorResponses([400, 401, 403]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/admin/api-tokens/{id}',
    operationId: 'adminRevokeApiToken',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary:
      'Emergency-revoke an MCP API token (PAT or OAuth access token) and evict Redis auth:pat:* cache immediately',
    request: {
      params: ApiTokenIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Emergency API token revocation confirmation',
        createSuccessEnvelopeSchema(AdminRevokeApiTokenResponseSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  // ==========================================================================
  // 7. Phase 4 Endpoint Registrations
  // ==========================================================================

  // Developer Public API Keys
  registry.registerPath({
    method: 'get',
    path: '/v1/me/public-api-keys',
    operationId: 'listMyPublicApiKeys',
    tags: ['Public API Keys'],
    security: [{ bearerAuth: [] }],
    summary:
      'List developer Public REST API keys (exposes keyPrefix only; never plaintextKey or keyHash)',
    responses: {
      200: jsonResponse(
        'Caller Public REST API keys',
        createSuccessEnvelopeSchema(PublicApiKeysListResponseSchema),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/me/public-api-keys',
    operationId: 'createMyPublicApiKey',
    tags: ['Public API Keys'],
    security: [{ bearerAuth: [] }],
    summary:
      'Issue a tiered sx_pub_test_* / sx_pub_live_* Public REST API key (plaintext returned once only)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreatePublicApiKeyRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Issued Public REST API key with show-once plaintextKey',
        createSuccessEnvelopeSchema(CreatedPublicApiKeyResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/me/public-api-keys/{id}',
    operationId: 'revokeMyPublicApiKey',
    tags: ['Public API Keys'],
    security: [{ bearerAuth: [] }],
    summary:
      'Revoke a developer Public REST API key immediately and evict Redis auth cache',
    request: {
      params: PublicApiKeyIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Public API key revocation confirmation',
        createSuccessEnvelopeSchema(RevokePublicApiKeyResponseSchema),
      ),
      ...errorResponses([401, 404, 429]),
    },
  });

  // Partner Quotes, Bookings & Listing Inspection Status
  registry.registerPath({
    method: 'post',
    path: '/v1/partners/quotes',
    operationId: 'requestPartnerQuotes',
    tags: ['Partners'],
    security: [{ bearerAuth: [] }],
    summary:
      'Request movers, vehicle inspection, or property legal-check quotes',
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
    path: '/v1/partners/bookings',
    operationId: 'createPartnerBooking',
    tags: ['Partners'],
    security: [{ bearerAuth: [] }],
    summary: 'Confirm a partner booking from a valid quote with SLA tracking',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreatePartnerBookingRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Confirmed partner booking',
        createSuccessEnvelopeSchema(PartnerBookingDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/listings/{id}/inspection',
    operationId: 'getListingInspectionStatus',
    tags: ['Partners'],
    summary:
      'Fetch inspection badge status and latest partner inspection report summary for a listing',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Listing inspection badge and report summary',
        createSuccessEnvelopeSchema(ListingInspectionStatusDtoSchema),
      ),
      ...errorResponses([404, 429]),
    },
  });

  // Compliance-Gated Reservations / Token Holds
  registry.registerPath({
    method: 'post',
    path: '/v1/reservations',
    operationId: 'createReservationHold',
    tags: ['Reservations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Create a compliance-gated token reservation hold (<= 5% of listing price and <= ₹25,000)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateReservationHoldRequestSchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created pending reservation hold',
        createSuccessEnvelopeSchema(ReservationHoldDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/reservations/{id}',
    operationId: 'getReservationHold',
    tags: ['Reservations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Fetch a protected reservation hold by ID (participants or staff only)',
    request: {
      params: ReservationIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Reservation hold detail',
        createSuccessEnvelopeSchema(ReservationHoldDtoSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/reservations/{id}/capture',
    operationId: 'captureReservationHold',
    tags: ['Reservations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Capture reservation token payment and lock listing as RESERVED',
    request: {
      params: ReservationIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: CaptureReservationRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Captured reservation hold',
        createSuccessEnvelopeSchema(ReservationHoldDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/reservations/{id}/release',
    operationId: 'releaseReservationHold',
    tags: ['Reservations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Release held reservation funds to seller upon 6-digit handover confirmation',
    request: {
      params: ReservationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: ReleaseReservationRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Released reservation hold',
        createSuccessEnvelopeSchema(ReservationHoldDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/reservations/{id}/refund',
    operationId: 'refundReservationHold',
    tags: ['Reservations'],
    security: [{ bearerAuth: [] }],
    summary:
      'Refund held reservation funds to buyer and unlock listing back to ACTIVE',
    request: {
      params: ReservationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: RefundReservationRequestSchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Refunded reservation hold',
        createSuccessEnvelopeSchema(ReservationHoldDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });
}
