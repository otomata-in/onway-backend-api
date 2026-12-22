import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  ListingStatusSchema,
  ListingTypeSchema,
  ModeKeySchema,
  ReportReasonSchema,
  ReportStatusSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  UserStatusSchema,
  VerificationTypeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  GeoPointSchema,
  InrAmountSchema,
  MAX_PAGE_LIMIT,
} from '../envelopes.js';

// ============================================================================
// Phase 1 Minimal Internal Moderation & Admin Metrics DTOs (`/v1/admin/*`)
// (00 §5, 00 §7, 04 §2.14, 09 §12, 11 §8.1–8.3)
//
// ACCESS CONTROL INVARIANT (`04 §2.14`):
// Every `/v1/admin/*` route requires `UserRole` in `['MODERATOR', 'ADMIN']`
// (`403 FORBIDDEN` for standard `USER` callers) and appends immutable
// `ModerationAction` audit records.
// ============================================================================

export const ModerationQueueFilterKindSchema = z.enum([
  'ALL',
  'REPORTED',
  'PENDING_REVIEW',
  'HIGH_RISK',
]);
export type ModerationQueueFilterKind = z.infer<
  typeof ModerationQueueFilterKindSchema
>;
export const ModerationQueueFilterKind = ModerationQueueFilterKindSchema.enum;

export const ModerationQueueQuerySchema = z.object({
  kind: ModerationQueueFilterKindSchema.default('ALL'),
  mode: ModeKeySchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type ModerationQueueQuery = z.infer<typeof ModerationQueueQuerySchema>;

export const ModerationRiskSignalSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  signalType: RiskSignalTypeSchema,
  riskLevel: RiskLevelSchema,
  score: z.number().int().min(0).max(100),
  details: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.string().datetime(),
});
export type ModerationRiskSignalSummaryDto = z.infer<
  typeof ModerationRiskSignalSummaryDtoSchema
>;

export const ModerationReportSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  reporterId: z.string().uuid(),
  reason: ReportReasonSchema,
  details: z.string().nullable(),
  status: ReportStatusSchema,
  createdAt: z.string().datetime(),
});
export type ModerationReportSummaryDto = z.infer<
  typeof ModerationReportSummaryDtoSchema
>;

export const ModerationSellerSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1),
  status: UserStatusSchema,
  trustScore: z.number().int().min(0).max(100),
  strikeCount60d: z.number().int().min(0),
  verifications: z.array(VerificationTypeSchema),
  createdAt: z.string().datetime(),
});
export type ModerationSellerSummaryDto = z.infer<
  typeof ModerationSellerSummaryDtoSchema
>;

export const ModerationListingSnapshotDtoSchema = z.object({
  id: z.string().uuid(),
  publicCode: z.string().min(1),
  modeKey: ModeKeySchema,
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  listingType: ListingTypeSchema,
  status: ListingStatusSchema,
  title: z.string().min(1),
  priceInr: InrAmountSchema,
  localityName: z.string().min(1),
  district: z.string().min(1),
  publicLocation: GeoPointSchema,
  thumbnailUrl: z.string().url().nullable(),
  isPromoted: z.boolean().default(false),
  publishedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ModerationListingSnapshotDto = z.infer<
  typeof ModerationListingSnapshotDtoSchema
>;

export const ModerationQueueItemDtoSchema = z.object({
  listing: ModerationListingSnapshotDtoSchema,
  seller: ModerationSellerSummaryDtoSchema,
  priorityScore: z.number().finite().nonnegative(),
  highestRiskScore: z.number().int().min(0).max(100),
  riskLevel: RiskLevelSchema,
  openReportCount: z.number().int().min(0),
  verifiedReportCount: z.number().int().min(0).default(0),
  hasOpenAppeal: z.boolean().default(false),
  riskSignals: z.array(ModerationRiskSignalSummaryDtoSchema),
  openReports: z.array(ModerationReportSummaryDtoSchema),
  queuedSince: z.string().datetime(),
});
export type ModerationQueueItemDto = z.infer<
  typeof ModerationQueueItemDtoSchema
>;

// ============================================================================
// Moderate Listing (`POST /v1/admin/listings/:id/moderate` — 04 §2.14)
// ============================================================================

export const ListingModerationActionSchema = z.enum([
  'APPROVE',
  'REJECT',
  'REMOVE',
  'RESTORE',
]);
export type ListingModerationAction = z.infer<
  typeof ListingModerationActionSchema
>;
export const ListingModerationAction = ListingModerationActionSchema.enum;

export const ModerateListingBodySchema = z.object({
  action: ListingModerationActionSchema,
  reasonCode: z.string().trim().min(2).max(64),
  note: z.string().trim().max(1000).optional(),
  resolveReportIds: z.array(z.string().uuid()).max(100).optional(),
});
export type ModerateListingBody = z.infer<typeof ModerateListingBodySchema>;

export const ModerateListingResponseSchema = z.object({
  listingId: z.string().uuid(),
  newStatus: ListingStatusSchema,
  moderationActionId: z.string().uuid(),
});
export type ModerateListingResponse = z.infer<
  typeof ModerateListingResponseSchema
>;

// ============================================================================
// Warn / Suspend / Unsuspend User (`POST /v1/admin/users/:id/suspend` — 04 §2.14)
// ============================================================================

export const UserModerationActionSchema = z.enum([
  'WARN_USER',
  'SUSPEND_USER',
  'UNSUSPEND_USER',
]);
export type UserModerationAction = z.infer<typeof UserModerationActionSchema>;
export const UserModerationAction = UserModerationActionSchema.enum;

export const SuspendUserBodySchema = z.object({
  action: UserModerationActionSchema,
  reason: z.string().trim().min(3).max(500),
  reasonCode: z.string().trim().min(2).max(64).optional(),
  durationDays: z.number().int().min(1).max(3650).nullable().optional(),
});
export type SuspendUserBody = z.infer<typeof SuspendUserBodySchema>;

export const SuspendUserResponseSchema = z.object({
  userId: z.string().uuid(),
  status: UserStatusSchema,
  suspendedUntil: z.string().datetime().nullable().optional(),
  moderationActionId: z.string().uuid(),
});
export type SuspendUserResponse = z.infer<typeof SuspendUserResponseSchema>;

// ============================================================================
// Operational Metrics (`GET /v1/admin/metrics` — 04 §2.14)
// ============================================================================

export const AdminMetricsDtoSchema = z.object({
  openReports: z.number().int().min(0),
  pendingReviewListings: z.number().int().min(0),
  highRiskListingsLast24h: z.number().int().min(0),
  activeListingsByMode: z.record(z.string(), z.number().int().min(0)),
  newUsersLast24h: z.number().int().min(0),
  mcpCallsLast24h: z.number().int().min(0),
  medianModerationSlaMinutes: z.number().finite().nonnegative().nullable(),
});
export type AdminMetricsDto = z.infer<typeof AdminMetricsDtoSchema>;
