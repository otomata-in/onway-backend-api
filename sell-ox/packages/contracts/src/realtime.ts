import { z } from 'zod';
import {
  AgentActionKindSchema,
  AgentActionStatusSchema,
  ConversationStatusSchema,
  DealStageSchema,
  ListingStatusSchema,
  MessageKindSchema,
  NotificationTypeSchema,
  OfferStatusSchema,
  RiskSignalTypeSchema,
  VisitStatusSchema,
} from './enums.js';
import { ErrorCodeSchema } from './errors.js';
import { GeoPointSchema, MAX_INR_INT32 } from './envelopes.js';

// ============================================================================
// Socket.IO `/rt` Namespace, Rooms & Event Dictionaries (00 §9 + DEC-001)
// ============================================================================

export const RT_NAMESPACE = '/rt' as const;

export function rtUserRoom(userId: string): `user:${string}` {
  return `user:${userId}`;
}

export function rtConversationRoom(
  conversationId: string,
): `conversation:${string}` {
  return `conversation:${conversationId}`;
}

export const RT_CLIENT_EVENTS = {
  CONVERSATION_JOIN: 'conversation:join',
  CONVERSATION_LEAVE: 'conversation:leave',
  TYPING: 'typing',
  READ_ACK: 'read:ack',
  PRESENCE_PING: 'presence:ping',
  AUTH_REFRESH: 'auth:refresh',
} as const;

export const RT_CLIENT_EVENT_NAMES = [
  RT_CLIENT_EVENTS.CONVERSATION_JOIN,
  RT_CLIENT_EVENTS.CONVERSATION_LEAVE,
  RT_CLIENT_EVENTS.TYPING,
  RT_CLIENT_EVENTS.READ_ACK,
  RT_CLIENT_EVENTS.PRESENCE_PING,
  RT_CLIENT_EVENTS.AUTH_REFRESH,
] as const;

export const RtClientEventNameSchema = z.enum(RT_CLIENT_EVENT_NAMES);
export type RtClientEventName = z.infer<typeof RtClientEventNameSchema>;

export const RT_SERVER_EVENTS = {
  MESSAGE_NEW: 'message:new',
  MESSAGE_ACK: 'message:ack',
  MESSAGE_READ: 'message:read',
  TYPING: 'typing',
  OFFER_UPDATED: 'offer:updated',
  VISIT_UPDATED: 'visit:updated',
  CONVERSATION_UPDATED: 'conversation:updated',
  NOTIFICATION_NEW: 'notification:new',
  AGENT_ACTION_NEW: 'agent_action:new',
  AGENT_ACTION_UPDATED: 'agent_action:updated',
  LISTING_STATUS_CHANGED: 'listing:status_changed',
} as const;

export const RT_SERVER_EVENT_NAMES = [
  RT_SERVER_EVENTS.MESSAGE_NEW,
  RT_SERVER_EVENTS.MESSAGE_ACK,
  RT_SERVER_EVENTS.MESSAGE_READ,
  RT_SERVER_EVENTS.TYPING,
  RT_SERVER_EVENTS.OFFER_UPDATED,
  RT_SERVER_EVENTS.VISIT_UPDATED,
  RT_SERVER_EVENTS.CONVERSATION_UPDATED,
  RT_SERVER_EVENTS.NOTIFICATION_NEW,
  RT_SERVER_EVENTS.AGENT_ACTION_NEW,
  RT_SERVER_EVENTS.AGENT_ACTION_UPDATED,
  RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
] as const;

export const RtServerEventNameSchema = z.enum(RT_SERVER_EVENT_NAMES);
export type RtServerEventName = z.infer<typeof RtServerEventNameSchema>;

export const RtAckResponseSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: ErrorCodeSchema,
    message: z.string().min(1).optional(),
  }),
]);
export type RtAckResponse = z.infer<typeof RtAckResponseSchema>;

// ============================================================================
// Client -> Server Event Payloads (00 §9, 04 §4.4, DEC-001 PCC-09-Realtime)
// ============================================================================

export const RtConversationJoinPayloadSchema = z.object({
  conversationId: z.string().uuid(),
});
export type RtConversationJoinPayload = z.infer<
  typeof RtConversationJoinPayloadSchema
>;

export const RtConversationLeavePayloadSchema = z.object({
  conversationId: z.string().uuid(),
});
export type RtConversationLeavePayload = z.infer<
  typeof RtConversationLeavePayloadSchema
>;

export const RtClientTypingPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  isTyping: z.boolean(),
});
export type RtClientTypingPayload = z.infer<typeof RtClientTypingPayloadSchema>;

export const RtReadAckPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  lastReadMessageId: z.string().uuid(),
});
export type RtReadAckPayload = z.infer<typeof RtReadAckPayloadSchema>;

export const RtPresencePingPayloadSchema = z.object({
  clientTimestampIso: z.string().datetime().optional(),
});
export type RtPresencePingPayload = z.infer<typeof RtPresencePingPayloadSchema>;

export const RtAuthRefreshPayloadSchema = z.object({
  token: z.string().min(1),
});
export type RtAuthRefreshPayload = z.infer<typeof RtAuthRefreshPayloadSchema>;

// ============================================================================
// Server -> Client Embedded Entity Summaries & Event Payloads (00 §9, 04 §4.5)
// ============================================================================

export const RtOfferPayloadEntitySchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
  amountInr: z.number().int().min(1).max(MAX_INR_INT32),
  note: z.string().max(500).nullable(),
  status: OfferStatusSchema,
  counterOfId: z.string().uuid().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  respondedAt: z.string().datetime().nullable(),
});
export type RtOfferPayloadEntity = z.infer<typeof RtOfferPayloadEntitySchema>;

export const RtSafeMeetSpotSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  category: z.string().min(1),
  address: z.string().min(1),
  point: GeoPointSchema,
  distanceMeters: z.number().int().nonnegative().optional(),
  hoursNote: z.string().nullable(),
});

export const RtVisitPayloadEntitySchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  proposedById: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  status: VisitStatusSchema,
  safeMeetSpot: RtSafeMeetSpotSummarySchema.nullable(),
  customLocation: z
    .object({
      label: z.string().min(1),
      point: GeoPointSchema,
    })
    .nullable(),
  notes: z.string().max(500).nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type RtVisitPayloadEntity = z.infer<typeof RtVisitPayloadEntitySchema>;

export const RtMessageRiskWarningSchema = z.object({
  signal: RiskSignalTypeSchema,
  bannerText: z.string().min(1),
});

export const RtMessagePayloadEntitySchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid().nullable(),
  type: MessageKindSchema,
  body: z.string().nullable(),
  media: z.record(z.string(), z.unknown()).nullable().optional(),
  offer: RtOfferPayloadEntitySchema.nullable().optional(),
  visit: RtVisitPayloadEntitySchema.nullable().optional(),
  riskWarnings: z.array(RtMessageRiskWarningSchema).default([]),
  clientTempId: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});
export type RtMessagePayloadEntity = z.infer<
  typeof RtMessagePayloadEntitySchema
>;

export const RtConversationPayloadEntitySchema = z.object({
  id: z.string().uuid(),
  listingId: z.string().uuid().optional(),
  buyerId: z.string().uuid(),
  sellerId: z.string().uuid(),
  status: ConversationStatusSchema,
  dealStage: DealStageSchema,
  unreadCount: z.number().int().min(0),
  lastMessage: RtMessagePayloadEntitySchema.nullable().optional(),
  activeOffer: RtOfferPayloadEntitySchema.nullable().optional(),
  upcomingVisit: RtVisitPayloadEntitySchema.nullable().optional(),
  lastMessageAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type RtConversationPayloadEntity = z.infer<
  typeof RtConversationPayloadEntitySchema
>;

export const RtNotificationPayloadEntitySchema = z.object({
  id: z.string().uuid(),
  type: NotificationTypeSchema,
  title: z.string().min(1),
  body: z.string().min(1),
  deepLink: z.string().startsWith('sellox://'),
  createdAt: z.string().datetime(),
});
export type RtNotificationPayloadEntity = z.infer<
  typeof RtNotificationPayloadEntitySchema
>;

export const RtAgentActionPayloadEntitySchema = z.object({
  id: z.string().uuid(),
  kind: AgentActionKindSchema,
  status: AgentActionStatusSchema,
  clientName: z.string().min(1),
  summary: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
  listingId: z.string().uuid().nullable(),
  resultEntityId: z.string().uuid().nullable(),
  failureReason: z.string().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  resolvedAt: z.string().datetime().nullable(),
});
export type RtAgentActionPayloadEntity = z.infer<
  typeof RtAgentActionPayloadEntitySchema
>;

export const RtMessageNewPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  message: RtMessagePayloadEntitySchema,
});
export type RtMessageNewPayload = z.infer<typeof RtMessageNewPayloadSchema>;

export const RtMessageAckPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  clientTempId: z.string().min(1),
  messageId: z.string().uuid(),
  createdAt: z.string().datetime(),
});
export type RtMessageAckPayload = z.infer<typeof RtMessageAckPayloadSchema>;

export const RtMessageReadPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  userId: z.string().uuid(),
  lastReadMessageId: z.string().uuid(),
  readAt: z.string().datetime().optional(),
});
export type RtMessageReadPayload = z.infer<typeof RtMessageReadPayloadSchema>;

export const RtTypingPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  userId: z.string().uuid(),
  isTyping: z.boolean(),
});
export type RtTypingPayload = z.infer<typeof RtTypingPayloadSchema>;

export const RtOfferUpdatedPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  offer: RtOfferPayloadEntitySchema,
});
export type RtOfferUpdatedPayload = z.infer<typeof RtOfferUpdatedPayloadSchema>;

export const RtVisitUpdatedPayloadSchema = z.object({
  conversationId: z.string().uuid(),
  visit: RtVisitPayloadEntitySchema,
});
export type RtVisitUpdatedPayload = z.infer<typeof RtVisitUpdatedPayloadSchema>;

export const RtConversationUpdatedPayloadSchema = z.object({
  conversation: RtConversationPayloadEntitySchema,
});
export type RtConversationUpdatedPayload = z.infer<
  typeof RtConversationUpdatedPayloadSchema
>;

export const RtNotificationNewPayloadSchema = z.object({
  notification: RtNotificationPayloadEntitySchema,
  unreadCount: z.number().int().min(0).optional(),
});
export type RtNotificationNewPayload = z.infer<
  typeof RtNotificationNewPayloadSchema
>;

export const RtAgentActionNewPayloadSchema = z.object({
  agentAction: RtAgentActionPayloadEntitySchema,
});
export type RtAgentActionNewPayload = z.infer<
  typeof RtAgentActionNewPayloadSchema
>;

export const RtAgentActionUpdatedPayloadSchema = z.object({
  agentAction: RtAgentActionPayloadEntitySchema,
});
export type RtAgentActionUpdatedPayload = z.infer<
  typeof RtAgentActionUpdatedPayloadSchema
>;

export const RtListingStatusChangedPayloadSchema = z.object({
  listingId: z.string().uuid(),
  status: ListingStatusSchema,
  reason: z.string().min(1).optional(),
});
export type RtListingStatusChangedPayload = z.infer<
  typeof RtListingStatusChangedPayloadSchema
>;

// ============================================================================
// Event -> Payload Schema Registries & Parsers
// ============================================================================

export const RT_CLIENT_PAYLOAD_SCHEMAS = {
  [RT_CLIENT_EVENTS.CONVERSATION_JOIN]: RtConversationJoinPayloadSchema,
  [RT_CLIENT_EVENTS.CONVERSATION_LEAVE]: RtConversationLeavePayloadSchema,
  [RT_CLIENT_EVENTS.TYPING]: RtClientTypingPayloadSchema,
  [RT_CLIENT_EVENTS.READ_ACK]: RtReadAckPayloadSchema,
  [RT_CLIENT_EVENTS.PRESENCE_PING]: RtPresencePingPayloadSchema,
  [RT_CLIENT_EVENTS.AUTH_REFRESH]: RtAuthRefreshPayloadSchema,
} as const;

export type RtClientEventMap = {
  [K in RtClientEventName]: z.infer<(typeof RT_CLIENT_PAYLOAD_SCHEMAS)[K]>;
};

export const RT_SERVER_PAYLOAD_SCHEMAS = {
  [RT_SERVER_EVENTS.MESSAGE_NEW]: RtMessageNewPayloadSchema,
  [RT_SERVER_EVENTS.MESSAGE_ACK]: RtMessageAckPayloadSchema,
  [RT_SERVER_EVENTS.MESSAGE_READ]: RtMessageReadPayloadSchema,
  [RT_SERVER_EVENTS.TYPING]: RtTypingPayloadSchema,
  [RT_SERVER_EVENTS.OFFER_UPDATED]: RtOfferUpdatedPayloadSchema,
  [RT_SERVER_EVENTS.VISIT_UPDATED]: RtVisitUpdatedPayloadSchema,
  [RT_SERVER_EVENTS.CONVERSATION_UPDATED]: RtConversationUpdatedPayloadSchema,
  [RT_SERVER_EVENTS.NOTIFICATION_NEW]: RtNotificationNewPayloadSchema,
  [RT_SERVER_EVENTS.AGENT_ACTION_NEW]: RtAgentActionNewPayloadSchema,
  [RT_SERVER_EVENTS.AGENT_ACTION_UPDATED]: RtAgentActionUpdatedPayloadSchema,
  [RT_SERVER_EVENTS.LISTING_STATUS_CHANGED]:
    RtListingStatusChangedPayloadSchema,
} as const;

export type RtServerEventMap = {
  [K in RtServerEventName]: z.infer<(typeof RT_SERVER_PAYLOAD_SCHEMAS)[K]>;
};

export function parseRtClientPayload<K extends RtClientEventName>(
  event: K,
  payload: unknown,
): RtClientEventMap[K] {
  return RT_CLIENT_PAYLOAD_SCHEMAS[event].parse(payload) as RtClientEventMap[K];
}

export function parseRtServerPayload<K extends RtServerEventName>(
  event: K,
  payload: unknown,
): RtServerEventMap[K] {
  return RT_SERVER_PAYLOAD_SCHEMAS[event].parse(payload) as RtServerEventMap[K];
}
