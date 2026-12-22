import { z } from 'zod';
import { MAX_INR_INT32 } from '../envelopes.js';
import { PaymentProviderSchema } from './boosts.js';

// ============================================================================
// Phase 4 Compliance-Gated Protected Reservation / Token Hold Contracts
// (00 §1 D-17, 01 §5 Phase 4, 01 §13.5, 01 §17 OQ-7)
//
// REGULATORY & FINANCIAL INVARIANTS:
// - Runtime endpoints remain feature-gated behind
//   `RESERVATIONS_COMPLIANCE_APPROVED=true` until RBI PA / nodal escrow sign-off.
// - Every token reservation hold is strictly capped at BOTH:
//   1. `holdAmountInr <= Math.floor(listingPriceInr * 0.05)` (`<= 5%` of listing price)
//   2. `holdAmountInr <= 25_000` INR (`<= ₹25,000` absolute token cap)
// - Whole integer INR rupees only (zero paise, `00 D-21`).
// - `buyerId !== sellerId` (no self-reservation).
// ============================================================================

export const RESERVATION_COMPLIANCE_ENV_FLAG =
  'RESERVATIONS_COMPLIANCE_APPROVED' as const;
export const MAX_RESERVATION_HOLD_INR = 25_000 as const;
export const MAX_RESERVATION_HOLD_PCT = 0.05 as const;
export const MIN_RESERVATION_HOLD_HOURS = 1 as const;
export const MAX_RESERVATION_HOLD_HOURS = 168 as const;
export const DEFAULT_RESERVATION_HOLD_HOURS = 48 as const;
export const HANDOVER_CONFIRMATION_PIN_REGEX = /^[0-9]{6}$/;

/**
 * Computes the maximum permitted whole-rupee token hold for a listing price:
 * `min(25_000, floor(listingPriceInr * 0.05))`.
 */
export function computeMaxReservationHoldInr(listingPriceInr: number): number {
  if (!Number.isFinite(listingPriceInr) || listingPriceInr <= 0) {
    return 0;
  }
  const fivePctFloor = Math.floor(listingPriceInr * MAX_RESERVATION_HOLD_PCT);
  return Math.min(MAX_RESERVATION_HOLD_INR, fivePctFloor);
}

export const ReservationHoldStatusSchema = z.enum([
  'PENDING_CAPTURE',
  'HELD',
  'RELEASED_TO_SELLER',
  'REFUNDED_TO_BUYER',
  'EXPIRED',
  'CANCELLED',
]);
export type ReservationHoldStatus = z.infer<typeof ReservationHoldStatusSchema>;
export const ReservationHoldStatus = ReservationHoldStatusSchema.enum;

export const ReservationRefundReasonSchema = z.enum([
  'BUYER_CANCELLED_WITHIN_WINDOW',
  'SELLER_NO_SHOW',
  'INSPECTION_FAILED',
  'ITEM_MISREPRESENTED',
  'MUTUAL_CANCELLATION',
  'HOLD_EXPIRED',
  'ADMIN_DISPUTE_RESOLUTION',
]);
export type ReservationRefundReason = z.infer<
  typeof ReservationRefundReasonSchema
>;
export const ReservationRefundReason = ReservationRefundReasonSchema.enum;

export const ReservationIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type ReservationIdParam = z.infer<typeof ReservationIdParamSchema>;

function validateHoldCap(
  payload: { listingPriceInr: number; holdAmountInr: number },
  ctx: z.RefinementCtx,
) {
  const maxFivePctInr = Math.floor(
    payload.listingPriceInr * MAX_RESERVATION_HOLD_PCT,
  );
  if (payload.holdAmountInr > MAX_RESERVATION_HOLD_INR) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['holdAmountInr'],
      message: `holdAmountInr cannot exceed ₹${MAX_RESERVATION_HOLD_INR} maximum token hold cap`,
    });
  }
  if (payload.holdAmountInr > maxFivePctInr) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['holdAmountInr'],
      message: `holdAmountInr (₹${payload.holdAmountInr}) cannot exceed 5% of listingPriceInr (max ₹${maxFivePctInr})`,
    });
  }
}

export const CreateReservationHoldRequestSchema = z
  .object({
    listingId: z.string().uuid(),
    conversationId: z.string().uuid(),
    listingPriceInr: z
      .number()
      .int('listingPriceInr must be a whole rupee integer')
      .positive('listingPriceInr must be positive for token reservations')
      .max(MAX_INR_INT32),
    holdAmountInr: z
      .number()
      .int('holdAmountInr must be a whole rupee integer')
      .positive('holdAmountInr must be at least ₹1')
      .max(
        MAX_RESERVATION_HOLD_INR,
        `holdAmountInr cannot exceed ₹${MAX_RESERVATION_HOLD_INR} maximum token hold cap`,
      ),
    holdDurationHours: z
      .number()
      .int()
      .min(MIN_RESERVATION_HOLD_HOURS)
      .max(MAX_RESERVATION_HOLD_HOURS)
      .default(DEFAULT_RESERVATION_HOLD_HOURS),
    provider: PaymentProviderSchema.default('RAZORPAY'),
    complianceDisclosureAccepted: z
      .boolean()
      .default(true)
      .refine(
        (accepted) => accepted === true,
        'complianceDisclosureAccepted must be true',
      ),
    returnUrl: z.string().url().optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((req, ctx) => {
    validateHoldCap(req, ctx);
  });
export type CreateReservationHoldRequest = z.infer<
  typeof CreateReservationHoldRequestSchema
>;

export const ReservationHoldDtoSchema = z
  .object({
    id: z.string().uuid(),
    listingId: z.string().uuid(),
    conversationId: z.string().uuid(),
    buyerId: z.string().uuid(),
    sellerId: z.string().uuid(),
    listingPriceInr: z.number().int().positive().max(MAX_INR_INT32),
    holdAmountInr: z.number().int().positive().max(MAX_RESERVATION_HOLD_INR),
    currency: z.literal('INR').default('INR'),
    status: ReservationHoldStatusSchema,
    provider: PaymentProviderSchema,
    providerOrderId: z.string().min(1).max(128).nullable().optional(),
    providerEscrowRef: z.string().min(1).max(128).nullable().optional(),
    complianceGateEnabled: z.literal(true).default(true),
    checkoutUrl: z.string().url().nullable().optional(),
    expiresAt: z.string().datetime(),
    capturedAt: z.string().datetime().nullable().optional(),
    releasedAt: z.string().datetime().nullable().optional(),
    refundedAt: z.string().datetime().nullable().optional(),
    refundReason: ReservationRefundReasonSchema.nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((hold, ctx) => {
    validateHoldCap(hold, ctx);
    if (hold.buyerId === hold.sellerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['buyerId'],
        message: 'buyerId and sellerId must be distinct users',
      });
    }
    if (hold.status === 'RELEASED_TO_SELLER') {
      if (!hold.releasedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['releasedAt'],
          message:
            'releasedAt timestamp is required when status is RELEASED_TO_SELLER',
        });
      }
      if (hold.refundedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['refundedAt'],
          message:
            'refundedAt must be null when status is RELEASED_TO_SELLER',
        });
      }
    }
    if (hold.status === 'REFUNDED_TO_BUYER') {
      if (!hold.refundedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['refundedAt'],
          message:
            'refundedAt timestamp is required when status is REFUNDED_TO_BUYER',
        });
      }
      if (hold.releasedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['releasedAt'],
          message: 'releasedAt must be null when status is REFUNDED_TO_BUYER',
        });
      }
    }
  });
export type ReservationHoldDto = z.infer<typeof ReservationHoldDtoSchema>;

export const ReleaseReservationRequestSchema = z.object({
  handoverConfirmationCode: z
    .string()
    .trim()
    .regex(
      HANDOVER_CONFIRMATION_PIN_REGEX,
      'handoverConfirmationCode must be a 6-digit numeric handover verification code',
    ),
  notes: z.string().trim().max(500).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type ReleaseReservationRequest = z.infer<
  typeof ReleaseReservationRequestSchema
>;

export const RefundReservationRequestSchema = z.object({
  reason: ReservationRefundReasonSchema,
  notes: z.string().trim().max(1000).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type RefundReservationRequest = z.infer<
  typeof RefundReservationRequestSchema
>;
