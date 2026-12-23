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
  CategoryCardSlotSchema,
  CategoryDetailSectionSchema,
  CategoryFacetConfigSchema,
  CategoryFacetFilterTypeSchema,
  CategoryFacetPresetSchema,
  CategoryFieldDefSchema,
  CategoryFieldFacetConfigSchema,
  CategoryFieldOptionSchema,
  CategoryFieldTypeSchema,
  CategoryFieldUiHintSchema,
  CategoryFieldUnitSchema,
  CategoryFieldValidationSchema,
  CategoryMapPinTemplateSchema,
  CategorySchemaDtoSchema,
  CategorySellStepSchema,
  CategoryVisibleWhenSchema,
  VisibleWhenOperatorSchema,
} from './categorySchema.js';
import {
  AdminMetricsDtoSchema,
  AllowedUploadMimeSchema,
  ApiTokenIdParamSchema,
  ArchiveConversationBodySchema,
  ArchiveConversationResponseSchema,
  AttributeRangeFilterSchema,
  AuthSessionResponseSchema,
  AuthSessionUserSchema,
  BlockActionResponseSchema,
  BlockUserDtoSchema,
  CategoriesQuerySchema,
  CategoryKeyParamSchema,
  CategoryNodeDtoSchema,
  CompareAttributeRowDtoSchema,
  CompareListingsQuerySchema,
  CompareListingsResponseSchema,
  ComparePriceSummaryDtoSchema,
  CompleteUploadBodySchema,
  CompleteUploadResponseSchema,
  ConversationCounterpartDtoSchema,
  ConversationDetailDtoSchema,
  ConversationIdParamSchema,
  ConversationListingSummaryDtoSchema,
  ConversationRoleFilterSchema,
  ConversationsQuerySchema,
  ConversationSummaryDtoSchema,
  CreatedPatTokenResponseSchema,
  CreateConversationBodySchema,
  CreateGrievanceBodySchema,
  CreateListingDraftBodySchema,
  CreatePatTokenBodySchema,
  CreateReportBodySchema,
  CreateSavedSearchBodySchema,
  DeleteDeviceResponseSchema,
  DeleteMeBodySchema,
  DeleteMeResponseSchema,
  DeleteMediaResponseSchema,
  DeleteSavedSearchResponseSchema,
  EmailVerificationRequestBodySchema,
  EmailVerificationRequestResponseSchema,
  EmailVerificationVerifyBodySchema,
  FeedQuerySchema,
  FeedRailDtoSchema,
  FeedResponseSchema,
  GeoBoundsDtoSchema,
  GoogleAuthBodySchema,
  GrievanceCategorySchema,
  GrievanceOfficerDtoSchema,
  GrievanceStatusSchema,
  GrievanceTicketDtoSchema,
  HealthStatusDtoSchema,
  HealthStatusValueSchema,
  LegalDocumentLinkDtoSchema,
  ListingCardDtoSchema,
  ListingCardSpecDtoSchema,
  ListingDetailDtoSchema,
  ListingIdOrCodeParamSchema,
  ListingMediaDtoSchema,
  ListingModerationActionSchema,
  ListingRiskNoticeDtoSchema,
  ListingSellerSummaryDtoSchema,
  ListingStatsSummaryDtoSchema,
  ListingStatusChangeResponseSchema,
  ListingViewerContextDtoSchema,
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  LogoutBodySchema,
  LogoutResponseSchema,
  MapClusterDtoSchema,
  MapPinDtoSchema,
  MapViewportQuerySchema,
  MapViewportResponseSchema,
  MarketStatsDtoSchema,
  MarketStatsPricePerUnitDtoSchema,
  MarketStatsQuerySchema,
  MarkConversationReadBodySchema,
  MarkConversationReadResponseSchema,
  MarkNotificationsReadBodySchema,
  MarkNotificationsReadResponseSchema,
  MarkSoldBodySchema,
  McpActivityQuerySchema,
  McpAuditEntryDtoSchema,
  McpAuditStatusSchema,
  McpQuotaSummaryDtoSchema,
  McpServerHealthSchema,
  McpStatusDtoSchema,
  MediaIdParamSchema,
  MediaVariantsSchema,
  MeListingsQuerySchema,
  MessageDtoSchema,
  MessageRiskWarningDtoSchema,
  MessagesQuerySchema,
  MetaFeatureFlagsDtoSchema,
  MetaLegalDtoSchema,
  MetaLimitsDtoSchema,
  MetaMapConfigDtoSchema,
  MetaServiceAreaDtoSchema,
  MetaVersionDtoSchema,
  MetaVersionQuerySchema,
  ModerateListingBodySchema,
  ModerateListingResponseSchema,
  ModerationListingSnapshotDtoSchema,
  ModerationQueueFilterKindSchema,
  ModerationQueueItemDtoSchema,
  ModerationQueueQuerySchema,
  ModerationReportSummaryDtoSchema,
  ModerationRiskSignalSummaryDtoSchema,
  ModerationSellerSummaryDtoSchema,
  ModeSummaryDtoSchema,
  ModesQuerySchema,
  NlParsedFiltersDtoSchema,
  NlParsedLocationDtoSchema,
  NlParserSourceSchema,
  NlSearchParseBodySchema,
  NlSearchParseResponseSchema,
  NotificationDtoSchema,
  NotificationsQuerySchema,
  OfferSummaryDtoSchema,
  OtpPurposeSchema,
  OtpRequestBodySchema,
  OtpRequestResponseSchema,
  OtpVerifyBodySchema,
  ParsedSearchChipKindSchema,
  ParsedSearchChipSchema,
  PatTokenSummaryDtoSchema,
  Phase1McpReadScopeSchema,
  PlatformVersionMapDtoSchema,
  PresignUploadBodySchema,
  PresignUploadResponseSchema,
  PublicUserListingsQuerySchema,
  PublicUserListingsStatusSchema,
  PublicUserProfileDtoSchema,
  PublishListingBodySchema,
  QuietHoursConfigSchema,
  ReadinessCheckItemDtoSchema,
  ReadinessChecksDtoSchema,
  ReadinessStatusDtoSchema,
  ReadinessStatusValueSchema,
  RecordListingViewResponseSchema,
  RefreshBodySchema,
  RefreshResponseSchema,
  RegisterDeviceBodySchema,
  ReorderMediaBodySchema,
  ReportDtoSchema,
  ReserveListingBodySchema,
  RevokeAllPatTokensResponseSchema,
  RevokePatTokenResponseSchema,
  SafeMeetSpotSummaryDtoSchema,
  SavedSearchDtoSchema,
  SavedSearchIdParamSchema,
  SearchListingsMetaDtoSchema,
  SearchListingsQuerySchema,
  SearchListingsResponseSchema,
  SellerListingTelemetryDtoSchema,
  SellerPublicDtoSchema,
  SellerStatsQuerySchema,
  SellerStatsSummaryDtoSchema,
  SendMessageBodySchema,
  SendMessageKindSchema,
  SimilarListingsQuerySchema,
  SimilarListingsResponseSchema,
  SoldChannelSchema,
  SuspendUserBodySchema,
  SuspendUserResponseSchema,
  UnreadCountDtoSchema,
  UpdateListingBodySchema,
  UpdateMeBodySchema,
  UpdateMePreferencesSchema,
  UpdateSavedSearchBodySchema,
  UploadHttpMethodSchema,
  UserDeviceDtoSchema,
  UserIdParamSchema,
  UserMeDtoSchema,
  UserModerationActionSchema,
  UserPreferencesDtoSchema,
  UserQuotasDtoSchema,
  UserVerificationRecordDtoSchema,
  VerificationRecordDtoSchema,
  VisitCustomLocationDtoSchema,
  VisitSummaryDtoSchema,
  WatchlistItemDtoSchema,
  WatchlistListingParamSchema,
  WatchRemoveResponseSchema,
  WatchUpsertResponseSchema,
} from './dto/index.js';
import {
  AgentActionKindSchema,
  AgentActionStatusSchema,
  AiJobStatusSchema,
  AiJobTypeSchema,
  AlertFrequencySchema,
  ApiTokenKindSchema,
  AppealStatusSchema,
  AuthProviderSchema,
  BoostPlanSchema,
  BoostStatusSchema,
  ConversationStatusSchema,
  DealStageSchema,
  DevicePlatformSchema,
  IdempotencyStatusSchema,
  ItemConditionSchema,
  LanguageSchema,
  ListingStatusSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  McpScopeSchema,
  MediaKindSchema,
  MediaPurposeSchema,
  MediaStatusSchema,
  MessageKindSchema,
  ModeKeySchema,
  ModerationActionTypeSchema,
  MvpCategoryKeySchema,
  MvpModeKeySchema,
  NotificationTypeSchema,
  OfferStatusSchema,
  OtpChallengeStatusSchema,
  PaymentStatusSchema,
  PriceVerdictSchema,
  QuotaTierSchema,
  RefreshTokenStateSchema,
  ReportReasonSchema,
  ReportStatusSchema,
  ReportTargetTypeSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  SortOrderSchema,
  TravelModeSchema,
  UserRoleSchema,
  UserStatusSchema,
  VerificationStatusSchema,
  VerificationTypeSchema,
  VisitStatusSchema,
} from './enums.js';
import {
  CursorQuerySchema,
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
import { registerPhase2To4OpenApi } from './openapiPhase2To4.js';

export const OPENAPI_SPEC_VERSION = '0.1.0';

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
 * Recursively sorts all object keys alphabetically while preserving array order,
 * guaranteeing byte-for-byte deterministic OpenAPI output across platforms and runs.
 */
export function canonicalSortJson<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalSortJson(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const sorted: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      sorted[k] = canonicalSortJson(v);
    }
    return sorted as T;
  }
  return value;
}

/**
 * Registers a Zod schema in `OpenAPIRegistry` AND attaches its OpenAPI `refId`
 * metadata onto the schema definition in-place so existing parent schemas
 * referencing the same Zod object emit clean `$ref: '#/components/schemas/<Name>'`
 * links instead of duplicating inline definitions.
 */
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
 * Registers all canonical Sell-Ox enums, shared value objects, envelopes,
 * CategorySchema dialect models, Phase 0 DTOs, and Phase 0 endpoints.
 */
export function createSellOxOpenApiRegistry(): OpenAPIRegistry {
  const registry = new OpenAPIRegistry();

  // Security Schemes (04 §1.3, §7.1)
  registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: '15-minute access JWT (`Bearer <jwt>`) or Personal Access Token (`Bearer sx_pat_...`).',
  });

  registry.registerComponent('securitySchemes', 'internalServiceToken', {
    type: 'apiKey',
    in: 'header',
    name: 'X-Internal-Service-Token',
    description: 'Shared `MCP_INTERNAL_SERVICE_TOKEN` for internal `mcp/` -> `api/` calls.',
  });

  // 1. Canonical Enums (00 §5 + DEC-001 PCC-05-Enums)
  registerCanonicalSchema(registry, 'MvpModeKey', MvpModeKeySchema);
  registerCanonicalSchema(registry, 'ModeKey', ModeKeySchema);
  registerCanonicalSchema(registry, 'MvpCategoryKey', MvpCategoryKeySchema);
  registerCanonicalSchema(registry, 'UserRole', UserRoleSchema);
  registerCanonicalSchema(registry, 'UserStatus', UserStatusSchema);
  registerCanonicalSchema(registry, 'AuthProvider', AuthProviderSchema);
  registerCanonicalSchema(registry, 'VerificationType', VerificationTypeSchema);
  registerCanonicalSchema(registry, 'VerificationStatus', VerificationStatusSchema);
  registerCanonicalSchema(registry, 'Language', LanguageSchema);
  registerCanonicalSchema(registry, 'DevicePlatform', DevicePlatformSchema);
  registerCanonicalSchema(registry, 'QuotaTier', QuotaTierSchema);
  registerCanonicalSchema(registry, 'IdempotencyStatus', IdempotencyStatusSchema);
  registerCanonicalSchema(registry, 'RefreshTokenState', RefreshTokenStateSchema);
  registerCanonicalSchema(registry, 'OtpChallengeStatus', OtpChallengeStatusSchema);
  registerCanonicalSchema(registry, 'ListingType', ListingTypeSchema);
  registerCanonicalSchema(registry, 'ListingStatus', ListingStatusSchema);
  registerCanonicalSchema(registry, 'ItemCondition', ItemConditionSchema);
  registerCanonicalSchema(registry, 'LocationPrecision', LocationPrecisionSchema);
  registerCanonicalSchema(registry, 'MediaKind', MediaKindSchema);
  registerCanonicalSchema(registry, 'MediaType', z.enum(MediaKindSchema.options), false);
  registerCanonicalSchema(registry, 'MediaPurpose', MediaPurposeSchema);
  registerCanonicalSchema(registry, 'MediaStatus', MediaStatusSchema);
  registerCanonicalSchema(registry, 'PriceVerdict', PriceVerdictSchema);
  registerCanonicalSchema(registry, 'TravelMode', TravelModeSchema);
  registerCanonicalSchema(registry, 'SortOrder', SortOrderSchema);
  registerCanonicalSchema(registry, 'ConversationStatus', ConversationStatusSchema);
  registerCanonicalSchema(registry, 'DealStage', DealStageSchema);
  registerCanonicalSchema(registry, 'MessageKind', MessageKindSchema);
  registerCanonicalSchema(registry, 'MessageType', z.enum(MessageKindSchema.options), false);
  registerCanonicalSchema(registry, 'OfferStatus', OfferStatusSchema);
  registerCanonicalSchema(registry, 'VisitStatus', VisitStatusSchema);
  registerCanonicalSchema(registry, 'AlertFrequency', AlertFrequencySchema);
  registerCanonicalSchema(registry, 'NotificationType', NotificationTypeSchema);
  registerCanonicalSchema(registry, 'ReportTargetType', ReportTargetTypeSchema);
  registerCanonicalSchema(registry, 'ReportReason', ReportReasonSchema);
  registerCanonicalSchema(registry, 'ReportStatus', ReportStatusSchema);
  registerCanonicalSchema(registry, 'RiskSignalType', RiskSignalTypeSchema);
  registerCanonicalSchema(registry, 'RiskLevel', RiskLevelSchema);
  registerCanonicalSchema(registry, 'ModerationActionType', ModerationActionTypeSchema);
  registerCanonicalSchema(registry, 'AppealStatus', AppealStatusSchema);
  registerCanonicalSchema(registry, 'ApiTokenKind', ApiTokenKindSchema);
  registerCanonicalSchema(registry, 'TokenKind', z.enum(ApiTokenKindSchema.options), false);
  registerCanonicalSchema(registry, 'McpScope', McpScopeSchema);
  registerCanonicalSchema(registry, 'AgentActionKind', AgentActionKindSchema);
  registerCanonicalSchema(registry, 'AgentActionStatus', AgentActionStatusSchema);
  registerCanonicalSchema(registry, 'AiJobType', AiJobTypeSchema);
  registerCanonicalSchema(registry, 'AiJobStatus', AiJobStatusSchema);
  registerCanonicalSchema(registry, 'BoostPlan', BoostPlanSchema);
  registerCanonicalSchema(registry, 'BoostStatus', BoostStatusSchema);
  registerCanonicalSchema(registry, 'PaymentStatus', PaymentStatusSchema);
  registerCanonicalSchema(registry, 'ErrorCode', ErrorCodeSchema);

  // Additional DTO Enums
  registerCanonicalSchema(registry, 'CategoryFieldType', CategoryFieldTypeSchema);
  registerCanonicalSchema(registry, 'VisibleWhenOperator', VisibleWhenOperatorSchema);
  registerCanonicalSchema(registry, 'CategoryFacetFilterType', CategoryFacetFilterTypeSchema);
  registerCanonicalSchema(registry, 'OtpPurpose', OtpPurposeSchema);
  registerCanonicalSchema(registry, 'HealthStatusValue', HealthStatusValueSchema);
  registerCanonicalSchema(registry, 'ReadinessStatusValue', ReadinessStatusValueSchema);
  registerCanonicalSchema(registry, 'SoldChannel', SoldChannelSchema);
  registerCanonicalSchema(registry, 'AllowedUploadMime', AllowedUploadMimeSchema);
  registerCanonicalSchema(registry, 'UploadHttpMethod', UploadHttpMethodSchema);
  registerCanonicalSchema(registry, 'ParsedSearchChipKind', ParsedSearchChipKindSchema);
  registerCanonicalSchema(registry, 'NlParserSource', NlParserSourceSchema);
  registerCanonicalSchema(registry, 'ConversationRoleFilter', ConversationRoleFilterSchema);
  registerCanonicalSchema(registry, 'SendMessageKind', SendMessageKindSchema);
  registerCanonicalSchema(registry, 'GrievanceCategory', GrievanceCategorySchema);
  registerCanonicalSchema(registry, 'GrievanceStatus', GrievanceStatusSchema);
  registerCanonicalSchema(registry, 'PublicUserListingsStatus', PublicUserListingsStatusSchema);
  registerCanonicalSchema(registry, 'Phase1McpReadScope', Phase1McpReadScopeSchema);
  registerCanonicalSchema(registry, 'McpAuditStatus', McpAuditStatusSchema);
  registerCanonicalSchema(registry, 'McpServerHealth', McpServerHealthSchema);
  registerCanonicalSchema(registry, 'ModerationQueueFilterKind', ModerationQueueFilterKindSchema);
  registerCanonicalSchema(registry, 'ListingModerationAction', ListingModerationActionSchema);
  registerCanonicalSchema(registry, 'UserModerationAction', UserModerationActionSchema);

  // 2. Shared Value Objects, Errors & Envelopes (00 §8, 04 §1.4–1.7)
  registerCanonicalSchema(registry, 'LocalizedText', LocalizedTextSchema);
  registerCanonicalSchema(registry, 'GeoPoint', GeoPointSchema);
  registerCanonicalSchema(registry, 'GeoPolygon', GeoPolygonSchema);
  registerCanonicalSchema(registry, 'PricePerUnitDisplay', PricePerUnitDisplaySchema);
  registerCanonicalSchema(registry, 'PriceDisplay', PriceDisplaySchema);
  registerCanonicalSchema(registry, 'FairPriceBand', FairPriceBandSchema);
  registerCanonicalSchema(registry, 'PaginationMeta', PaginationMetaSchema);
  registerCanonicalSchema(registry, 'ResponseMeta', ResponseMetaSchema);
  registerCanonicalSchema(registry, 'ApiErrorDetail', ApiErrorDetailSchema);
  registerCanonicalSchema(registry, 'ApiErrorBody', ApiErrorBodySchema);
  registerCanonicalSchema(registry, 'ApiErrorEnvelope', ApiErrorEnvelopeSchema);

  // 3. Category Schema Dialect DTOs (04 §1.7, §2.3)
  registerCanonicalSchema(registry, 'CategoryFieldOption', CategoryFieldOptionSchema);
  registerCanonicalSchema(registry, 'CategoryFieldUnit', CategoryFieldUnitSchema);
  registerCanonicalSchema(registry, 'CategoryFieldValidation', CategoryFieldValidationSchema);
  registerCanonicalSchema(registry, 'CategoryVisibleWhen', CategoryVisibleWhenSchema);
  registerCanonicalSchema(registry, 'CategoryFacetPreset', CategoryFacetPresetSchema);
  registerCanonicalSchema(registry, 'CategoryFieldFacetConfig', CategoryFieldFacetConfigSchema);
  registerCanonicalSchema(registry, 'CategoryFacetConfig', CategoryFacetConfigSchema);
  registerCanonicalSchema(registry, 'CategoryFieldUiHint', CategoryFieldUiHintSchema);
  registerCanonicalSchema(registry, 'CategoryFieldDef', CategoryFieldDefSchema);
  registerCanonicalSchema(registry, 'CategoryCardSlot', CategoryCardSlotSchema);
  registerCanonicalSchema(registry, 'CategoryDetailSection', CategoryDetailSectionSchema);
  registerCanonicalSchema(registry, 'CategorySellStep', CategorySellStepSchema);
  registerCanonicalSchema(registry, 'CategoryMapPinTemplate', CategoryMapPinTemplateSchema);
  registerCanonicalSchema(registry, 'CategorySchemaDto', CategorySchemaDtoSchema);

  // 4. Health, Meta, Legal, Modes, Categories & Localities DTOs
  registerCanonicalSchema(registry, 'HealthStatusDto', HealthStatusDtoSchema);
  registerCanonicalSchema(registry, 'ReadinessCheckItemDto', ReadinessCheckItemDtoSchema);
  registerCanonicalSchema(registry, 'ReadinessChecksDto', ReadinessChecksDtoSchema);
  registerCanonicalSchema(registry, 'ReadinessStatusDto', ReadinessStatusDtoSchema);
  registerCanonicalSchema(registry, 'PlatformVersionMapDto', PlatformVersionMapDtoSchema);
  registerCanonicalSchema(registry, 'MetaMapConfigDto', MetaMapConfigDtoSchema);
  registerCanonicalSchema(registry, 'MetaServiceAreaDto', MetaServiceAreaDtoSchema);
  registerCanonicalSchema(registry, 'MetaFeatureFlagsDto', MetaFeatureFlagsDtoSchema);
  registerCanonicalSchema(registry, 'MetaLimitsDto', MetaLimitsDtoSchema);
  registerCanonicalSchema(registry, 'MetaVersionDto', MetaVersionDtoSchema);
  registerCanonicalSchema(registry, 'LegalDocumentLinkDto', LegalDocumentLinkDtoSchema);
  registerCanonicalSchema(registry, 'GrievanceOfficerDto', GrievanceOfficerDtoSchema);
  registerCanonicalSchema(registry, 'MetaLegalDto', MetaLegalDtoSchema);
  registerCanonicalSchema(registry, 'ModeSummaryDto', ModeSummaryDtoSchema);
  registerCanonicalSchema(registry, 'CategoryNodeDto', CategoryNodeDtoSchema);
  registerCanonicalSchema(registry, 'LocalitySearchQuery', LocalitySearchQuerySchema);
  registerCanonicalSchema(registry, 'LocalityDto', LocalityDtoSchema);

  // 5. Auth & Session DTOs
  registerCanonicalSchema(registry, 'OtpRequestBody', OtpRequestBodySchema);
  registerCanonicalSchema(registry, 'OtpRequestResponse', OtpRequestResponseSchema);
  registerCanonicalSchema(registry, 'OtpVerifyBody', OtpVerifyBodySchema);
  registerCanonicalSchema(registry, 'GoogleAuthBody', GoogleAuthBodySchema);
  registerCanonicalSchema(registry, 'AuthSessionUser', AuthSessionUserSchema);
  registerCanonicalSchema(registry, 'AuthSessionResponse', AuthSessionResponseSchema);
  registerCanonicalSchema(registry, 'RefreshBody', RefreshBodySchema);
  registerCanonicalSchema(registry, 'RefreshResponse', RefreshResponseSchema);
  registerCanonicalSchema(registry, 'LogoutBody', LogoutBodySchema);
  registerCanonicalSchema(registry, 'LogoutResponse', LogoutResponseSchema);

  // 6. Me, Profile, Quotas, Devices & Stats DTOs
  registerCanonicalSchema(registry, 'UserVerificationRecordDto', UserVerificationRecordDtoSchema);
  registerCanonicalSchema(registry, 'QuietHoursConfig', QuietHoursConfigSchema);
  registerCanonicalSchema(registry, 'UserPreferencesDto', UserPreferencesDtoSchema);
  registerCanonicalSchema(registry, 'UserQuotasDto', UserQuotasDtoSchema);
  registerCanonicalSchema(registry, 'UserMeDto', UserMeDtoSchema);
  registerCanonicalSchema(registry, 'UpdateMePreferences', UpdateMePreferencesSchema);
  registerCanonicalSchema(registry, 'UpdateMeBody', UpdateMeBodySchema);
  registerCanonicalSchema(registry, 'RegisterDeviceBody', RegisterDeviceBodySchema);
  registerCanonicalSchema(registry, 'UserDeviceDto', UserDeviceDtoSchema);
  registerCanonicalSchema(registry, 'DeleteDeviceResponse', DeleteDeviceResponseSchema);
  registerCanonicalSchema(registry, 'DeleteMeBody', DeleteMeBodySchema);
  registerCanonicalSchema(registry, 'DeleteMeResponse', DeleteMeResponseSchema);
  registerCanonicalSchema(registry, 'SellerStatsSummaryDto', SellerStatsSummaryDtoSchema);

  // 7. Listings & Media DTOs
  registerCanonicalSchema(registry, 'MediaVariants', MediaVariantsSchema);
  registerCanonicalSchema(registry, 'ListingMediaDto', ListingMediaDtoSchema);
  registerCanonicalSchema(registry, 'SellerPublicDto', SellerPublicDtoSchema);
  registerCanonicalSchema(registry, 'ListingSellerSummaryDto', ListingSellerSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ListingCardSpecDto', ListingCardSpecDtoSchema);
  registerCanonicalSchema(registry, 'SellerListingTelemetryDto', SellerListingTelemetryDtoSchema);
  registerCanonicalSchema(registry, 'ListingCardDto', ListingCardDtoSchema);
  registerCanonicalSchema(registry, 'ListingRiskNoticeDto', ListingRiskNoticeDtoSchema);
  registerCanonicalSchema(registry, 'ListingStatsSummaryDto', ListingStatsSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ListingViewerContextDto', ListingViewerContextDtoSchema);
  registerCanonicalSchema(registry, 'ListingDetailDto', ListingDetailDtoSchema);
  registerCanonicalSchema(registry, 'CreateListingDraftBody', CreateListingDraftBodySchema);
  registerCanonicalSchema(registry, 'UpdateListingBody', UpdateListingBodySchema);
  registerCanonicalSchema(registry, 'PublishListingBody', PublishListingBodySchema);
  registerCanonicalSchema(registry, 'MarkSoldBody', MarkSoldBodySchema);
  registerCanonicalSchema(registry, 'ReserveListingBody', ReserveListingBodySchema);
  registerCanonicalSchema(registry, 'ListingStatusChangeResponse', ListingStatusChangeResponseSchema);
  registerCanonicalSchema(registry, 'RecordListingViewResponse', RecordListingViewResponseSchema);
  registerCanonicalSchema(registry, 'SimilarListingsResponse', SimilarListingsResponseSchema);
  registerCanonicalSchema(registry, 'CompareAttributeRowDto', CompareAttributeRowDtoSchema);
  registerCanonicalSchema(registry, 'ComparePriceSummaryDto', ComparePriceSummaryDtoSchema);
  registerCanonicalSchema(registry, 'CompareListingsResponse', CompareListingsResponseSchema);
  registerCanonicalSchema(registry, 'PresignUploadBody', PresignUploadBodySchema);
  registerCanonicalSchema(registry, 'PresignUploadResponse', PresignUploadResponseSchema);
  registerCanonicalSchema(registry, 'CompleteUploadBody', CompleteUploadBodySchema);
  registerCanonicalSchema(registry, 'CompleteUploadResponse', CompleteUploadResponseSchema);
  registerCanonicalSchema(registry, 'DeleteMediaResponse', DeleteMediaResponseSchema);
  registerCanonicalSchema(registry, 'ReorderMediaBody', ReorderMediaBodySchema);

  // 8. Phase 1 Search, Map Viewport, Feed, NL Parse & Market Stats DTOs (04 §2.4)
  registerCanonicalSchema(registry, 'GeoBoundsDto', GeoBoundsDtoSchema);
  registerCanonicalSchema(registry, 'AttributeRangeFilter', AttributeRangeFilterSchema);
  registerCanonicalSchema(registry, 'MapClusterDto', MapClusterDtoSchema);
  registerCanonicalSchema(registry, 'MapPinDto', MapPinDtoSchema);
  registerCanonicalSchema(registry, 'MapViewportResponse', MapViewportResponseSchema);
  registerCanonicalSchema(registry, 'SearchListingsMetaDto', SearchListingsMetaDtoSchema);
  registerCanonicalSchema(registry, 'SearchListingsResponse', SearchListingsResponseSchema);
  registerCanonicalSchema(registry, 'FeedRailDto', FeedRailDtoSchema);
  registerCanonicalSchema(registry, 'FeedResponse', FeedResponseSchema);
  registerCanonicalSchema(registry, 'NlSearchParseBody', NlSearchParseBodySchema);
  registerCanonicalSchema(registry, 'ParsedSearchChip', ParsedSearchChipSchema);
  registerCanonicalSchema(registry, 'NlParsedLocationDto', NlParsedLocationDtoSchema);
  registerCanonicalSchema(registry, 'NlParsedFiltersDto', NlParsedFiltersDtoSchema);
  registerCanonicalSchema(registry, 'NlSearchParseResponse', NlSearchParseResponseSchema);
  registerCanonicalSchema(registry, 'MarketStatsPricePerUnitDto', MarketStatsPricePerUnitDtoSchema);
  registerCanonicalSchema(registry, 'MarketStatsDto', MarketStatsDtoSchema);

  // 9. Phase 1 Deals — Conversations, Messages & Offer/Visit Summaries (04 §2.7)
  registerCanonicalSchema(registry, 'CreateConversationBody', CreateConversationBodySchema);
  registerCanonicalSchema(registry, 'OfferSummaryDto', OfferSummaryDtoSchema);
  registerCanonicalSchema(registry, 'SafeMeetSpotSummaryDto', SafeMeetSpotSummaryDtoSchema);
  registerCanonicalSchema(registry, 'VisitCustomLocationDto', VisitCustomLocationDtoSchema);
  registerCanonicalSchema(registry, 'VisitSummaryDto', VisitSummaryDtoSchema);
  registerCanonicalSchema(registry, 'MessageRiskWarningDto', MessageRiskWarningDtoSchema);
  registerCanonicalSchema(registry, 'MessageDto', MessageDtoSchema);
  registerCanonicalSchema(registry, 'ConversationListingSummaryDto', ConversationListingSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ConversationCounterpartDto', ConversationCounterpartDtoSchema);
  registerCanonicalSchema(registry, 'ConversationSummaryDto', ConversationSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ConversationDetailDto', ConversationDetailDtoSchema);
  registerCanonicalSchema(registry, 'SendMessageBody', SendMessageBodySchema);
  registerCanonicalSchema(registry, 'MarkConversationReadBody', MarkConversationReadBodySchema);
  registerCanonicalSchema(registry, 'MarkConversationReadResponse', MarkConversationReadResponseSchema);
  registerCanonicalSchema(registry, 'ArchiveConversationBody', ArchiveConversationBodySchema);
  registerCanonicalSchema(registry, 'ArchiveConversationResponse', ArchiveConversationResponseSchema);

  // 10. Phase 1 Alerts — Watchlist, Saved Searches & Notifications (04 §2.8)
  registerCanonicalSchema(registry, 'WatchlistItemDto', WatchlistItemDtoSchema);
  registerCanonicalSchema(registry, 'WatchUpsertResponse', WatchUpsertResponseSchema);
  registerCanonicalSchema(registry, 'WatchRemoveResponse', WatchRemoveResponseSchema);
  registerCanonicalSchema(registry, 'CreateSavedSearchBody', CreateSavedSearchBodySchema);
  registerCanonicalSchema(registry, 'UpdateSavedSearchBody', UpdateSavedSearchBodySchema);
  registerCanonicalSchema(registry, 'SavedSearchDto', SavedSearchDtoSchema);
  registerCanonicalSchema(registry, 'DeleteSavedSearchResponse', DeleteSavedSearchResponseSchema);
  registerCanonicalSchema(registry, 'NotificationDto', NotificationDtoSchema);
  registerCanonicalSchema(registry, 'MarkNotificationsReadBody', MarkNotificationsReadBodySchema);
  registerCanonicalSchema(registry, 'MarkNotificationsReadResponse', MarkNotificationsReadResponseSchema);
  registerCanonicalSchema(registry, 'UnreadCountDto', UnreadCountDtoSchema);

  // 11. Phase 1 Trust — Verification, Reports, Blocks, Grievances & Public Profiles (04 §2.8–2.9, §2.11)
  registerCanonicalSchema(registry, 'EmailVerificationRequestBody', EmailVerificationRequestBodySchema);
  registerCanonicalSchema(registry, 'EmailVerificationRequestResponse', EmailVerificationRequestResponseSchema);
  registerCanonicalSchema(registry, 'EmailVerificationVerifyBody', EmailVerificationVerifyBodySchema);
  registerCanonicalSchema(registry, 'VerificationRecordDto', VerificationRecordDtoSchema);
  registerCanonicalSchema(registry, 'CreateReportBody', CreateReportBodySchema);
  registerCanonicalSchema(registry, 'ReportDto', ReportDtoSchema);
  registerCanonicalSchema(registry, 'BlockActionResponse', BlockActionResponseSchema);
  registerCanonicalSchema(registry, 'BlockUserDto', BlockUserDtoSchema);
  registerCanonicalSchema(registry, 'CreateGrievanceBody', CreateGrievanceBodySchema);
  registerCanonicalSchema(registry, 'GrievanceTicketDto', GrievanceTicketDtoSchema);
  registerCanonicalSchema(registry, 'PublicUserProfileDto', PublicUserProfileDtoSchema);

  // 12. Phase 1 MCP AI Connect — PATs, Audit Log & Status (04 §2.12)
  registerCanonicalSchema(registry, 'CreatePatTokenBody', CreatePatTokenBodySchema);
  registerCanonicalSchema(registry, 'PatTokenSummaryDto', PatTokenSummaryDtoSchema);
  registerCanonicalSchema(registry, 'CreatedPatTokenResponse', CreatedPatTokenResponseSchema);
  registerCanonicalSchema(registry, 'RevokePatTokenResponse', RevokePatTokenResponseSchema);
  registerCanonicalSchema(registry, 'RevokeAllPatTokensResponse', RevokeAllPatTokensResponseSchema);
  registerCanonicalSchema(registry, 'McpAuditEntryDto', McpAuditEntryDtoSchema);
  registerCanonicalSchema(registry, 'McpQuotaSummaryDto', McpQuotaSummaryDtoSchema);
  registerCanonicalSchema(registry, 'McpStatusDto', McpStatusDtoSchema);

  // 13. Phase 1 Admin & Moderation — Queue, Moderate, Suspend & Metrics (04 §2.14)
  registerCanonicalSchema(registry, 'ModerationRiskSignalSummaryDto', ModerationRiskSignalSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ModerationReportSummaryDto', ModerationReportSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ModerationSellerSummaryDto', ModerationSellerSummaryDtoSchema);
  registerCanonicalSchema(registry, 'ModerationListingSnapshotDto', ModerationListingSnapshotDtoSchema);
  registerCanonicalSchema(registry, 'ModerationQueueItemDto', ModerationQueueItemDtoSchema);
  registerCanonicalSchema(registry, 'ModerateListingBody', ModerateListingBodySchema);
  registerCanonicalSchema(registry, 'ModerateListingResponse', ModerateListingResponseSchema);
  registerCanonicalSchema(registry, 'SuspendUserBody', SuspendUserBodySchema);
  registerCanonicalSchema(registry, 'SuspendUserResponse', SuspendUserResponseSchema);
  registerCanonicalSchema(registry, 'AdminMetricsDto', AdminMetricsDtoSchema);

  // ==========================================================================
  // Phase 0 & Core Endpoint Registrations
  // ==========================================================================

  // Health & Readiness
  registry.registerPath({
    method: 'get',
    path: '/health',
    operationId: 'getHealth',
    tags: ['Health'],
    summary: 'Liveness probe',
    responses: {
      200: jsonResponse(
        'Process liveness status',
        createSuccessEnvelopeSchema(HealthStatusDtoSchema),
      ),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/readyz',
    operationId: 'getReadiness',
    tags: ['Health'],
    summary: 'Readiness probe (Postgres, Redis, S3/R2)',
    responses: {
      200: jsonResponse(
        'All upstream dependencies are reachable',
        createSuccessEnvelopeSchema(ReadinessStatusDtoSchema),
      ),
      ...errorResponses([503]),
    },
  });

  // Meta & Config
  registry.registerPath({
    method: 'get',
    path: '/v1/meta/version',
    operationId: 'getMetaVersion',
    tags: ['Config'],
    summary: 'Client bootstrap version gates, map tile URLs, feature flags, and limits',
    request: {
      query: MetaVersionQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Bootstrap configuration payload',
        createSuccessEnvelopeSchema(MetaVersionDtoSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/meta/legal',
    operationId: 'getMetaLegal',
    tags: ['Config'],
    summary: 'Bilingual DPDP Privacy Policy, Terms of Service, and IT Rules 2021 Grievance Officer metadata',
    responses: {
      200: jsonResponse(
        'Bilingual legal & statutory Grievance Officer contact payload',
        createSuccessEnvelopeSchema(MetaLegalDtoSchema),
      ),
      ...errorResponses([429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/modes',
    operationId: 'listModes',
    tags: ['Config'],
    summary: 'List marketplace modes (`en` + `ml`)',
    request: {
      query: ModesQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Mode list ordered by displayOrder',
        createSuccessEnvelopeSchema(z.array(ModeSummaryDtoSchema)),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/categories',
    operationId: 'listCategories',
    tags: ['Config'],
    summary: 'List leaf categories filtered by optional mode',
    request: {
      query: CategoriesQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Enabled category nodes',
        createSuccessEnvelopeSchema(z.array(CategoryNodeDtoSchema)),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/categories/{key}/schema',
    operationId: 'getCategorySchema',
    tags: ['Config'],
    summary: 'Fetch dynamic schema dialect (fields, facets, cardSlots, sellSteps) for a category',
    request: {
      params: CategoryKeyParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Category schema definition',
        createSuccessEnvelopeSchema(CategorySchemaDtoSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/localities/search',
    operationId: 'searchLocalities',
    tags: ['Config'],
    summary: 'Gazetteer locality search supporting English, Malayalam, and Manglish aliases',
    request: {
      query: LocalitySearchQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Matching localities',
        createSuccessEnvelopeSchema(z.array(LocalityDtoSchema)),
      ),
      ...errorResponses([400, 429]),
    },
  });

  // Auth
  registry.registerPath({
    method: 'post',
    path: '/v1/auth/otp/request',
    operationId: 'requestOtp',
    tags: ['Auth'],
    summary: 'Request a 6-digit phone OTP challenge',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: OtpRequestBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'OTP challenge created',
        createSuccessEnvelopeSchema(OtpRequestResponseSchema),
      ),
      ...errorResponses([400, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/auth/otp/verify',
    operationId: 'verifyOtp',
    tags: ['Auth'],
    summary: 'Verify a 6-digit phone OTP and issue access + rotating refresh tokens',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: OtpVerifyBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Authenticated session tokens and user summary',
        createSuccessEnvelopeSchema(AuthSessionResponseSchema),
      ),
      ...errorResponses([400, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/auth/google',
    operationId: 'signInWithGoogle',
    tags: ['Auth'],
    summary: 'Authenticate with a Google OAuth ID token',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: GoogleAuthBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Authenticated session tokens and user summary',
        createSuccessEnvelopeSchema(AuthSessionResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/auth/refresh',
    operationId: 'refreshAuthTokens',
    tags: ['Auth'],
    summary: 'Rotate refresh token and issue a fresh 15-minute access JWT',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: RefreshBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Rotated token pair',
        createSuccessEnvelopeSchema(RefreshResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/auth/logout',
    operationId: 'logout',
    tags: ['Auth'],
    security: [{ bearerAuth: [] }],
    summary: 'Revoke current refresh token family (or all user sessions) and detach push device',
    request: {
      body: {
        required: false,
        content: {
          'application/json': { schema: LogoutBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Session logged out',
        createSuccessEnvelopeSchema(LogoutResponseSchema),
      ),
      ...errorResponses([401]),
    },
  });

  // Me
  registry.registerPath({
    method: 'get',
    path: '/v1/me',
    operationId: 'getMe',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Fetch authenticated user profile, verifications, preferences, and quotas',
    responses: {
      200: jsonResponse(
        'Current user profile',
        createSuccessEnvelopeSchema(UserMeDtoSchema),
      ),
      ...errorResponses([401, 403]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/me',
    operationId: 'updateMe',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Update display name, avatar, language, or user preferences',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateMeBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated user profile',
        createSuccessEnvelopeSchema(UserMeDtoSchema),
      ),
      ...errorResponses([400, 401, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/me',
    operationId: 'deleteMe',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Soft-delete account and schedule DPDP data erasure',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: DeleteMeBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Account marked DELETED with purge timestamp',
        createSuccessEnvelopeSchema(DeleteMeResponseSchema),
      ),
      ...errorResponses([400, 401, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/me/devices',
    operationId: 'registerDevice',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Register or update FCM/APNs push token and device locale',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: RegisterDeviceBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Registered push device',
        createSuccessEnvelopeSchema(UserDeviceDtoSchema),
      ),
      ...errorResponses([400, 401, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/me/devices/{id}',
    operationId: 'deleteDevice',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Deregister a push notification device',
    request: {
      params: MediaIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Device removed',
        createSuccessEnvelopeSchema(DeleteDeviceResponseSchema),
      ),
      ...errorResponses([401, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/listings',
    operationId: 'listMyListings',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Paginated seller dashboard listings with telemetry',
    request: {
      query: MeListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated seller listings',
        createSuccessEnvelopeSchema(z.array(ListingCardDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/stats',
    operationId: 'getMySellerStats',
    tags: ['Me'],
    security: [{ bearerAuth: [] }],
    summary: 'Aggregate seller dashboard statistics and quota usage',
    request: {
      query: SellerStatsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Seller summary telemetry',
        createSuccessEnvelopeSchema(SellerStatsSummaryDtoSchema),
      ),
      ...errorResponses([400, 401]),
    },
  });

  // Listings (static `/v1/listings/compare` registered before `/v1/listings/{id}` per 04 §2.5)
  registry.registerPath({
    method: 'post',
    path: '/v1/listings',
    operationId: 'createListingDraft',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Create a new listing in DRAFT status',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateListingDraftBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created listing draft',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/listings/compare',
    operationId: 'compareListings',
    tags: ['Listings'],
    summary: 'Side-by-side comparison matrix for 2 to 6 listings',
    request: {
      query: CompareListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Normalized attribute & price comparison table',
        createSuccessEnvelopeSchema(CompareListingsResponseSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/listings/{id}',
    operationId: 'getListingDetail',
    tags: ['Listings'],
    summary: 'Fetch listing detail by UUID or publicCode (`SX-XXXXXX`)',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Listing detail with publicPoint (never private location when APPROXIMATE)',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([403, 404]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/listings/{id}',
    operationId: 'updateListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Update a listing draft or active listing',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateListingBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated listing detail',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/publish',
    operationId: 'publishListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Validate category schema & service boundary and transition listing to ACTIVE/PENDING_REVIEW',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: PublishListingBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Published listing detail',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/pause',
    operationId: 'pauseListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Reversibly pause an ACTIVE listing (`PAUSED` per DEC-001 REC-05)',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Paused listing status',
        createSuccessEnvelopeSchema(ListingStatusChangeResponseSchema),
      ),
      ...errorResponses([401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/mark-sold',
    operationId: 'markListingSold',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Transition an ACTIVE or RESERVED listing to SOLD',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: MarkSoldBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Sold listing detail',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/reserve',
    operationId: 'reserveListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Transition an ACTIVE listing to RESERVED for a buyer conversation',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: ReserveListingBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Reserved listing detail',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/renew',
    operationId: 'renewListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Renew an EXPIRED or expiring listing for another validity window',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Renewed listing detail',
        createSuccessEnvelopeSchema(ListingDetailDtoSchema),
      ),
      ...errorResponses([401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/listings/{id}',
    operationId: 'deleteListing',
    tags: ['Listings'],
    security: [{ bearerAuth: [] }],
    summary: 'Soft-delete a listing (`status = REMOVED`)',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Removed listing status',
        createSuccessEnvelopeSchema(ListingStatusChangeResponseSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/listings/{id}/view',
    operationId: 'recordListingView',
    tags: ['Listings'],
    summary: 'Record a deduplicated listing detail view impression',
    request: {
      params: ListingIdOrCodeParamSchema,
    },
    responses: {
      200: jsonResponse(
        'View count acknowledgement',
        createSuccessEnvelopeSchema(RecordListingViewResponseSchema),
      ),
      ...errorResponses([404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/listings/{id}/similar',
    operationId: 'getSimilarListings',
    tags: ['Listings'],
    summary: 'Fetch nearby similar and cheaper comparable listings',
    request: {
      params: ListingIdOrCodeParamSchema,
      query: SimilarListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Similar and cheaper nearby listing cards',
        createSuccessEnvelopeSchema(SimilarListingsResponseSchema),
      ),
      ...errorResponses([400, 404]),
    },
  });

  // Media
  registry.registerPath({
    method: 'post',
    path: '/v1/media/upload-url',
    operationId: 'presignMediaUpload',
    tags: ['Media'],
    security: [{ bearerAuth: [] }],
    summary: 'Issue a direct-to-R2/MinIO presigned PUT URL (zero binary proxying through API)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: PresignUploadBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Presigned upload target and signed headers',
        createSuccessEnvelopeSchema(PresignUploadResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 409, 413, 415, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/media/{id}/complete',
    operationId: 'completeMediaUpload',
    tags: ['Media'],
    security: [{ bearerAuth: [] }],
    summary: 'Confirm R2 PUT upload completion and enqueue Sharp EXIF-stripping pipeline',
    request: {
      params: MediaIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: CompleteUploadBodySchema },
        },
      },
    },
    responses: {
      202: jsonResponse(
        'Media moved to PROCESSING queue',
        createSuccessEnvelopeSchema(CompleteUploadResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/media/{id}',
    operationId: 'deleteMedia',
    tags: ['Media'],
    security: [{ bearerAuth: [] }],
    summary: 'Delete an uploaded media item',
    request: {
      params: MediaIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Media deleted',
        createSuccessEnvelopeSchema(DeleteMediaResponseSchema),
      ),
      ...errorResponses([401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/listings/{id}/media/order',
    operationId: 'reorderListingMedia',
    tags: ['Media'],
    security: [{ bearerAuth: [] }],
    summary: 'Reorder media items attached to a listing',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: ReorderMediaBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Reordered listing media array',
        createSuccessEnvelopeSchema(z.array(ListingMediaDtoSchema)),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  // ==========================================================================
  // Phase 1 Endpoint Registrations (04 §2.4, §2.7–2.9, §2.11–2.12, §2.14)
  // ==========================================================================

  // Search, Map Viewport, Discovery Feed & Baseline Market Stats (04 §2.4)
  registry.registerPath({
    method: 'get',
    path: '/v1/map/listings',
    operationId: 'getMapViewportListings',
    tags: ['Search & Map'],
    summary: 'Clustered Explore map viewport pins and clusters (strict publicLocation projection, <=200 items)',
    request: {
      query: MapViewportQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Viewport clusters and fuzzed public map pins',
        createSuccessEnvelopeSchema(MapViewportResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/search',
    operationId: 'searchListings',
    tags: ['Search & Map'],
    summary: 'Structured spatial, keyword, and schema-attribute listing search with cursor pagination',
    request: {
      query: SearchListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Cursor-paginated search listing cards',
        SearchListingsResponseSchema,
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/feed',
    operationId: 'getDiscoveryFeed',
    tags: ['Search & Map'],
    summary: 'Hyperlocal discovery feed rails (new near you, recent price drops, recently viewed)',
    request: {
      query: FeedQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Discovery feed rails',
        createSuccessEnvelopeSchema(FeedResponseSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/search/parse',
    operationId: 'parseNaturalLanguageSearch',
    tags: ['Search & Map'],
    summary: 'Parse English, Malayalam, or Manglish query into editable filter chips and structured search intent',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: NlSearchParseBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Parsed search filters, removable UI chips, and explanation lines',
        createSuccessEnvelopeSchema(NlSearchParseResponseSchema),
      ),
      ...errorResponses([400, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/intel/market-stats',
    operationId: 'getMarketStats',
    tags: ['Intelligence'],
    summary: 'Baseline category market statistics (P25/median/P75 INR, sample count, avg days on market)',
    request: {
      query: MarketStatsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Aggregated market segment statistics',
        createSuccessEnvelopeSchema(MarketStatsDtoSchema),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  // Conversations & Realtime Messages (04 §2.7)
  registry.registerPath({
    method: 'get',
    path: '/v1/conversations',
    operationId: 'listConversations',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'List buyer/seller deal conversations ordered by lastMessageAt descending',
    request: {
      query: ConversationsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated conversation summaries',
        createSuccessEnvelopeSchema(z.array(ConversationSummaryDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations',
    operationId: 'createOrOpenConversation',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Start or open a buyer-seller conversation for an active listing',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateConversationBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Existing open conversation',
        createSuccessEnvelopeSchema(ConversationDetailDtoSchema),
      ),
      201: jsonResponse(
        'Newly created conversation',
        createSuccessEnvelopeSchema(ConversationDetailDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/conversations/{id}',
    operationId: 'getConversation',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Fetch conversation detail for an authorized participant',
    request: {
      params: ConversationIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Conversation detail',
        createSuccessEnvelopeSchema(ConversationDetailDtoSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/conversations/{id}/messages',
    operationId: 'listConversationMessages',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Paginate message history (`cursor`) or backfill missed messages after reconnect (`after`)',
    request: {
      params: ConversationIdParamSchema,
      query: MessagesQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated conversation messages',
        createSuccessEnvelopeSchema(z.array(MessageDtoSchema)),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/messages',
    operationId: 'sendConversationMessage',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Send a TEXT or IMAGE chat message (`Idempotency-Key` supported, 60 msg/min cap)',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: SendMessageBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Persisted chat message',
        createSuccessEnvelopeSchema(MessageDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/read',
    operationId: 'markConversationRead',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Mark conversation messages read up to `lastReadMessageId`',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: MarkConversationReadBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated unread count acknowledgement',
        createSuccessEnvelopeSchema(MarkConversationReadResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/conversations/{id}/archive',
    operationId: 'archiveConversation',
    tags: ['Conversations'],
    security: [{ bearerAuth: [] }],
    summary: 'Archive or unarchive a conversation for the calling participant',
    request: {
      params: ConversationIdParamSchema,
      body: {
        required: false,
        content: {
          'application/json': { schema: ArchiveConversationBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated participant archive flag',
        createSuccessEnvelopeSchema(ArchiveConversationResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404]),
    },
  });

  // Watchlist, Saved Searches & Notifications (04 §2.8)
  registry.registerPath({
    method: 'get',
    path: '/v1/watchlist',
    operationId: 'listWatchlist',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'List watched listings with live price-drop deltas',
    request: {
      query: CursorQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated watchlist entries',
        createSuccessEnvelopeSchema(z.array(WatchlistItemDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'put',
    path: '/v1/watchlist/{listingId}',
    operationId: 'upsertWatchlistItem',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'Idempotently watch a listing and snapshot its current price',
    request: {
      params: WatchlistListingParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Watched listing record',
        createSuccessEnvelopeSchema(WatchUpsertResponseSchema),
      ),
      ...errorResponses([401, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/watchlist/{listingId}',
    operationId: 'removeWatchlistItem',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'Remove a listing from the authenticated user watchlist',
    request: {
      params: WatchlistListingParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Watchlist removal confirmation',
        createSuccessEnvelopeSchema(WatchRemoveResponseSchema),
      ),
      ...errorResponses([401, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/saved-searches',
    operationId: 'listSavedSearches',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'List saved search alerts (quota: 25 Free / 100 Pro per DEC-001)',
    responses: {
      200: jsonResponse(
        'Saved searches owned by caller',
        createSuccessEnvelopeSchema(z.array(SavedSearchDtoSchema)),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/saved-searches',
    operationId: 'createSavedSearch',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'Create a spatial + attribute saved search alert (max 25 Free / 100 Pro)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateSavedSearchBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created saved search alert',
        createSuccessEnvelopeSchema(SavedSearchDtoSchema),
      ),
      ...errorResponses([400, 401, 429]),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: '/v1/saved-searches/{id}',
    operationId: 'updateSavedSearch',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'Update saved search name, filters, alertFrequency, or isPaused state',
    request: {
      params: SavedSearchIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: UpdateSavedSearchBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated saved search alert',
        createSuccessEnvelopeSchema(SavedSearchDtoSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/saved-searches/{id}',
    operationId: 'deleteSavedSearch',
    tags: ['Alerts & Watchlist'],
    security: [{ bearerAuth: [] }],
    summary: 'Soft-delete a saved search alert and stop match notifications',
    request: {
      params: SavedSearchIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Deleted saved search confirmation',
        createSuccessEnvelopeSchema(DeleteSavedSearchResponseSchema),
      ),
      ...errorResponses([401, 403, 404]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/notifications',
    operationId: 'listNotifications',
    tags: ['Notifications'],
    security: [{ bearerAuth: [] }],
    summary: 'Cursor-paginated in-app notifications',
    request: {
      query: NotificationsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated notifications',
        createSuccessEnvelopeSchema(z.array(NotificationDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/notifications/read',
    operationId: 'markNotificationsRead',
    tags: ['Notifications'],
    security: [{ bearerAuth: [] }],
    summary: 'Mark selected notifications (or `{ all: true }`) as read',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: MarkNotificationsReadBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Marked notification count and remaining unread count',
        createSuccessEnvelopeSchema(MarkNotificationsReadResponseSchema),
      ),
      ...errorResponses([400, 401, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/notifications/unread-count',
    operationId: 'getUnreadCounts',
    tags: ['Notifications'],
    security: [{ bearerAuth: [] }],
    summary: 'Fetch badge counters for unread notifications, pending agent actions, and unread messages',
    responses: {
      200: jsonResponse(
        'Unread badge counters',
        createSuccessEnvelopeSchema(UnreadCountDtoSchema),
      ),
      ...errorResponses([401]),
    },
  });

  // Verification, Public Users, Blocks, Reports & Grievances (04 §2.8–2.9, §2.11, 11 §10.4)
  registry.registerPath({
    method: 'get',
    path: '/v1/me/verifications',
    operationId: 'listMyVerifications',
    tags: ['Verification'],
    security: [{ bearerAuth: [] }],
    summary: 'List caller verification records with masked targets (zero raw PII)',
    responses: {
      200: jsonResponse(
        'Caller verification records',
        createSuccessEnvelopeSchema(z.array(VerificationRecordDtoSchema)),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/verification/email/request',
    operationId: 'requestEmailVerification',
    tags: ['Verification'],
    security: [{ bearerAuth: [] }],
    summary: 'Request a 6-digit email verification OTP challenge',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: EmailVerificationRequestBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Email verification challenge issued',
        createSuccessEnvelopeSchema(EmailVerificationRequestResponseSchema),
      ),
      ...errorResponses([400, 401, 409, 429, 503]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/verification/email/verify',
    operationId: 'verifyEmailVerification',
    tags: ['Verification'],
    security: [{ bearerAuth: [] }],
    summary: 'Verify a 6-digit email OTP code and grant EMAIL verification badge',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: EmailVerificationVerifyBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Verified email record',
        createSuccessEnvelopeSchema(VerificationRecordDtoSchema),
      ),
      ...errorResponses([400, 401, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/users/{id}',
    operationId: 'getPublicUserProfile',
    tags: ['Trust & Users'],
    summary: 'Fetch public seller/user profile (zero raw phone, email, or home coordinates)',
    request: {
      params: UserIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'Public user profile',
        createSuccessEnvelopeSchema(PublicUserProfileDtoSchema),
      ),
      ...errorResponses([404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/users/{id}/listings',
    operationId: 'listPublicUserListings',
    tags: ['Trust & Users'],
    summary: 'Paginated public ACTIVE or SOLD listings for a seller',
    request: {
      params: UserIdParamSchema,
      query: PublicUserListingsQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated public seller listings',
        createSuccessEnvelopeSchema(z.array(ListingCardDtoSchema)),
      ),
      ...errorResponses([400, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/users/{id}/block',
    operationId: 'blockUser',
    tags: ['Trust & Users'],
    security: [{ bearerAuth: [] }],
    summary: 'Block a user, freeze shared conversations, and hide their listings from discovery',
    request: {
      params: UserIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'User blocked',
        createSuccessEnvelopeSchema(BlockActionResponseSchema),
      ),
      ...errorResponses([400, 401, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/users/{id}/block',
    operationId: 'unblockUser',
    tags: ['Trust & Users'],
    security: [{ bearerAuth: [] }],
    summary: 'Unblock a previously blocked user',
    request: {
      params: UserIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'User unblocked',
        createSuccessEnvelopeSchema(BlockActionResponseSchema),
      ),
      ...errorResponses([401, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/blocks',
    operationId: 'listBlockedUsers',
    tags: ['Trust & Users'],
    security: [{ bearerAuth: [] }],
    summary: 'List users blocked by the authenticated caller',
    request: {
      query: CursorQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated blocked users',
        createSuccessEnvelopeSchema(z.array(BlockUserDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/reports',
    operationId: 'createReport',
    tags: ['Trust & Users'],
    security: [{ bearerAuth: [] }],
    summary: 'Submit an abuse, scam, or prohibited-item report (`Idempotency-Key` supported)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateReportBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created report acknowledgement',
        createSuccessEnvelopeSchema(ReportDtoSchema),
      ),
      ...errorResponses([400, 401, 404, 409, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/grievances',
    operationId: 'createGrievanceTicket',
    tags: ['Trust & Users'],
    summary: 'File an India IT Rules 2021 / DPDP statutory grievance ticket (<=24h ack, <=15d resolution)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreateGrievanceBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created statutory grievance ticket',
        createSuccessEnvelopeSchema(GrievanceTicketDtoSchema),
      ),
      ...errorResponses([400, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/grievances',
    operationId: 'listMyGrievanceTickets',
    tags: ['Trust & Users'],
    security: [{ bearerAuth: [] }],
    summary: 'List statutory grievance tickets filed by the authenticated user',
    request: {
      query: CursorQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated grievance tickets',
        createSuccessEnvelopeSchema(z.array(GrievanceTicketDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  // MCP AI Connect — Personal Access Tokens, Audit Log & Status (04 §2.12)
  registry.registerPath({
    method: 'get',
    path: '/v1/me/api-tokens',
    operationId: 'listPatTokens',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'List active Personal Access Tokens (prefix & metadata only, never plaintext)',
    responses: {
      200: jsonResponse(
        'Active Personal Access Tokens',
        createSuccessEnvelopeSchema(z.array(PatTokenSummaryDtoSchema)),
      ),
      ...errorResponses([401]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/me/api-tokens',
    operationId: 'createPatToken',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'Mint a Phase 1 read-only Personal Access Token (`sx_pat_*`, show-once `plaintextToken`)',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: CreatePatTokenBodySchema },
        },
      },
    },
    responses: {
      201: jsonResponse(
        'Created PAT metadata plus show-once plaintextToken',
        createSuccessEnvelopeSchema(CreatedPatTokenResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 429]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/me/api-tokens/revoke-all',
    operationId: 'revokeAllPatTokens',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'Emergency panic revoke for all caller Personal Access Tokens and connected MCP clients',
    responses: {
      200: jsonResponse(
        'Revoked PAT and MCP client counts',
        createSuccessEnvelopeSchema(RevokeAllPatTokensResponseSchema),
      ),
      ...errorResponses([401, 429]),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/v1/me/api-tokens/{id}',
    operationId: 'revokePatToken',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'Immediately revoke a Personal Access Token and evict its Redis cache entry',
    request: {
      params: ApiTokenIdParamSchema,
    },
    responses: {
      200: jsonResponse(
        'PAT revocation confirmation',
        createSuccessEnvelopeSchema(RevokePatTokenResponseSchema),
      ),
      ...errorResponses([401, 404, 429]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/mcp-activity',
    operationId: 'listMcpActivity',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'Cursor-paginated MCP tool call audit log for the authenticated user',
    request: {
      query: McpActivityQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated MCP audit log entries',
        createSuccessEnvelopeSchema(z.array(McpAuditEntryDtoSchema)),
      ),
      ...errorResponses([400, 401]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/me/mcp-status',
    operationId: 'getMcpStatus',
    tags: ['AI Connect'],
    security: [{ bearerAuth: [] }],
    summary: 'Fetch MCP endpoint URL, server health, active PAT count, and daily call quota (600 Free / 10000 Pro)',
    responses: {
      200: jsonResponse(
        'MCP status and caller quota summary',
        createSuccessEnvelopeSchema(McpStatusDtoSchema),
      ),
      ...errorResponses([401]),
    },
  });

  // Phase 1 Internal Moderation & Admin Metrics (04 §2.14 — MODERATOR | ADMIN)
  registry.registerPath({
    method: 'get',
    path: '/v1/admin/moderation/queue',
    operationId: 'listModerationQueue',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary: 'Prioritized moderation queue sorted by risk score, open reports, and age (`MODERATOR | ADMIN`)',
    request: {
      query: ModerationQueueQuerySchema,
    },
    responses: {
      200: jsonResponse(
        'Paginated moderation queue items',
        createSuccessEnvelopeSchema(z.array(ModerationQueueItemDtoSchema)),
      ),
      ...errorResponses([400, 401, 403]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/admin/listings/{id}/moderate',
    operationId: 'moderateListing',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary: 'Approve, reject, remove, or restore a listing with an immutable audit record (`MODERATOR | ADMIN`)',
    request: {
      params: ListingIdOrCodeParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: ModerateListingBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Moderation decision result',
        createSuccessEnvelopeSchema(ModerateListingResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/v1/admin/users/{id}/suspend',
    operationId: 'moderateUserStatus',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary: 'Warn, suspend, or unsuspend a user account with immutable audit logging (`MODERATOR | ADMIN`)',
    request: {
      params: UserIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': { schema: SuspendUserBodySchema },
        },
      },
    },
    responses: {
      200: jsonResponse(
        'Updated user status and moderationActionId',
        createSuccessEnvelopeSchema(SuspendUserResponseSchema),
      ),
      ...errorResponses([400, 401, 403, 404, 409]),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/v1/admin/metrics',
    operationId: 'getAdminMetrics',
    tags: ['Admin & Moderation'],
    security: [{ bearerAuth: [] }],
    summary: 'Operational moderation backlog, mode supply, and SLA KPIs (`MODERATOR | ADMIN`)',
    responses: {
      200: jsonResponse(
        'Platform operational metrics',
        createSuccessEnvelopeSchema(AdminMetricsDtoSchema),
      ),
      ...errorResponses([401, 403]),
    },
  });

  // Phase 2, Phase 3 & Phase 4 Component Schemas and Endpoints (`P2-CNTR-02`)
  registerPhase2To4OpenApi(registry);

  return registry;
}

export interface SellOxOpenApiDocument {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
    contact?: Record<string, unknown>;
  };
  servers?: Array<Record<string, unknown>>;
  tags?: Array<Record<string, unknown>>;
  paths?: Record<string, Record<string, unknown>>;
  components?: {
    schemas?: Record<string, Record<string, unknown>>;
    securitySchemes?: Record<string, Record<string, unknown>>;
    parameters?: Record<string, Record<string, unknown>>;
    responses?: Record<string, Record<string, unknown>>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Generates the canonical, recursively key-sorted OpenAPI 3.1.0 specification object.
 */
export function buildOpenApiDocument(): SellOxOpenApiDocument {
  const registry = createSellOxOpenApiRegistry();
  const generator = new OpenApiGeneratorV31(registry.definitions);

  const rawDoc = generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Sell-Ox Hyperlocal Marketplace API',
      version: OPENAPI_SPEC_VERSION,
      description:
        'Canonical OpenAPI 3.1 specification generated from @sellox/contracts Zod schemas (Phases 0–4).',
      contact: {
        name: 'Sell-Ox Engineering',
        url: 'https://onwaymarket.in',
      },
    },
    servers: [
      {
        url: 'http://localhost:4100',
        description: 'Local development API (`DEC-001`)',
      },
      {
        url: 'https://api.onwaymarket.in',
        description: 'Staging API',
      },
      {
        url: 'https://api.onwaymarket.in',
        description: 'Production API',
      },
    ],
    tags: [
      { name: 'Health', description: 'Liveness and dependency readiness probes' },
      { name: 'Config', description: 'Modes, category schemas, localities, version, and legal metadata' },
      { name: 'Auth', description: 'Phone OTP, Google Sign-In, and rotating refresh sessions' },
      { name: 'Me', description: 'Authenticated user profile, preferences, quotas, devices, and stats' },
      { name: 'Listings', description: 'Listing lifecycle, public detail, and side-by-side comparison' },
      { name: 'Media', description: 'Direct S3/R2 presigned upload lifecycle and ordering' },
      { name: 'Search & Map', description: 'Explore map viewport clusters/pins, structured search, feed, and NL parse' },
      { name: 'Intelligence', description: 'Aggregated hyperlocal market statistics and price intelligence' },
      { name: 'Conversations', description: 'Buyer-seller deal threads, messages, read receipts, and archive state' },
      { name: 'Alerts & Watchlist', description: 'Watched listings and saved search match alerts' },
      { name: 'Notifications', description: 'In-app notifications and unread badge counters' },
      { name: 'Verification', description: 'Email OTP and identity trust verification badges' },
      { name: 'Trust & Users', description: 'Public seller profiles, user blocks, abuse reports, and statutory grievances' },
      { name: 'AI Connect', description: 'Personal Access Tokens (sx_pat_*), OAuth 2.1 MCP clients, per-client policies, MCP audit logs, and daily quota status' },
      { name: 'Admin & Moderation', description: 'Moderator/Admin triage queue, listing/user actions, 4-eyes appeals, geography/schema editors, MCP governance, and SLA metrics' },
      { name: 'Offers', description: 'Structured whole-INR buyer-seller offers and turn-taking lifecycle' },
      { name: 'Questions', description: 'Public PII-free listing Q&A threads' },
      { name: 'AI', description: 'Asynchronous AI listing draft jobs and SSE in-app shopping/selling assistant' },
      { name: 'Agent Actions', description: 'Human-in-the-Loop (HITL) MCP write action proposals and digest-verified approvals' },
      { name: 'Boosts & Payments', description: 'Listing boost plans, checkout orders, and signed payment webhooks' },
      { name: 'Visits', description: 'In-person visit scheduling, turn-taking lifecycle, and curated SafeMeetSpots' },
      { name: 'Reviews', description: 'Post-deal verified 1..5 star reviews with 14d submission and 48h edit windows' },
      { name: 'Public API Keys', description: 'Tiered third-party developer REST API keys (sx_pub_test_* / sx_pub_live_*)' },
      { name: 'Partners', description: 'Movers, vehicle inspection, and property legal-check quotes, bookings, and inspection badges' },
      { name: 'Reservations', description: 'Compliance-gated protected token reservation holds (<= 5% and <= ₹25,000)' },
    ],
  });

  return canonicalSortJson(rawDoc) as unknown as SellOxOpenApiDocument;
}

/**
 * Serializes the canonical OpenAPI 3.1 document with 2-space indentation and trailing newline.
 */
export function serializeOpenApiDocument(): string {
  return `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`;
}

export function getCanonicalOpenApiOutputPath(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url));
  return resolve(thisDir, '../openapi.json');
}

function isCliMain(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return resolve(entry) === fileURLToPath(import.meta.url);
}

if (isCliMain() && process.argv.includes('--write')) {
  const outputPath = getCanonicalOpenApiOutputPath();
  writeFileSync(outputPath, serializeOpenApiDocument(), 'utf8');
}
