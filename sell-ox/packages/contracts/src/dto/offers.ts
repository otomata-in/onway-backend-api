import { z } from 'zod';
import { DealStageSchema, OfferStatusSchema } from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_INR_INT32,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';
import {
  ConversationRoleFilterSchema,
  OfferSummaryDtoSchema,
} from './deals.js';

// ============================================================================
// Structured Offers, Exchange Proposal Notes & Masked Calling DTOs (Phase 2)
//
// NOTE: `OfferSummaryDtoSchema` / `OfferDtoSchema` remain canonically defined
// in `./deals.ts` to avoid duplicate exports.
// ============================================================================

export const OFFER_DEFAULT_EXPIRY_HOURS = 48;
export const OFFER_MIN_EXPIRY_HOURS = 1;
export const OFFER_MAX_EXPIRY_HOURS = 168; // 7 days

export const OfferIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type OfferIdParam = z.infer<typeof OfferIdParamSchema>;

const OfferAmountInrSchema = z
  .number()
  .int('Offer amount must be a positive whole rupee integer')
  .min(1)
  .max(MAX_INR_INT32);

export const CreateOfferRequestSchema = z.object({
  amountInr: OfferAmountInrSchema,
  note: z.string().trim().max(500).optional(),
  exchangeText: z.string().trim().max(500).optional(),
  expiresInHours: z
    .number()
    .int()
    .min(OFFER_MIN_EXPIRY_HOURS)
    .max(OFFER_MAX_EXPIRY_HOURS)
    .default(OFFER_DEFAULT_EXPIRY_HOURS),
  expiresAt: z.string().datetime().optional(),
});
export type CreateOfferRequest = z.infer<typeof CreateOfferRequestSchema>;

export const CounterOfferRequestSchema = z.object({
  amountInr: OfferAmountInrSchema,
  note: z.string().trim().max(500).optional(),
  exchangeText: z.string().trim().max(500).optional(),
  expiresInHours: z
    .number()
    .int()
    .min(OFFER_MIN_EXPIRY_HOURS)
    .max(OFFER_MAX_EXPIRY_HOURS)
    .default(OFFER_DEFAULT_EXPIRY_HOURS),
  expiresAt: z.string().datetime().optional(),
});
export type CounterOfferRequest = z.infer<typeof CounterOfferRequestSchema>;

export const AcceptOfferRequestSchema = z.object({
  note: z.string().trim().max(500).optional(),
});
export type AcceptOfferRequest = z.infer<typeof AcceptOfferRequestSchema>;

export const DeclineOfferRequestSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type DeclineOfferRequest = z.infer<typeof DeclineOfferRequestSchema>;

export const WithdrawOfferRequestSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type WithdrawOfferRequest = z.infer<typeof WithdrawOfferRequestSchema>;

export const OfferActionResponseSchema = z.object({
  offer: OfferSummaryDtoSchema,
  dealStage: DealStageSchema.optional(),
});
export type OfferActionResponse = z.infer<typeof OfferActionResponseSchema>;

export const ListOffersQuerySchema = z.object({
  conversationId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
  role: ConversationRoleFilterSchema.default('all'),
  status: OfferStatusSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type ListOffersQuery = z.infer<typeof ListOffersQuerySchema>;

export const ListOffersResponseSchema = z.object({
  items: z.array(OfferSummaryDtoSchema),
  pagination: PaginationMetaSchema,
});
export type ListOffersResponse = z.infer<typeof ListOffersResponseSchema>;

// ============================================================================
// Masked Calling Relay DTOs (Phase 2 — privacy-preserving phone bridge)
// ============================================================================

export const MaskedCallInitiateRequestSchema = z
  .object({
    conversationId: z.string().uuid().optional(),
    listingId: z.string().uuid().optional(),
  })
  .superRefine((req, ctx) => {
    if (!req.conversationId && !req.listingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['conversationId'],
        message: 'Provide either conversationId or listingId to initiate a masked call',
      });
    }
  });
export type MaskedCallInitiateRequest = z.infer<
  typeof MaskedCallInitiateRequestSchema
>;

export const MaskedCallStatusSchema = z.enum([
  'INITIATED',
  'RINGING',
  'CONNECTED',
  'ENDED',
  'FAILED',
]);
export type MaskedCallStatus = z.infer<typeof MaskedCallStatusSchema>;
export const MaskedCallStatus = MaskedCallStatusSchema.enum;

export const MaskedCallResponseSchema = z.object({
  callId: z.string().uuid(),
  maskedNumber: z.string().min(6).max(32),
  status: MaskedCallStatusSchema,
  expiresAt: z.string().datetime(),
  providerRef: z.string().min(1).max(128).optional(),
});
export type MaskedCallResponse = z.infer<typeof MaskedCallResponseSchema>;
