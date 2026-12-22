import { z } from 'zod';
import {
  ConversationStatusSchema,
  DealStageSchema,
  MessageKindSchema,
  ModeKeySchema,
  OfferStatusSchema,
  RiskSignalTypeSchema,
  VisitStatusSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  GeoPointSchema,
  LocalizedTextSchema,
  MAX_INR_INT32,
  MAX_PAGE_LIMIT,
} from '../envelopes.js';
import {
  ListingCardDtoSchema,
  ListingMediaDtoSchema,
  SellerPublicDtoSchema,
} from './listings.js';

// ============================================================================
// Conversations, Realtime Messages, Read Receipts & Offer/Visit Summaries
// (00 §5, 00 §7, 00 §14, 04 §1.7, 04 §2.7, 09 §2–3)
//
// SECURITY & PRIVACY INVARIANT (AGENTS.md §4):
// Counterpart summaries NEVER expose raw `phone`, `phoneE164`, or `email`.
// ============================================================================

export const ConversationIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type ConversationIdParam = z.infer<typeof ConversationIdParamSchema>;

export const ConversationRoleFilterSchema = z.enum(['all', 'buyer', 'seller']);
export type ConversationRoleFilter = z.infer<
  typeof ConversationRoleFilterSchema
>;
export const ConversationRoleFilter = ConversationRoleFilterSchema.enum;

export const ConversationsQuerySchema = z.object({
  role: ConversationRoleFilterSchema.default('all'),
  mode: ModeKeySchema.optional(),
  status: ConversationStatusSchema.optional(),
  listingId: z.string().uuid().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type ConversationsQuery = z.infer<typeof ConversationsQuerySchema>;

export const CreateConversationBodySchema = z.object({
  listingId: z.string().uuid(),
  initialMessage: z.string().trim().min(1).max(2000).optional(),
});
export type CreateConversationBody = z.infer<
  typeof CreateConversationBodySchema
>;

export const OfferSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
  amountInr: z
    .number()
    .int('Offer amount must be a positive whole rupee integer')
    .min(1)
    .max(MAX_INR_INT32),
  note: z.string().max(500).nullable(),
  exchangeText: z.string().max(500).nullable().optional(),
  status: OfferStatusSchema,
  counterOfId: z.string().uuid().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  respondedAt: z.string().datetime().nullable(),
});
export type OfferSummaryDto = z.infer<typeof OfferSummaryDtoSchema>;
// Alias matching 04 §1.7 `OfferDtoSchema`
export const OfferDtoSchema = OfferSummaryDtoSchema;
export type OfferDto = OfferSummaryDto;

export const SafeMeetSpotSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  names: LocalizedTextSchema.optional(),
  category: z.string().min(1),
  address: z.string().min(1),
  point: GeoPointSchema,
  distanceMeters: z.number().int().nonnegative().optional(),
  hoursNote: z.string().nullable(),
});
export type SafeMeetSpotSummaryDto = z.infer<
  typeof SafeMeetSpotSummaryDtoSchema
>;

export const VisitCustomLocationDtoSchema = z.object({
  label: z.string().min(1).max(160),
  point: GeoPointSchema,
});
export type VisitCustomLocationDto = z.infer<
  typeof VisitCustomLocationDtoSchema
>;

export const VisitSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  proposedById: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  status: VisitStatusSchema,
  safeMeetSpot: SafeMeetSpotSummaryDtoSchema.nullable(),
  customLocation: VisitCustomLocationDtoSchema.nullable(),
  notes: z.string().max(500).nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type VisitSummaryDto = z.infer<typeof VisitSummaryDtoSchema>;
// Canonical Phase 3 `VisitDtoSchema` / `VisitDto` (with `exactLocationRevealed`
// CONFIRMED-only invariant) is exported from `./visits.ts`.

export const MessageRiskWarningDtoSchema = z.object({
  signal: RiskSignalTypeSchema,
  bannerText: z.string().min(1),
});
export type MessageRiskWarningDto = z.infer<typeof MessageRiskWarningDtoSchema>;

export const MessageDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid().nullable(),
  type: MessageKindSchema,
  body: z.string().max(4000).nullable(),
  media: ListingMediaDtoSchema.nullable().optional(),
  offer: OfferSummaryDtoSchema.nullable().optional(),
  visit: VisitSummaryDtoSchema.nullable().optional(),
  riskWarnings: z.array(MessageRiskWarningDtoSchema).default([]),
  clientTempId: z.string().max(64).nullable().optional(),
  createdAt: z.string().datetime(),
});
export type MessageDto = z.infer<typeof MessageDtoSchema>;

export const ConversationListingSummaryDtoSchema = ListingCardDtoSchema.pick({
  id: true,
  publicCode: true,
  title: true,
  price: true,
  status: true,
  thumbnail: true,
  modeKey: true,
  categoryKey: true,
});
export type ConversationListingSummaryDto = z.infer<
  typeof ConversationListingSummaryDtoSchema
>;

export const ConversationCounterpartDtoSchema = SellerPublicDtoSchema.pick({
  id: true,
  displayName: true,
  avatarUrl: true,
  verifications: true,
  lastActiveAt: true,
});
export type ConversationCounterpartDto = z.infer<
  typeof ConversationCounterpartDtoSchema
>;

export const ConversationSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  listing: ConversationListingSummaryDtoSchema,
  buyerId: z.string().uuid(),
  sellerId: z.string().uuid(),
  counterpart: ConversationCounterpartDtoSchema,
  status: ConversationStatusSchema,
  dealStage: DealStageSchema,
  unreadCount: z.number().int().min(0),
  isArchived: z.boolean().default(false).optional(),
  isMuted: z.boolean().default(false).optional(),
  lastMessage: MessageDtoSchema.nullable(),
  activeOffer: OfferSummaryDtoSchema.nullable(),
  upcomingVisit: VisitSummaryDtoSchema.nullable().optional(),
  lastMessageAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ConversationSummaryDto = z.infer<
  typeof ConversationSummaryDtoSchema
>;

export const ConversationDetailDtoSchema = ConversationSummaryDtoSchema.extend({
  upcomingVisit: VisitSummaryDtoSchema.nullable(),
  counterpartLastReadAt: z.string().datetime().nullable().optional(),
  exactLocationRevealed: z.boolean().default(false).optional(),
  revealedPoint: GeoPointSchema.nullable().optional(),
  canSendMessages: z.boolean().default(true).optional(),
  canMakeOffer: z.boolean().default(false).optional(),
  version: z.number().int().positive().optional(),
  updatedAt: z.string().datetime().optional(),
});
export type ConversationDetailDto = z.infer<typeof ConversationDetailDtoSchema>;
// Alias matching 04 §1.7 `ConversationDtoSchema`
export const ConversationDtoSchema = ConversationDetailDtoSchema;
export type ConversationDto = ConversationDetailDto;

export const SendMessageKindSchema = z.enum(['TEXT', 'IMAGE']);
export type SendMessageKind = z.infer<typeof SendMessageKindSchema>;
export const SendMessageKind = SendMessageKindSchema.enum;

export const SendMessageBodySchema = z
  .object({
    type: SendMessageKindSchema.default('TEXT'),
    body: z.string().trim().min(1).max(2000).optional(),
    mediaId: z.string().uuid().optional(),
    clientTempId: z.string().trim().min(1).max(64).optional(),
  })
  .superRefine((msg, ctx) => {
    if (msg.type === 'TEXT' && !msg.body) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['body'],
        message: 'TEXT messages require a non-empty body',
      });
    }
    if (msg.type === 'IMAGE' && !msg.mediaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaId'],
        message: 'IMAGE messages require mediaId',
      });
    }
  });
export type SendMessageBody = z.infer<typeof SendMessageBodySchema>;

export const MessagesQuerySchema = z
  .object({
    cursor: z.string().min(1).max(512).optional(),
    after: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(30),
  })
  .superRefine((query, ctx) => {
    if (query.cursor !== undefined && query.after !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['after'],
        message:
          'Provide either cursor (backward history) or after (reconnect backfill), not both',
      });
    }
  });
export type MessagesQuery = z.infer<typeof MessagesQuerySchema>;

export const MarkConversationReadBodySchema = z.object({
  lastReadMessageId: z.string().uuid(),
});
export type MarkConversationReadBody = z.infer<
  typeof MarkConversationReadBodySchema
>;

export const MarkConversationReadResponseSchema = z.object({
  conversationId: z.string().uuid(),
  unreadCount: z.number().int().min(0),
  lastReadMessageId: z.string().uuid(),
});
export type MarkConversationReadResponse = z.infer<
  typeof MarkConversationReadResponseSchema
>;

export const ArchiveConversationBodySchema = z.object({
  archived: z.boolean().default(true),
});
export type ArchiveConversationBody = z.infer<
  typeof ArchiveConversationBodySchema
>;

export const ArchiveConversationResponseSchema = z.object({
  id: z.string().uuid(),
  archived: z.boolean(),
});
export type ArchiveConversationResponse = z.infer<
  typeof ArchiveConversationResponseSchema
>;
