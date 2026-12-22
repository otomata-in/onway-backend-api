import { z } from 'zod';
import {
  AppealStatusSchema,
  ModerationActionTypeSchema,
  ReportTargetTypeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';

// ============================================================================
// Phase 3 Moderation Appeals (7-Day Window) & Four-Eyes Admin Adjudication DTOs
// (00 §5–§7, 01 US-19.01, 04 §2.14, 09 §12.4, 10 §16)
//
// GOVERNANCE INVARIANT (10 §16.4):
// Four-Eyes Principle: `reviewerId` MUST NEVER equal `originalModeratorId`
// (or `appellantId`), and `CreateModerationAppealRequest` is valid only within
// 7 days of the contested `REJECT` / `REMOVE` / `SUSPEND_USER` action.
// ============================================================================

export const APPEAL_SUBMISSION_WINDOW_DAYS = 7;
export const MAX_APPEAL_EVIDENCE_MEDIA_IDS = 5;

const SEVEN_DAYS_MS = APPEAL_SUBMISSION_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export const ModerationAppealIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type ModerationAppealIdParam = z.infer<
  typeof ModerationAppealIdParamSchema
>;

export const AppealableModerationActionTypeSchema = z.enum([
  'REJECT',
  'REMOVE',
  'SUSPEND_USER',
]);
export type AppealableModerationActionType = z.infer<
  typeof AppealableModerationActionTypeSchema
>;
export const AppealableModerationActionType =
  AppealableModerationActionTypeSchema.enum;

export const CreateModerationAppealRequestSchema = z
  .object({
    moderationActionId: z.string().uuid(),
    reasonText: z.string().trim().min(10).max(2000),
    evidenceMediaIds: z
      .array(z.string().uuid())
      .max(MAX_APPEAL_EVIDENCE_MEDIA_IDS)
      .default([]),
  })
  .superRefine((req, ctx) => {
    if (new Set(req.evidenceMediaIds).size !== req.evidenceMediaIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['evidenceMediaIds'],
        message: 'evidenceMediaIds must not contain duplicate media IDs',
      });
    }
  });
export type CreateModerationAppealRequest = z.infer<
  typeof CreateModerationAppealRequestSchema
>;

export const ModerationAppealDecisionSchema = z.enum([
  'APPROVE_OVERTURN',
  'REJECT_UPHOLD',
]);
export type ModerationAppealDecision = z.infer<
  typeof ModerationAppealDecisionSchema
>;
export const ModerationAppealDecision = ModerationAppealDecisionSchema.enum;

export const DecideModerationAppealRequestSchema = z.object({
  decision: ModerationAppealDecisionSchema,
  reasonCode: z.string().trim().min(2).max(64),
  decisionNote: z.string().trim().max(1000).optional(),
  expectedVersion: z.number().int().positive().optional(),
});
export type DecideModerationAppealRequest = z.infer<
  typeof DecideModerationAppealRequestSchema
>;

export const ModerationAppealDtoSchema = z
  .object({
    id: z.string().uuid(),
    moderationActionId: z.string().uuid(),
    originalModeratorId: z.string().uuid(),
    actionType: ModerationActionTypeSchema.optional(),
    targetType: ReportTargetTypeSchema.optional(),
    targetId: z.string().uuid().optional(),
    isTier4PermanentBan: z.boolean().default(false).optional(),
    appellantId: z.string().uuid(),
    reviewerId: z.string().uuid().nullable(),
    status: AppealStatusSchema,
    reasonCode: z.string().min(2).max(64).nullable().optional(),
    reasonText: z.string().min(10).max(2000),
    evidenceMediaIds: z
      .array(z.string().uuid())
      .max(MAX_APPEAL_EVIDENCE_MEDIA_IDS)
      .default([]),
    decisionNote: z.string().max(1000).nullable(),
    actionCreatedAt: z.string().datetime().optional(),
    decidedAt: z.string().datetime().nullable(),
    version: z.number().int().positive().default(1).optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((appeal, ctx) => {
    if (
      appeal.reviewerId !== null &&
      appeal.reviewerId === appeal.originalModeratorId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reviewerId'],
        message:
          'Four-eyes rule violation: reviewerId must not equal originalModeratorId',
      });
    }
    if (
      appeal.reviewerId !== null &&
      appeal.reviewerId === appeal.appellantId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reviewerId'],
        message: 'reviewerId must not equal appellantId',
      });
    }
    if (appeal.actionCreatedAt !== undefined) {
      const actionMs = Date.parse(appeal.actionCreatedAt);
      const appealMs = Date.parse(appeal.createdAt);
      if (appealMs < actionMs || appealMs - actionMs > SEVEN_DAYS_MS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['createdAt'],
          message: `Moderation appeals must be submitted within ${APPEAL_SUBMISSION_WINDOW_DAYS} days of the contested action`,
        });
      }
    }
    if (
      (appeal.status === 'UPHELD' || appeal.status === 'OVERTURNED') &&
      (appeal.reviewerId === null || appeal.decidedAt === null)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['status'],
        message:
          'Terminal appeal statuses (UPHELD / OVERTURNED) require non-null reviewerId and decidedAt',
      });
    }
  });
export type ModerationAppealDto = z.infer<typeof ModerationAppealDtoSchema>;

export const AdminAppealsListQuerySchema = z.object({
  status: AppealStatusSchema.optional(),
  targetType: ReportTargetTypeSchema.optional(),
  excludeModeratorId: z.string().uuid().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type AdminAppealsListQuery = z.infer<typeof AdminAppealsListQuerySchema>;

export const AdminAppealsListResponseSchema = z.object({
  items: z.array(ModerationAppealDtoSchema),
  pagination: PaginationMetaSchema,
});
export type AdminAppealsListResponse = z.infer<
  typeof AdminAppealsListResponseSchema
>;
