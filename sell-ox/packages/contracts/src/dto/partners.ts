import { z } from 'zod';
import { GeoPointSchema, InrAmountSchema } from '../envelopes.js';
import { E164_PHONE_REGEX } from './auth.js';

// ============================================================================
// Phase 4 Movers, Vehicle Inspection & Property Legal Check Partner Contracts
// (01 §5 Phase 4, 01 §13.5)
//
// DOMAIN INVARIANTS:
// - `PartnerQuoteRequest` requires `pickupLocation` and `dropoffLocation` when
//   `partnerType === 'MOVERS'`.
// - `PartnerQuoteDto` enforces `totalAmountInr === baseAmountInr + taxAmountInr`.
// - `PartnerInspectionReportSummaryDto` enforces `checkpointsPassed <= checkpointsTotal`
//   and forbids `badgeEligible === true` when `verdict === 'FAIL'`.
// - `PartnerWebhookEventDto` includes SLA tracking + optional inspection report
//   summary (required when `eventType === 'partner.inspection.report_ready'`,
//   forbidden when `partnerType === 'MOVERS'`).
// ============================================================================

export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const PartnerTypeSchema = z.enum([
  'MOVERS',
  'VEHICLE_INSPECTION',
  'PROPERTY_LEGAL_CHECK',
]);
export type PartnerType = z.infer<typeof PartnerTypeSchema>;
export const PartnerType = PartnerTypeSchema.enum;

export const PartnerBookingStatusSchema = z.enum([
  'QUOTE_ISSUED',
  'BOOKING_REQUESTED',
  'CONFIRMED',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'SLA_BREACHED',
]);
export type PartnerBookingStatus = z.infer<typeof PartnerBookingStatusSchema>;
export const PartnerBookingStatus = PartnerBookingStatusSchema.enum;

export const PartnerSlaStatusSchema = z.enum([
  'ON_TRACK',
  'AT_RISK',
  'BREACHED',
  'MET',
]);
export type PartnerSlaStatus = z.infer<typeof PartnerSlaStatusSchema>;
export const PartnerSlaStatus = PartnerSlaStatusSchema.enum;

export const InspectionVerdictSchema = z.enum([
  'PASS',
  'PASS_WITH_ADVISORIES',
  'FAIL',
]);
export type InspectionVerdict = z.infer<typeof InspectionVerdictSchema>;
export const InspectionVerdict = InspectionVerdictSchema.enum;

export const PartnerWebhookEventTypeSchema = z.enum([
  'partner.booking.confirmed',
  'partner.agent.assigned',
  'partner.service.started',
  'partner.inspection.report_ready',
  'partner.booking.completed',
  'partner.booking.cancelled',
  'partner.sla.breached',
]);
export type PartnerWebhookEventType = z.infer<
  typeof PartnerWebhookEventTypeSchema
>;
export const PartnerWebhookEventType = PartnerWebhookEventTypeSchema.enum;

export const PartnerServiceLocationSchema = z.object({
  localityName: z.string().trim().min(1).max(120),
  district: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80).default('Kerala'),
  pincode: z
    .string()
    .regex(INDIAN_PINCODE_REGEX, 'Invalid 6-digit Indian PIN code')
    .optional(),
  point: GeoPointSchema.optional(),
  floorNumber: z.number().int().min(0).max(100).optional(),
  hasServiceLift: z.boolean().optional(),
});
export type PartnerServiceLocation = z.infer<
  typeof PartnerServiceLocationSchema
>;

export const PartnerSlaSummaryDtoSchema = z
  .object({
    promisedResponseMinutes: z.number().int().positive(),
    promisedCompletionHours: z.number().int().positive(),
    slaDueAt: z.string().datetime(),
    respondedAt: z.string().datetime().nullable().optional(),
    completedAt: z.string().datetime().nullable().optional(),
    status: PartnerSlaStatusSchema,
    breachReason: z.string().trim().min(1).max(500).nullable().optional(),
  })
  .superRefine((sla, ctx) => {
    if (
      sla.status === 'BREACHED' &&
      (!sla.breachReason || sla.breachReason.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['breachReason'],
        message: 'breachReason is required when SLA status is BREACHED',
      });
    }
  });
export type PartnerSlaSummaryDto = z.infer<typeof PartnerSlaSummaryDtoSchema>;

export const PartnerInspectionReportSummaryDtoSchema = z
  .object({
    reportId: z.string().trim().min(1).max(128),
    verdict: InspectionVerdictSchema,
    overallScorePct: z.number().int().min(0).max(100),
    checkpointsTotal: z.number().int().positive(),
    checkpointsPassed: z.number().int().min(0),
    majorIssuesCount: z.number().int().min(0).default(0),
    highlights: z
      .array(z.string().trim().min(1).max(240))
      .max(20)
      .default([]),
    reportUrl: z.string().url().nullable().optional(),
    inspectedAt: z.string().datetime(),
    badgeEligible: z.boolean(),
  })
  .superRefine((report, ctx) => {
    if (report.checkpointsPassed > report.checkpointsTotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['checkpointsPassed'],
        message: 'checkpointsPassed cannot exceed checkpointsTotal',
      });
    }
    if (report.verdict === 'FAIL' && report.badgeEligible) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['badgeEligible'],
        message: 'badgeEligible must be false when inspection verdict is FAIL',
      });
    }
  });
export type PartnerInspectionReportSummaryDto = z.infer<
  typeof PartnerInspectionReportSummaryDtoSchema
>;

export const PartnerQuoteRequestSchema = z
  .object({
    partnerType: PartnerTypeSchema,
    listingId: z.string().uuid(),
    pickupLocation: PartnerServiceLocationSchema.optional(),
    dropoffLocation: PartnerServiceLocationSchema.optional(),
    serviceLocation: PartnerServiceLocationSchema.optional(),
    preferredDate: z.string().datetime(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((req, ctx) => {
    if (req.partnerType === 'MOVERS') {
      if (!req.pickupLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pickupLocation'],
          message: 'pickupLocation is required for MOVERS quotes',
        });
      }
      if (!req.dropoffLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dropoffLocation'],
          message: 'dropoffLocation is required for MOVERS quotes',
        });
      }
    }
  });
export type PartnerQuoteRequest = z.infer<typeof PartnerQuoteRequestSchema>;

export const PartnerQuoteDtoSchema = z
  .object({
    quoteId: z.string().uuid(),
    partnerId: z.string().trim().min(1).max(64),
    partnerName: z.string().trim().min(1).max(120),
    partnerType: PartnerTypeSchema,
    listingId: z.string().uuid(),
    baseAmountInr: InrAmountSchema,
    taxAmountInr: InrAmountSchema,
    totalAmountInr: InrAmountSchema,
    currency: z.literal('INR').default('INR'),
    estimatedDistanceKm: z.number().nonnegative().nullable().optional(),
    sla: PartnerSlaSummaryDtoSchema,
    validUntil: z.string().datetime(),
    createdAt: z.string().datetime(),
  })
  .superRefine((quote, ctx) => {
    if (quote.totalAmountInr !== quote.baseAmountInr + quote.taxAmountInr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['totalAmountInr'],
        message: 'totalAmountInr must equal baseAmountInr + taxAmountInr',
      });
    }
  });
export type PartnerQuoteDto = z.infer<typeof PartnerQuoteDtoSchema>;

export const PartnerQuotesResponseSchema = z.object({
  quotes: z.array(PartnerQuoteDtoSchema),
});
export type PartnerQuotesResponse = z.infer<typeof PartnerQuotesResponseSchema>;

export const CreatePartnerBookingRequestSchema = z.object({
  quoteId: z.string().uuid(),
  listingId: z.string().uuid(),
  conversationId: z.string().uuid().optional(),
  scheduledAt: z.string().datetime(),
  contactName: z.string().trim().min(2).max(100),
  contactPhoneE164: z
    .string()
    .regex(E164_PHONE_REGEX, 'contactPhoneE164 must be valid E.164 format'),
  pickupLocation: PartnerServiceLocationSchema.optional(),
  dropoffLocation: PartnerServiceLocationSchema.optional(),
  serviceLocation: PartnerServiceLocationSchema.optional(),
  notes: z.string().trim().max(1000).optional(),
});
export type CreatePartnerBookingRequest = z.infer<
  typeof CreatePartnerBookingRequestSchema
>;

export const PartnerBookingDtoSchema = z
  .object({
    id: z.string().uuid(),
    quoteId: z.string().uuid(),
    partnerId: z.string().trim().min(1).max(64),
    partnerName: z.string().trim().min(1).max(120),
    partnerType: PartnerTypeSchema,
    listingId: z.string().uuid(),
    conversationId: z.string().uuid().nullable().optional(),
    requestedByUserId: z.string().uuid(),
    status: PartnerBookingStatusSchema,
    totalAmountInr: InrAmountSchema,
    currency: z.literal('INR').default('INR'),
    scheduledAt: z.string().datetime(),
    externalReference: z.string().trim().min(1).max(128).nullable().optional(),
    sla: PartnerSlaSummaryDtoSchema,
    inspectionReport:
      PartnerInspectionReportSummaryDtoSchema.nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((booking, ctx) => {
    if (
      booking.partnerType === 'MOVERS' &&
      booking.inspectionReport !== undefined &&
      booking.inspectionReport !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inspectionReport'],
        message: 'MOVERS bookings cannot include an inspectionReport',
      });
    }
  });
export type PartnerBookingDto = z.infer<typeof PartnerBookingDtoSchema>;

export const PartnerWebhookEventDtoSchema = z
  .object({
    eventId: z.string().trim().min(1).max(128),
    eventType: PartnerWebhookEventTypeSchema,
    partnerId: z.string().trim().min(1).max(64),
    partnerType: PartnerTypeSchema,
    bookingId: z.string().uuid(),
    externalReference: z.string().trim().min(1).max(128).optional(),
    bookingStatus: PartnerBookingStatusSchema,
    sla: PartnerSlaSummaryDtoSchema,
    inspectionReport:
      PartnerInspectionReportSummaryDtoSchema.nullable().optional(),
    occurredAt: z.string().datetime(),
    signature: z.string().trim().min(16).max(512),
  })
  .superRefine((evt, ctx) => {
    if (
      evt.partnerType === 'MOVERS' &&
      evt.inspectionReport !== undefined &&
      evt.inspectionReport !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inspectionReport'],
        message: 'MOVERS webhook events cannot include an inspectionReport',
      });
    }
    if (evt.eventType === 'partner.inspection.report_ready') {
      if (evt.partnerType === 'MOVERS') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['eventType'],
          message:
            'partner.inspection.report_ready is only valid for inspection partners',
        });
      }
      if (!evt.inspectionReport) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['inspectionReport'],
          message:
            'inspectionReport is required when eventType is partner.inspection.report_ready',
        });
      }
    }
    if (
      evt.eventType === 'partner.sla.breached' &&
      evt.sla.status !== 'BREACHED'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sla', 'status'],
        message:
          'sla.status must be BREACHED when eventType is partner.sla.breached',
      });
    }
  });
export type PartnerWebhookEventDto = z.infer<
  typeof PartnerWebhookEventDtoSchema
>;

export const PartnerWebhookAckResponseSchema = z.object({
  received: z.literal(true),
  eventId: z.string().min(1).max(128),
  processedAt: z.string().datetime(),
});
export type PartnerWebhookAckResponse = z.infer<
  typeof PartnerWebhookAckResponseSchema
>;
