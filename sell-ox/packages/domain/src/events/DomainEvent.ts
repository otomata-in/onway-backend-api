import type {
  AgentActionKind,
  AgentActionStatus,
  AuthProvider,
  BoostPlan,
  ListingStatus,
  LocationPrecision,
  ModerationActionType,
  OfferStatus,
  QuotaTier,
  ReportReason,
  RiskLevel,
  RiskSignalType,
  UserRole,
  VerificationType,
  VisitStatus,
} from '@sellox/contracts';

/**
 * Canonical Domain Event Catalog (`10_DOMAIN_LIFECYCLES.md §21`).
 *
 * Pure immutable facts emitted by `@sellox/domain` state machines.
 * Timestamps MUST always be derived from caller-injected `now: Date`
 * (strictly pure deterministic clock and randomness injection).
 */

export const DOMAIN_EVENT_TYPES = [
  // §1 User lifecycle
  'UserAccountCreated',
  'UserSuspended',
  'UserUnsuspended',
  'UserAccountDeleted',
  // §2 Auth session & OTP lifecycles
  'OtpRequested',
  'OtpVerified',
  'SessionStarted',
  'RefreshTokenRotated',
  'SessionRevoked',
  'AllSessionsRevoked',
  'TokenReuseDetected',
  // §3 Listing lifecycle
  'ListingDraftCreated',
  'ListingPublished',
  'ListingHeldForReview',
  'ListingQuarantined',
  'ListingUpdated',
  'ListingPriceDropped',
  'ListingReserved',
  'ListingReservationReleased',
  'ListingMarkedSold',
  'ListingExpired',
  'ListingExpiringSoon',
  'ListingApproved',
  'ListingRejected',
  'ListingRenewed',
  'ListingRemoved',
  'ListingRestored',
  'ListingPaused',
  'ListingResumed',
  'ListingReopenedAsDraft',
  // §4–6 Media, Q&A & AI Drafts
  'MediaProcessed',
  'MediaRejected',
  'QuestionAsked',
  'QuestionAnswered',
  'AiDraftQueued',
  'AiDraftReady',
  'AiDraftApplied',
  // §7 Offers
  'OfferSubmitted',
  'OfferCountered',
  'OfferAccepted',
  'OfferDeclined',
  'OfferWithdrawn',
  'OfferExpired',
  // §8 Visits
  'VisitProposed',
  'VisitConfirmed',
  'VisitRescheduled',
  'VisitCancelled',
  'VisitCompleted',
  'VisitNoShow',
  // §9–11 Conversations, Watches & Alerts
  'ConversationStarted',
  'MessageSent',
  'ConversationBlocked',
  'WatchAdded',
  'SavedSearchMatched',
  // §12–14 Verification, Reviews & Boosts
  'VerificationVerified',
  'VerificationRejected',
  'ReviewSubmitted',
  'BoostActivated',
  'BoostRefunded',
  'BoostExpired',
  // §15–16 Trust, Safety & Moderation
  'ReportSubmitted',
  'RiskSignalCreated',
  'RiskThresholdBreached',
  'ModerationActionRecorded',
  'ModerationAppealSubmitted',
  // §17–19 MCP, AgentAction HITL & Location Privacy
  'McpTokenCreated',
  'McpTokenRevoked',
  'McpAbuseDetected',
  'AgentActionCreated',
  'AgentActionApproved',
  'AgentActionExecuted',
  'AgentActionFailed',
  'AgentActionRejected',
  'AgentActionExpired',
  'LocationPrecisionChanged',
  'DealLocationRevealed',
  // §20 Phase 4 Protected Reservations & Partner Orders
  'ReservationCreated',
  'ReservationCaptured',
  'ReservationReleased',
  'ReservationRefunded',
  'ReservationExpired',
  'ReservationCancelled',
  'PartnerOrderQuoted',
  'PartnerOrderBooked',
  'PartnerOrderInProgress',
  'PartnerOrderCompleted',
  'PartnerOrderSlaBreached',
  'PartnerOrderCancelled',
  'ListingInspectionBadgeIssued',
] as const;

export type DomainEventType = (typeof DOMAIN_EVENT_TYPES)[number];

export type AggregateType =
  | 'User'
  | 'OtpChallenge'
  | 'RefreshTokenFamily'
  | 'Listing'
  | 'Media'
  | 'ListingQuestion'
  | 'AiJob'
  | 'Offer'
  | 'Visit'
  | 'Conversation'
  | 'Watch'
  | 'SavedSearch'
  | 'Verification'
  | 'Review'
  | 'Boost'
  | 'Report'
  | 'RiskSignal'
  | 'ModerationAction'
  | 'ApiToken'
  | 'AgentAction'
  | 'Reservation'
  | 'PartnerOrder';

export interface DomainEventPayloads {
  UserAccountCreated: {
    readonly userId: string;
    readonly provider: AuthProvider;
    readonly phoneVerified: boolean;
    readonly emailVerified: boolean;
    readonly role: UserRole;
    readonly quotaTier: QuotaTier;
  };
  UserSuspended: {
    readonly userId: string;
    readonly moderatorId: string;
    readonly reason: string;
    readonly permanent: boolean;
    readonly suspendedUntil: string | null;
  };
  UserUnsuspended: {
    readonly userId: string;
    readonly actorId: string | null;
    readonly reason: 'MODERATOR_UNSUSPEND' | 'ADMIN_OVERTURN' | 'EXPIRY_SWEEP';
  };
  UserAccountDeleted: {
    readonly userId: string;
    readonly retainBannedIdentityHash: boolean;
  };
  OtpRequested: {
    readonly challengeId: string;
    readonly purpose: string;
    readonly expiresAt: string;
  };
  OtpVerified: {
    readonly challengeId: string;
    readonly purpose: string;
    readonly attemptsUsed: number;
  };
  SessionStarted: {
    readonly familyId: string;
    readonly tokenId: string;
    readonly userId: string;
    readonly deviceId: string | null;
    readonly expiresAt: string;
  };
  RefreshTokenRotated: {
    readonly familyId: string;
    readonly previousTokenId: string;
    readonly nextTokenId: string;
    readonly userId: string;
    readonly expiresAt: string;
  };
  SessionRevoked: {
    readonly familyId: string;
    readonly userId: string;
    readonly reason: 'LOGOUT' | 'ADMIN_REVOKE';
  };
  AllSessionsRevoked: {
    readonly userId: string;
    readonly familyId?: string;
    readonly reason: 'LOGOUT_ALL' | 'ACCOUNT_SUSPENDED' | 'ACCOUNT_DELETED';
  };
  TokenReuseDetected: {
    readonly familyId: string;
    readonly userId: string;
    readonly replayedTokenId: string;
    readonly revokedCount: number;
  };
  ListingDraftCreated: {
    readonly listingId: string;
    readonly sellerId: string;
    readonly categoryKey: string;
  };
  ListingPublished: {
    readonly listingId: string;
    readonly sellerId: string;
    readonly categoryKey: string;
    readonly expiresAt: string;
  };
  ListingHeldForReview: {
    readonly listingId: string;
    readonly sellerId: string;
    readonly reason: string;
  };
  ListingQuarantined: {
    readonly listingId: string;
    readonly riskScore: number;
    readonly reason: string;
  };
  ListingUpdated: {
    readonly listingId: string;
    readonly version: number;
  };
  ListingPriceDropped: {
    readonly listingId: string;
    readonly oldPriceInr: number;
    readonly newPriceInr: number;
  };
  ListingReserved: {
    readonly listingId: string;
    readonly acceptedOfferId?: string;
  };
  ListingReservationReleased: {
    readonly listingId: string;
  };
  ListingMarkedSold: {
    readonly listingId: string;
    readonly buyerConversationId?: string;
  };
  ListingExpired: {
    readonly listingId: string;
  };
  ListingExpiringSoon: {
    readonly listingId: string;
    readonly expiresAt: string;
  };
  ListingApproved: {
    readonly listingId: string;
    readonly moderatorId: string;
  };
  ListingRejected: {
    readonly listingId: string;
    readonly moderatorId: string;
    readonly reasonCode: string;
  };
  ListingRenewed: {
    readonly listingId: string;
    readonly expiresAt: string;
  };
  ListingRemoved: {
    readonly listingId: string;
    readonly byModerator: boolean;
  };
  ListingRestored: {
    readonly listingId: string;
    readonly targetStatus: ListingStatus;
  };
  ListingPaused: {
    readonly listingId: string;
  };
  ListingResumed: {
    readonly listingId: string;
  };
  ListingReopenedAsDraft: {
    readonly listingId: string;
  };
  MediaProcessed: {
    readonly mediaId: string;
    readonly listingId?: string;
  };
  MediaRejected: {
    readonly mediaId: string;
    readonly reason: string;
  };
  QuestionAsked: {
    readonly questionId: string;
    readonly listingId: string;
  };
  QuestionAnswered: {
    readonly questionId: string;
    readonly listingId: string;
  };
  AiDraftQueued: {
    readonly aiJobId: string;
    readonly userId: string;
  };
  AiDraftReady: {
    readonly aiJobId: string;
    readonly userId: string;
  };
  AiDraftApplied: {
    readonly aiJobId: string;
    readonly listingId: string;
  };
  OfferSubmitted: {
    readonly offerId: string;
    readonly listingId: string;
    readonly conversationId: string;
    readonly amountInr: number;
  };
  OfferCountered: {
    readonly offerId: string;
    readonly parentOfferId: string;
    readonly amountInr: number;
  };
  OfferAccepted: {
    readonly offerId: string;
    readonly listingId: string;
    readonly conversationId: string;
  };
  OfferDeclined: {
    readonly offerId: string;
    readonly status: OfferStatus;
  };
  OfferWithdrawn: {
    readonly offerId: string;
  };
  OfferExpired: {
    readonly offerId: string;
  };
  VisitProposed: {
    readonly visitId: string;
    readonly conversationId: string;
  };
  VisitConfirmed: {
    readonly visitId: string;
    readonly conversationId: string;
  };
  VisitRescheduled: {
    readonly visitId: string;
    readonly conversationId: string;
  };
  VisitCancelled: {
    readonly visitId: string;
    readonly status: VisitStatus;
  };
  VisitCompleted: {
    readonly visitId: string;
  };
  VisitNoShow: {
    readonly visitId: string;
  };
  ConversationStarted: {
    readonly conversationId: string;
    readonly listingId: string;
  };
  MessageSent: {
    readonly messageId: string;
    readonly conversationId: string;
  };
  ConversationBlocked: {
    readonly conversationId: string;
  };
  WatchAdded: {
    readonly watchId: string;
    readonly listingId: string;
  };
  SavedSearchMatched: {
    readonly savedSearchId: string;
    readonly listingId: string;
  };
  VerificationVerified: {
    readonly userId: string;
    readonly verificationType: VerificationType;
    readonly trustScore: number;
  };
  VerificationRejected: {
    readonly userId: string;
    readonly verificationType: VerificationType;
    readonly reason: string;
  };
  ReviewSubmitted: {
    readonly reviewId: string;
    readonly revieweeId: string;
    readonly rating: number;
  };
  BoostActivated: {
    readonly boostId: string;
    readonly listingId: string;
    readonly plan: BoostPlan;
  };
  BoostRefunded: {
    readonly boostId: string;
    readonly listingId: string;
  };
  BoostExpired: {
    readonly boostId: string;
    readonly listingId: string;
  };
  ReportSubmitted: {
    readonly reportId: string;
    readonly reason: ReportReason;
  };
  RiskSignalCreated: {
    readonly riskSignalId: string;
    readonly signalType: RiskSignalType;
    readonly riskLevel: RiskLevel;
  };
  RiskThresholdBreached: {
    readonly targetId: string;
    readonly aggregateScore: number;
  };
  ModerationActionRecorded: {
    readonly moderationActionId: string;
    readonly actionType: ModerationActionType;
  };
  ModerationAppealSubmitted: {
    readonly appealId: string;
    readonly moderationActionId: string;
  };
  McpTokenCreated: {
    readonly tokenId: string;
    readonly userId: string;
  };
  McpTokenRevoked: {
    readonly tokenId: string;
    readonly userId: string;
  };
  McpAbuseDetected: {
    readonly tokenId: string;
    readonly userId: string;
    readonly reason: string;
  };
  AgentActionCreated: {
    readonly actionId: string;
    readonly userId: string;
    readonly kind: AgentActionKind;
  };
  AgentActionApproved: {
    readonly actionId: string;
  };
  AgentActionExecuted: {
    readonly actionId: string;
    readonly status: AgentActionStatus;
  };
  AgentActionFailed: {
    readonly actionId: string;
    readonly reason: string;
  };
  AgentActionRejected: {
    readonly actionId: string;
  };
  AgentActionExpired: {
    readonly actionId: string;
  };
  LocationPrecisionChanged: {
    readonly listingId: string;
    readonly precision: LocationPrecision;
  };
  DealLocationRevealed: {
    readonly listingId: string;
    readonly conversationId: string;
  };
  ReservationCreated: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly buyerId: string;
    readonly sellerId: string;
    readonly amountInr: number;
  };
  ReservationCaptured: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly providerEventId: string;
    readonly amountInr: number;
    readonly holdExpiresAt: string;
  };
  ReservationReleased: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly sellerId: string;
    readonly amountInr: number;
  };
  ReservationRefunded: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly buyerId: string;
    readonly amountInr: number;
    readonly reason: string;
  };
  ReservationExpired: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly refundIssued: boolean;
  };
  ReservationCancelled: {
    readonly reservationId: string;
    readonly listingId: string;
    readonly cancelledBy: string;
    readonly refundIssued: boolean;
  };
  PartnerOrderQuoted: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
    readonly quotedPriceInr: number;
  };
  PartnerOrderBooked: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
    readonly slaDueAt: string;
  };
  PartnerOrderInProgress: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
  };
  PartnerOrderCompleted: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
    readonly inspectionPassed: boolean | null;
    readonly inspectionBadgeIssued: boolean;
  };
  PartnerOrderSlaBreached: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
    readonly slaDueAt: string;
  };
  PartnerOrderCancelled: {
    readonly orderId: string;
    readonly listingId: string;
    readonly partnerType: string;
    readonly reason: string;
  };
  ListingInspectionBadgeIssued: {
    readonly listingId: string;
    readonly orderId: string;
    readonly partnerType: 'VEHICLE_INSPECTION' | 'PROPERTY_LEGAL_CHECK';
  };
}

export interface DomainEventEnvelope<T extends DomainEventType = DomainEventType> {
  readonly type: T;
  readonly aggregateType: AggregateType;
  readonly aggregateId: string;
  readonly occurredAt: string;
  readonly actorId?: string;
  readonly requestId?: string;
  readonly payload: Readonly<DomainEventPayloads[T]>;
}

export type DomainEvent = {
  [K in DomainEventType]: DomainEventEnvelope<K>;
}[DomainEventType];

export type DomainEventOf<T extends DomainEventType> = DomainEventEnvelope<T>;

export interface CreateDomainEventMeta {
  readonly now: Date;
  readonly aggregateType: AggregateType;
  readonly aggregateId: string;
  readonly actorId?: string;
  readonly requestId?: string;
}

/**
 * Pure factory creating an immutable, frozen `DomainEvent`.
 * Enforces explicit `now: Date` injection so state machines remain 100% deterministic.
 */
export function createDomainEvent<T extends DomainEventType>(
  type: T,
  payload: DomainEventPayloads[T],
  meta: CreateDomainEventMeta,
): DomainEventEnvelope<T> {
  if (!(meta.now instanceof Date) || Number.isNaN(meta.now.getTime())) {
    throw new TypeError('createDomainEvent requires a valid injected Date instance for meta.now');
  }

  const frozenPayload = Object.freeze({ ...payload });
  const event: DomainEventEnvelope<T> = {
    type,
    aggregateType: meta.aggregateType,
    aggregateId: meta.aggregateId,
    occurredAt: meta.now.toISOString(),
    ...(meta.actorId !== undefined ? { actorId: meta.actorId } : {}),
    ...(meta.requestId !== undefined ? { requestId: meta.requestId } : {}),
    payload: frozenPayload,
  };

  return Object.freeze(event);
}
