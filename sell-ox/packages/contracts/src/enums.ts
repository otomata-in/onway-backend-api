import { z } from 'zod';

// ============================================================================
// Modes & Categories (00_FOUNDATION_DECISIONS.md §4.1–§4.2)
// ============================================================================

export const MVP_MODE_KEYS = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
] as const;

export const PHASE3_MODE_KEYS = [
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
] as const;

export const MODE_KEYS = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
] as const;

export const MvpModeKeySchema = z.enum(MVP_MODE_KEYS);
export type MvpModeKey = z.infer<typeof MvpModeKeySchema>;
export const MvpModeKey = MvpModeKeySchema.enum;

export const ModeKeySchema = z.enum(MODE_KEYS);
export type ModeKey = z.infer<typeof ModeKeySchema>;
export const ModeKey = ModeKeySchema.enum;

export const MVP_CATEGORY_KEYS = [
  // real_estate (6)
  'real_estate.land',
  'real_estate.house',
  'real_estate.apartment',
  'real_estate.villa',
  'real_estate.commercial_space',
  'real_estate.pg_hostel',
  // motors (6)
  'motors.car',
  'motors.bike',
  'motors.scooter',
  'motors.commercial_vehicle',
  'motors.bicycle',
  'motors.spare_parts',
  // gadgets (8)
  'gadgets.mobile',
  'gadgets.tablet',
  'gadgets.laptop',
  'gadgets.camera',
  'gadgets.smartwatch',
  'gadgets.audio',
  'gadgets.gaming',
  'gadgets.accessories',
  // appliances (8)
  'appliances.refrigerator',
  'appliances.washing_machine',
  'appliances.air_conditioner',
  'appliances.television',
  'appliances.microwave',
  'appliances.water_purifier',
  'appliances.kitchen',
  'appliances.other',
  // furniture (8)
  'furniture.sofa',
  'furniture.bed',
  'furniture.wardrobe',
  'furniture.dining',
  'furniture.table_chair',
  'furniture.office',
  'furniture.decor',
  'furniture.other',
] as const;

export const MvpCategoryKeySchema = z.enum(MVP_CATEGORY_KEYS);
export type MvpCategoryKey = z.infer<typeof MvpCategoryKeySchema>;
export const MvpCategoryKey = MvpCategoryKeySchema.enum;

// ============================================================================
// Identity, Auth & Localization Enums (00 §5 + DEC-001 PCC-05-Enums)
// ============================================================================

export const UserRoleSchema = z.enum(['USER', 'MODERATOR', 'ADMIN']);
export type UserRole = z.infer<typeof UserRoleSchema>;
export const UserRole = UserRoleSchema.enum;

export const UserStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'DELETED']);
export type UserStatus = z.infer<typeof UserStatusSchema>;
export const UserStatus = UserStatusSchema.enum;

export const AuthProviderSchema = z.enum(['PHONE', 'GOOGLE']);
export type AuthProvider = z.infer<typeof AuthProviderSchema>;
export const AuthProvider = AuthProviderSchema.enum;

export const VerificationTypeSchema = z.enum([
  'PHONE',
  'EMAIL',
  'GOVT_ID',
  'DEALER_GST',
]);
export type VerificationType = z.infer<typeof VerificationTypeSchema>;
export const VerificationType = VerificationTypeSchema.enum;

export const VerificationStatusSchema = z.enum([
  'PENDING',
  'VERIFIED',
  'REJECTED',
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export const VerificationStatus = VerificationStatusSchema.enum;

export const LanguageSchema = z.enum([
  'en',
  'ml',
  'hi',
  'bn',
  'te',
  'mr',
  'ta',
  'ur',
  'gu',
  'kn',
  'or',
  'pa',
  'as',
  'mai',
  'sat',
  'ks',
  'ne',
  'sd',
  'kok',
  'doi',
  'mni',
  'brx',
  'sa',
]);
export type Language = z.infer<typeof LanguageSchema>;
export const Language = LanguageSchema.enum;

export const DevicePlatformSchema = z.enum(['ANDROID', 'IOS', 'WEB']);
export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;
export const DevicePlatform = DevicePlatformSchema.enum;

export const QuotaTierSchema = z.enum(['FREE', 'PRO']);
export type QuotaTier = z.infer<typeof QuotaTierSchema>;
export const QuotaTier = QuotaTierSchema.enum;

export const IdempotencyStatusSchema = z.enum([
  'IN_PROGRESS',
  'COMPLETED',
  'FAILED',
]);
export type IdempotencyStatus = z.infer<typeof IdempotencyStatusSchema>;
export const IdempotencyStatus = IdempotencyStatusSchema.enum;

export const RefreshTokenStateSchema = z.enum([
  'ACTIVE',
  'ROTATED',
  'REVOKED',
  'REUSE_COMPROMISED',
  'EXPIRED',
]);
export type RefreshTokenState = z.infer<typeof RefreshTokenStateSchema>;
export const RefreshTokenState = RefreshTokenStateSchema.enum;

export const OtpChallengeStatusSchema = z.enum([
  'ACTIVE',
  'CONSUMED',
  'LOCKED',
  'EXPIRED',
  'SUPERSEDED',
]);
export type OtpChallengeStatus = z.infer<typeof OtpChallengeStatusSchema>;
export const OtpChallengeStatus = OtpChallengeStatusSchema.enum;

// ============================================================================
// Listing, Geo, Media & Pricing Enums (00 §5 + DEC-001 REC-05)
// ============================================================================

export const ListingTypeSchema = z.enum(['SALE', 'RENT', 'GIVEAWAY']);
export type ListingType = z.infer<typeof ListingTypeSchema>;
export const ListingType = ListingTypeSchema.enum;

export const ListingStatusSchema = z.enum([
  'DRAFT',
  'PENDING_REVIEW',
  'ACTIVE',
  'PAUSED',
  'RESERVED',
  'SOLD',
  'EXPIRED',
  'REMOVED',
  'REJECTED',
]);
export type ListingStatus = z.infer<typeof ListingStatusSchema>;
export const ListingStatus = ListingStatusSchema.enum;

export const ItemConditionSchema = z.enum([
  'NEW',
  'LIKE_NEW',
  'GOOD',
  'FAIR',
  'FOR_PARTS',
]);
export type ItemCondition = z.infer<typeof ItemConditionSchema>;
export const ItemCondition = ItemConditionSchema.enum;

export const LocationPrecisionSchema = z.enum(['EXACT', 'APPROXIMATE']);
export type LocationPrecision = z.infer<typeof LocationPrecisionSchema>;
export const LocationPrecision = LocationPrecisionSchema.enum;

export const MediaKindSchema = z.enum(['IMAGE', 'VIDEO']);
export type MediaKind = z.infer<typeof MediaKindSchema>;
export const MediaKind = MediaKindSchema.enum;

// Alias matching 00 §5 / 04 §1.7 `MediaType`
export const MediaTypeSchema = MediaKindSchema;
export type MediaType = MediaKind;
export const MediaType = MediaKind;

export const MediaPurposeSchema = z.enum([
  'LISTING',
  'AVATAR',
  'CHAT',
  'SEARCH',
]);
export type MediaPurpose = z.infer<typeof MediaPurposeSchema>;
export const MediaPurpose = MediaPurposeSchema.enum;

export const MediaStatusSchema = z.enum([
  'UPLOADING',
  'PROCESSING',
  'READY',
  'FAILED',
  'REJECTED',
]);
export type MediaStatus = z.infer<typeof MediaStatusSchema>;
export const MediaStatus = MediaStatusSchema.enum;

export const PriceVerdictSchema = z.enum(['GOOD', 'FAIR', 'HIGH', 'UNKNOWN']);
export type PriceVerdict = z.infer<typeof PriceVerdictSchema>;
export const PriceVerdict = PriceVerdictSchema.enum;

// ============================================================================
// Discovery, Search & Routing Enums (00 §8, 04 §2.4, 08 §7)
// ============================================================================

export const TravelModeSchema = z.enum(['walk', 'two_wheeler', 'car']);
export type TravelMode = z.infer<typeof TravelModeSchema>;
export const TravelMode = TravelModeSchema.enum;

export const SortOrderSchema = z.enum([
  'relevance',
  'nearest',
  'newest',
  'price_asc',
  'price_desc',
  'best_value',
  'most_saved',
]);
export type SortOrder = z.infer<typeof SortOrderSchema>;
export const SortOrder = SortOrderSchema.enum;

// ============================================================================
// Conversations, Deals, Offers & Visits Enums (00 §5)
// ============================================================================

export const ConversationStatusSchema = z.enum(['OPEN', 'ARCHIVED', 'BLOCKED']);
export type ConversationStatus = z.infer<typeof ConversationStatusSchema>;
export const ConversationStatus = ConversationStatusSchema.enum;

export const DealStageSchema = z.enum([
  'ENQUIRY',
  'NEGOTIATING',
  'AGREED',
  'VISIT_SCHEDULED',
  'COMPLETED',
  'CANCELLED',
]);
export type DealStage = z.infer<typeof DealStageSchema>;
export const DealStage = DealStageSchema.enum;

export const MessageKindSchema = z.enum([
  'TEXT',
  'IMAGE',
  'OFFER',
  'VISIT',
  'SYSTEM',
]);
export type MessageKind = z.infer<typeof MessageKindSchema>;
export const MessageKind = MessageKindSchema.enum;

// Alias matching 00 §5 / 04 §1.7 `MessageType`
export const MessageTypeSchema = MessageKindSchema;
export type MessageType = MessageKind;
export const MessageType = MessageKind;

export const OfferStatusSchema = z.enum([
  'PENDING',
  'COUNTERED',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'EXPIRED',
]);
export type OfferStatus = z.infer<typeof OfferStatusSchema>;
export const OfferStatus = OfferStatusSchema.enum;

export const VisitStatusSchema = z.enum([
  'PROPOSED',
  'CONFIRMED',
  'RESCHEDULED',
  'CANCELLED',
  'COMPLETED',
  'NO_SHOW',
]);
export type VisitStatus = z.infer<typeof VisitStatusSchema>;
export const VisitStatus = VisitStatusSchema.enum;

// ============================================================================
// Alerts & Notifications Enums (00 §5 — all 18 NotificationType values)
// ============================================================================

export const AlertFrequencySchema = z.enum([
  'INSTANT',
  'DAILY',
  'WEEKLY',
  'OFF',
]);
export type AlertFrequency = z.infer<typeof AlertFrequencySchema>;
export const AlertFrequency = AlertFrequencySchema.enum;

export const NotificationTypeSchema = z.enum([
  'NEW_MATCH',
  'PRICE_DROP',
  'NEW_MESSAGE',
  'OFFER_RECEIVED',
  'OFFER_UPDATED',
  'VISIT_REQUESTED',
  'VISIT_UPDATED',
  'VISIT_REMINDER',
  'LISTING_EXPIRING',
  'LISTING_EXPIRED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_SOLD_WATCHED',
  'AGENT_ACTION_PENDING',
  'AGENT_ACTION_RESULT',
  'REVIEW_RECEIVED',
  'SAFETY_ALERT',
  'SYSTEM',
]);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;
export const NotificationType = NotificationTypeSchema.enum;

// ============================================================================
// Trust, Safety, Reports, Risk Signals & Moderation Enums (00 §5 + DEC-001)
// ============================================================================

export const ReportTargetTypeSchema = z.enum(['LISTING', 'USER', 'MESSAGE']);
export type ReportTargetType = z.infer<typeof ReportTargetTypeSchema>;
export const ReportTargetType = ReportTargetTypeSchema.enum;

export const ReportReasonSchema = z.enum([
  'SCAM',
  'PROHIBITED_ITEM',
  'WRONG_CATEGORY',
  'DUPLICATE',
  'MISLEADING',
  'OFFENSIVE',
  'ALREADY_SOLD',
  'OTHER',
]);
export type ReportReason = z.infer<typeof ReportReasonSchema>;
export const ReportReason = ReportReasonSchema.enum;

export const ReportStatusSchema = z.enum([
  'OPEN',
  'IN_REVIEW',
  'ACTIONED',
  'DISMISSED',
]);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;
export const ReportStatus = ReportStatusSchema.enum;

export const RiskSignalTypeSchema = z.enum([
  'DUPLICATE_PHOTO',
  'PRICE_ANOMALY',
  'NEW_ACCOUNT',
  'RELIST_SPAM',
  'PROHIBITED_CONTENT',
  'CHAT_ADVANCE_PAYMENT',
  'CHAT_PAYMENT_QR',
  'CHAT_OFF_PLATFORM_LINK',
  'CHAT_OTP_REQUEST',
  'MASS_MESSAGING',
  'SUSPICIOUS_MCP_SCRAPING',
  'HIGH_REPORT_VELOCITY',
  'COORDINATED_ABUSE',
]);
export type RiskSignalType = z.infer<typeof RiskSignalTypeSchema>;
export const RiskSignalType = RiskSignalTypeSchema.enum;

export const RiskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;
export const RiskLevel = RiskLevelSchema.enum;

export const ModerationActionTypeSchema = z.enum([
  'APPROVE',
  'REJECT',
  'REMOVE',
  'RESTORE',
  'WARN_USER',
  'SUSPEND_USER',
  'UNSUSPEND_USER',
]);
export type ModerationActionType = z.infer<typeof ModerationActionTypeSchema>;
export const ModerationActionType = ModerationActionTypeSchema.enum;

export const AppealStatusSchema = z.enum([
  'SUBMITTED',
  'IN_REVIEW',
  'UPHELD',
  'OVERTURNED',
]);
export type AppealStatus = z.infer<typeof AppealStatusSchema>;
export const AppealStatus = AppealStatusSchema.enum;

// ============================================================================
// MCP, Agent Actions & AI Jobs Enums (00 §5)
// ============================================================================

export const ApiTokenKindSchema = z.enum(['PAT', 'OAUTH_ACCESS']);
export type ApiTokenKind = z.infer<typeof ApiTokenKindSchema>;
export const ApiTokenKind = ApiTokenKindSchema.enum;

// Alias matching 00 §5 / 04 §1.7 `TokenKind`
export const TokenKindSchema = ApiTokenKindSchema;
export type TokenKind = ApiTokenKind;
export const TokenKind = ApiTokenKind;

export const McpScopeSchema = z.enum([
  'listings:read',
  'market:read',
  'account:read',
  'listings:write',
  'alerts:write',
  'offers:write',
  'chats:read',
  'chats:write',
]);
export type McpScope = z.infer<typeof McpScopeSchema>;
export const McpScope = McpScopeSchema.enum;

export const AgentActionKindSchema = z.enum([
  'PUBLISH_LISTING',
  'UPDATE_LISTING',
  'MARK_SOLD',
  'RENEW_LISTING',
  'SEND_OFFER',
  'ASK_QUESTION',
  'SEND_MESSAGE',
]);
export type AgentActionKind = z.infer<typeof AgentActionKindSchema>;
export const AgentActionKind = AgentActionKindSchema.enum;

export const AgentActionStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'EXECUTING',
  'EXECUTED',
  'FAILED',
  'EXPIRED',
]);
export type AgentActionStatus = z.infer<typeof AgentActionStatusSchema>;
export const AgentActionStatus = AgentActionStatusSchema.enum;

export const AiJobTypeSchema = z.enum([
  'LISTING_DRAFT',
  'NL_QUERY_PARSE',
  'IMAGE_EMBED',
  'TEXT_EMBED',
]);
export type AiJobType = z.infer<typeof AiJobTypeSchema>;
export const AiJobType = AiJobTypeSchema.enum;

export const AiJobStatusSchema = z.enum([
  'QUEUED',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
]);
export type AiJobStatus = z.infer<typeof AiJobStatusSchema>;
export const AiJobStatus = AiJobStatusSchema.enum;

// ============================================================================
// Boosts & Payments Enums (00 §5 + DEC-001 PCC-05-Enums)
// ============================================================================

export const BoostPlanSchema = z.enum([
  'BOOST_3D',
  'BOOST_7D',
  'TOP_7D',
  'REFERRAL_5D',
]);
export type BoostPlan = z.infer<typeof BoostPlanSchema>;
export const BoostPlan = BoostPlanSchema.enum;

export const ReferralStatusSchema = z.enum(['PENDING_PHONE', 'QUALIFIED']);
export type ReferralStatus = z.infer<typeof ReferralStatusSchema>;
export const ReferralStatus = ReferralStatusSchema.enum;

export const BoostStatusSchema = z.enum([
  'PENDING_PAYMENT',
  'ACTIVE',
  'EXPIRED',
  'CANCELLED',
  'REFUNDED',
]);
export type BoostStatus = z.infer<typeof BoostStatusSchema>;
export const BoostStatus = BoostStatusSchema.enum;

export const PaymentStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'FAILED',
  'REFUNDED',
  'EXPIRED',
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export const PaymentStatus = PaymentStatusSchema.enum;
