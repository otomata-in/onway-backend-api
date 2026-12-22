import { z } from 'zod';
import {
  ModeKeySchema,
  ReportReasonSchema,
  ReportStatusSchema,
  ReportTargetTypeSchema,
  VerificationStatusSchema,
  VerificationTypeSchema,
} from '../enums.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../envelopes.js';
import { E164_PHONE_REGEX, SIX_DIGIT_OTP_REGEX } from './auth.js';

// ============================================================================
// Verification, Reports, User Blocks, Statutory Grievances & Public Profiles
// (00 §5, 00 §7, 04 §2.8–2.9, 04 §2.11, 11 §10.4, DEC-001 REC-03)
//
// SECURITY & PRIVACY INVARIANT (AGENTS.md §4):
// `PublicUserProfileDtoSchema`, `BlockUserDtoSchema`, and
// `VerificationRecordDtoSchema` NEVER expose raw `phone`, `phoneE164`, `email`,
// exact home coordinates, KYC document numbers, or internal `riskScore`.
// ============================================================================

export const UserIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type UserIdParam = z.infer<typeof UserIdParamSchema>;

// ============================================================================
// 1. Email OTP & Trust Verification (`POST /v1/verification/email/*`, `04 §2.9`)
// ============================================================================

export const EmailVerificationRequestBodySchema = z.object({
  email: z.string().trim().email().max(120),
});
export type EmailVerificationRequestBody = z.infer<
  typeof EmailVerificationRequestBodySchema
>;

export const EmailVerificationRequestResponseSchema = z.object({
  challengeId: z.string().uuid(),
  expiresAt: z.string().datetime(),
  resendAfterSec: z.number().int().nonnegative().default(60).optional(),
  maskedEmail: z.string().min(3),
});
export type EmailVerificationRequestResponse = z.infer<
  typeof EmailVerificationRequestResponseSchema
>;

export const EmailVerificationVerifyBodySchema = z.object({
  challengeId: z.string().uuid(),
  code: z
    .string()
    .regex(
      SIX_DIGIT_OTP_REGEX,
      'Email verification code must be a 6-digit numeric code',
    ),
});
export type EmailVerificationVerifyBody = z.infer<
  typeof EmailVerificationVerifyBodySchema
>;

export const VerificationRecordDtoSchema = z.object({
  id: z.string().uuid().optional(),
  type: VerificationTypeSchema,
  status: VerificationStatusSchema,
  maskedTarget: z.string().min(1).nullable().optional(),
  verifiedAt: z.string().datetime().nullable(),
  rejectedReason: z.string().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});
export type VerificationRecordDto = z.infer<typeof VerificationRecordDtoSchema>;

// ============================================================================
// 2. Reports & Blocks (`POST /v1/reports`, `/v1/users/:id/block`, `/v1/me/blocks`)
// ============================================================================

export const CreateReportBodySchema = z.object({
  targetType: ReportTargetTypeSchema,
  targetId: z.string().uuid(),
  reason: ReportReasonSchema,
  details: z.string().trim().min(1).max(1000).optional(),
});
export type CreateReportBody = z.infer<typeof CreateReportBodySchema>;

export const ReportDtoSchema = z.object({
  reportId: z.string().uuid(),
  targetType: ReportTargetTypeSchema.optional(),
  targetId: z.string().uuid().optional(),
  reason: ReportReasonSchema.optional(),
  status: ReportStatusSchema,
  createdAt: z.string().datetime().optional(),
});
export type ReportDto = z.infer<typeof ReportDtoSchema>;

export const BlockActionResponseSchema = z.object({
  blockedUserId: z.string().uuid(),
  blocked: z.boolean(),
});
export type BlockActionResponse = z.infer<typeof BlockActionResponseSchema>;

export const BlockUserDtoSchema = z.object({
  userId: z.string().uuid(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  blockedAt: z.string().datetime(),
});
export type BlockUserDto = z.infer<typeof BlockUserDtoSchema>;

// ============================================================================
// 3. IT Rules 2021 Statutory Grievance Tickets (`/v1/grievances` — 11 §10.4)
// ============================================================================

export const GrievanceCategorySchema = z.enum([
  'IT_RULES_TAKEDOWN',
  'NCII_CRITICAL',
  'IMPERSONATION',
  'PRIVACY_DPDP',
  'MODERATION_DISPUTE',
  'OTHER',
]);
export type GrievanceCategory = z.infer<typeof GrievanceCategorySchema>;
export const GrievanceCategory = GrievanceCategorySchema.enum;

export const GrievanceStatusSchema = z.enum([
  'OPEN',
  'ACKNOWLEDGED',
  'IN_REVIEW',
  'RESOLVED',
  'REJECTED',
]);
export type GrievanceStatus = z.infer<typeof GrievanceStatusSchema>;
export const GrievanceStatus = GrievanceStatusSchema.enum;

export const CreateGrievanceBodySchema = z.object({
  contactName: z.string().trim().min(2).max(100),
  contactEmail: z.string().trim().email().max(120),
  contactPhone: z.string().regex(E164_PHONE_REGEX).optional(),
  category: GrievanceCategorySchema,
  subject: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(4000),
  targetListingId: z.string().uuid().optional(),
  isStatutory: z.boolean().default(false).optional(),
});
export type CreateGrievanceBody = z.infer<typeof CreateGrievanceBodySchema>;

export const GrievanceTicketDtoSchema = z.object({
  id: z.string().uuid(),
  ticketCode: z.string().min(4),
  category: GrievanceCategorySchema,
  subject: z.string().min(1),
  description: z.string().min(1).optional(),
  targetListingId: z.string().uuid().nullable().optional(),
  status: GrievanceStatusSchema,
  isStatutory: z.boolean(),
  acknowledgedAt: z.string().datetime().nullable(),
  slaDueAt: z.string().datetime(),
  resolutionNotes: z.string().nullable().optional(),
  resolvedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type GrievanceTicketDto = z.infer<typeof GrievanceTicketDtoSchema>;

// ============================================================================
// 4. Public User / Seller Profile (`GET /v1/users/:id`, `.../listings` — 04 §2.8)
// ============================================================================

export const PublicUserProfileDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1),
  bio: z.string().max(500).nullable().optional(),
  avatarUrl: z.string().url().nullable(),
  localityName: z.string().min(1).nullable().optional(),
  district: z.string().min(1).nullable().optional(),
  verifications: z.array(VerificationTypeSchema),
  ratingAvg: z.number().min(0).max(5).nullable(),
  ratingCount: z.number().int().min(0),
  soldCount: z.number().int().min(0),
  activeListingCount: z.number().int().min(0),
  responseTimeMinutes: z.number().int().nonnegative().nullable(),
  responseRatePct: z.number().int().min(0).max(100).nullable().optional(),
  memberSince: z.string().datetime(),
  lastActiveAt: z.string().datetime().nullable(),
  isProSeller: z.boolean(),
  isDealer: z.boolean().optional(),
});
export type PublicUserProfileDto = z.infer<typeof PublicUserProfileDtoSchema>;

export const PublicUserListingsStatusSchema = z.enum(['ACTIVE', 'SOLD']);
export type PublicUserListingsStatus = z.infer<
  typeof PublicUserListingsStatusSchema
>;
export const PublicUserListingsStatus = PublicUserListingsStatusSchema.enum;

export const PublicUserListingsQuerySchema = z.object({
  status: PublicUserListingsStatusSchema.default('ACTIVE'),
  mode: ModeKeySchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type PublicUserListingsQuery = z.infer<
  typeof PublicUserListingsQuerySchema
>;
