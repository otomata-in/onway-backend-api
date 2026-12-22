import { z } from 'zod';
import {
  BoostPlanSchema,
  BoostStatusSchema,
  PaymentStatusSchema,
} from '../enums.js';
import { InrAmountSchema, LocalizedTextSchema } from '../envelopes.js';

// ============================================================================
// Listing Boosts, Checkout & Payment Webhook Envelope DTOs (Phase 2)
// ============================================================================

export const PaymentProviderSchema = z.enum([
  'RAZORPAY',
  'STRIPE',
  'MANUAL_TEST',
]);
export type PaymentProvider = z.infer<typeof PaymentProviderSchema>;
export const PaymentProvider = PaymentProviderSchema.enum;

export const BoostPlanDtoSchema = z.object({
  plan: BoostPlanSchema,
  name: LocalizedTextSchema,
  description: LocalizedTextSchema,
  durationDays: z.number().int().positive(),
  priceInr: InrAmountSchema,
  currency: z.literal('INR').default('INR'),
  features: z.array(z.string().min(1)),
  recommended: z.boolean().default(false),
});
export type BoostPlanDto = z.infer<typeof BoostPlanDtoSchema>;

export const BoostPlansListResponseSchema = z.object({
  plans: z.array(BoostPlanDtoSchema).min(1),
});
export type BoostPlansListResponse = z.infer<typeof BoostPlansListResponseSchema>;

export const CreateBoostCheckoutRequestSchema = z.object({
  listingId: z.string().uuid(),
  plan: BoostPlanSchema,
  provider: PaymentProviderSchema.default('RAZORPAY'),
  returnUrl: z.string().url().optional(),
});
export type CreateBoostCheckoutRequest = z.infer<
  typeof CreateBoostCheckoutRequestSchema
>;

export const BoostCheckoutResponseSchema = z.object({
  boostId: z.string().uuid(),
  paymentId: z.string().uuid(),
  listingId: z.string().uuid(),
  plan: BoostPlanSchema,
  provider: PaymentProviderSchema,
  providerOrderId: z.string().min(1).max(128),
  amountInr: InrAmountSchema,
  currency: z.literal('INR').default('INR'),
  status: PaymentStatusSchema,
  checkoutUrl: z.string().url().nullable().optional(),
  expiresAt: z.string().datetime(),
});
export type BoostCheckoutResponse = z.infer<typeof BoostCheckoutResponseSchema>;

export const PaymentWebhookEventTypeSchema = z.enum([
  'payment.authorized',
  'payment.captured',
  'payment.failed',
  'refund.processed',
  'order.paid',
]);
export type PaymentWebhookEventType = z.infer<typeof PaymentWebhookEventTypeSchema>;
export const PaymentWebhookEventType = PaymentWebhookEventTypeSchema.enum;

export const PaymentWebhookPayloadDtoSchema = z.object({
  provider: PaymentProviderSchema,
  eventId: z.string().min(1).max(128),
  eventType: PaymentWebhookEventTypeSchema,
  providerOrderId: z.string().min(1).max(128),
  providerPaymentId: z.string().min(1).max(128).nullable().optional(),
  amountInr: InrAmountSchema,
  currency: z.literal('INR').default('INR'),
  status: PaymentStatusSchema,
  occurredAt: z.string().datetime(),
  signature: z.string().min(1).max(512).optional(),
  rawMeta: z.record(z.string(), z.unknown()).optional(),
});
export type PaymentWebhookPayloadDto = z.infer<
  typeof PaymentWebhookPayloadDtoSchema
>;

export const ActiveBoostSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  listingId: z.string().uuid(),
  listingPublicCode: z.string().min(1),
  listingTitle: z.string().min(1),
  plan: BoostPlanSchema,
  status: BoostStatusSchema,
  paymentStatus: PaymentStatusSchema,
  amountInr: InrAmountSchema,
  startsAt: z.string().datetime().nullable(),
  endsAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ActiveBoostSummaryDto = z.infer<typeof ActiveBoostSummaryDtoSchema>;

export const MeBoostsResponseSchema = z.object({
  active: z.array(ActiveBoostSummaryDtoSchema),
  history: z.array(ActiveBoostSummaryDtoSchema),
});
export type MeBoostsResponse = z.infer<typeof MeBoostsResponseSchema>;
