import { z } from 'zod';
import { DealStageSchema, VisitStatusSchema } from '../enums.js';
import { GeoPointSchema, LocalizedTextSchema } from '../envelopes.js';
import {
  VisitCustomLocationDtoSchema,
  VisitSummaryDtoSchema,
} from './deals.js';

// ============================================================================
// Phase 3 Visit Scheduling, Turn-Taking Lifecycle & SafeMeetSpot DTOs
// (00 §5–§7, 01 US-03.07, US-09.04–09.05, 04 §2.7, 10 §8, 10 §19)
//
// SECURITY & PRIVACY INVARIANT (10 §8.3, §19.3):
// `exactLocationRevealed` can ONLY become `true` when `status === 'CONFIRMED'`
// (and `revealedPoint` is strictly suppressed whenever `exactLocationRevealed`
// is `false`). Cancelling or rescheduling revokes exact-location reveal.
// ============================================================================

export const MIN_VISIT_LEAD_MINUTES = 15;
export const VISIT_REMINDER_LEAD_HOURS = 2;
export const DEFAULT_SAFE_MEET_SPOTS_LIMIT = 20;
export const MAX_SAFE_MEET_SPOTS_LIMIT = 50;
export const DEFAULT_SAFE_MEET_SPOTS_RADIUS_KM = 10;
export const MAX_SAFE_MEET_SPOTS_RADIUS_KM = 50;

export const VisitIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type VisitIdParam = z.infer<typeof VisitIdParamSchema>;

export const SafeMeetSpotTypeSchema = z.enum([
  'TECHPARK_GATE',
  'POLICE_AID',
  'MALL',
  'FUEL_STATION',
  'METRO',
  'PUBLIC_LANDMARK',
]);
export type SafeMeetSpotType = z.infer<typeof SafeMeetSpotTypeSchema>;
export const SafeMeetSpotType = SafeMeetSpotTypeSchema.enum;

export const SafeMeetSpotDtoSchema = z.object({
  id: z.string().uuid(),
  localityId: z.string().uuid().nullable().optional(),
  name: z.string().min(1).max(160),
  names: LocalizedTextSchema,
  spotType: SafeMeetSpotTypeSchema,
  address: z.string().min(1).max(300),
  point: GeoPointSchema,
  distanceMeters: z.number().int().nonnegative().nullable().optional(),
  hasCctv: z.boolean().default(true),
  is24Hours: z.boolean().default(false),
  hoursNote: z.string().max(240).nullable().optional(),
  enabled: z.boolean().default(true),
});
export type SafeMeetSpotDto = z.infer<typeof SafeMeetSpotDtoSchema>;

export const SafeMeetSpotsQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radiusKm: z.coerce
    .number()
    .finite()
    .min(0.5)
    .max(MAX_SAFE_MEET_SPOTS_RADIUS_KM)
    .default(DEFAULT_SAFE_MEET_SPOTS_RADIUS_KM),
  spotType: SafeMeetSpotTypeSchema.optional(),
  localityId: z.string().uuid().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SAFE_MEET_SPOTS_LIMIT)
    .default(DEFAULT_SAFE_MEET_SPOTS_LIMIT),
});
export type SafeMeetSpotsQuery = z.infer<typeof SafeMeetSpotsQuerySchema>;

export const SafeMeetSpotsResponseSchema = z.object({
  items: z.array(SafeMeetSpotDtoSchema).max(MAX_SAFE_MEET_SPOTS_LIMIT),
});
export type SafeMeetSpotsResponse = z.infer<typeof SafeMeetSpotsResponseSchema>;

// ============================================================================
// Visit Lifecycle Mutation Requests
// ============================================================================

export const ProposeVisitRequestSchema = z
  .object({
    scheduledAt: z.string().datetime(),
    safeMeetSpotId: z.string().uuid().optional(),
    customLocation: VisitCustomLocationDtoSchema.optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((req, ctx) => {
    const hasSafeSpot = Boolean(req.safeMeetSpotId);
    const hasCustom = Boolean(req.customLocation);
    if (!hasSafeSpot && !hasCustom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['safeMeetSpotId'],
        message: 'Provide either safeMeetSpotId or customLocation to propose a visit',
      });
    }
    if (hasSafeSpot && hasCustom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customLocation'],
        message: 'Provide either safeMeetSpotId or customLocation, not both',
      });
    }
  });
export type ProposeVisitRequest = z.infer<typeof ProposeVisitRequestSchema>;

export const ConfirmVisitRequestSchema = z.object({
  note: z.string().trim().max(500).optional(),
  revealExactLocation: z.boolean().default(false).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type ConfirmVisitRequest = z.infer<typeof ConfirmVisitRequestSchema>;

export const RescheduleVisitRequestSchema = z
  .object({
    scheduledAt: z.string().datetime(),
    safeMeetSpotId: z.string().uuid().nullable().optional(),
    customLocation: VisitCustomLocationDtoSchema.nullable().optional(),
    notes: z.string().trim().max(500).optional(),
    expectedVersion: z.number().int().positive().optional(),
  })
  .superRefine((req, ctx) => {
    if (req.safeMeetSpotId && req.customLocation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customLocation'],
        message: 'Provide either safeMeetSpotId or customLocation on reschedule, not both',
      });
    }
  });
export type RescheduleVisitRequest = z.infer<
  typeof RescheduleVisitRequestSchema
>;

export const CancelVisitRequestSchema = z.object({
  reason: z.string().trim().min(1).max(240).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type CancelVisitRequest = z.infer<typeof CancelVisitRequestSchema>;

export const VisitCompletionOutcomeSchema = z.enum(['COMPLETED', 'NO_SHOW']);
export type VisitCompletionOutcome = z.infer<
  typeof VisitCompletionOutcomeSchema
>;
export const VisitCompletionOutcome = VisitCompletionOutcomeSchema.enum;

export const CompleteVisitRequestSchema = z.object({
  outcome: VisitCompletionOutcomeSchema.default('COMPLETED'),
  notes: z.string().trim().max(500).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type CompleteVisitRequest = z.infer<typeof CompleteVisitRequestSchema>;

// ============================================================================
// Canonical VisitDto with `exactLocationRevealed` CONFIRMED-Only Invariant
// ============================================================================

export const VisitDtoSchema = VisitSummaryDtoSchema.extend({
  status: VisitStatusSchema,
  exactLocationRevealed: z.boolean().default(false),
  revealedPoint: GeoPointSchema.nullable().optional(),
  confirmedAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
  cancelledAt: z.string().datetime().nullable().optional(),
  dealStage: DealStageSchema.optional(),
  version: z.number().int().positive().default(1).optional(),
}).superRefine((visit, ctx) => {
  if (visit.exactLocationRevealed && visit.status !== 'CONFIRMED') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['exactLocationRevealed'],
      message:
        'exactLocationRevealed can only be true when visit status is CONFIRMED',
    });
  }
  if (!visit.exactLocationRevealed && visit.revealedPoint != null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['revealedPoint'],
      message:
        'revealedPoint must be null or omitted when exactLocationRevealed is false',
    });
  }
});
export type VisitDto = z.infer<typeof VisitDtoSchema>;
