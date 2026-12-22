import { z } from 'zod';
import { VerificationTypeSchema } from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';

// ============================================================================
// Phase 3 Post-Deal Verified Reviews (`1..5` Stars, 14d Submit, 48h Single Edit)
// (00 §6–§7, 01 US-12.04, 04 §2.8, 10 §13)
//
// SECURITY & PRIVACY INVARIANT (AGENTS.md §4):
// Reviewer summaries NEVER expose raw `phone`, `phoneE164`, `email`, or
// private location coordinates.
// ============================================================================

export const MIN_REVIEW_RATING = 1;
export const MAX_REVIEW_RATING = 5;
export const REVIEW_SUBMIT_WINDOW_DAYS = 14;
export const REVIEW_EDIT_WINDOW_HOURS = 48;
export const MAX_REVIEW_EDITS = 1;
export const MAX_REVIEW_TAGS = 5;
export const MAX_REVIEW_COMMENT_LENGTH = 600;

const FORTY_EIGHT_HOURS_MS = REVIEW_EDIT_WINDOW_HOURS * 60 * 60 * 1000;

export const DealReviewIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type DealReviewIdParam = z.infer<typeof DealReviewIdParamSchema>;

export const DealReviewTagSchema = z.enum([
  'PUNCTUAL',
  'FAIR_PRICE',
  'ITEM_AS_DESCRIBED',
  'RESPONSIVE',
  'POLITE',
]);
export type DealReviewTag = z.infer<typeof DealReviewTagSchema>;
export const DealReviewTag = DealReviewTagSchema.enum;

export const ReviewRatingStarsSchema = z
  .number()
  .int('Star rating must be an integer between 1 and 5')
  .min(MIN_REVIEW_RATING)
  .max(MAX_REVIEW_RATING);
export type ReviewRatingStars = z.infer<typeof ReviewRatingStarsSchema>;

export const DealReviewerSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  verifications: z.array(VerificationTypeSchema).default([]),
});
export type DealReviewerSummaryDto = z.infer<
  typeof DealReviewerSummaryDtoSchema
>;

export const CreateDealReviewRequestSchema = z
  .object({
    rating: ReviewRatingStarsSchema,
    comment: z
      .string()
      .trim()
      .min(1)
      .max(MAX_REVIEW_COMMENT_LENGTH)
      .optional(),
    tags: z.array(DealReviewTagSchema).max(MAX_REVIEW_TAGS).default([]),
  })
  .superRefine((req, ctx) => {
    if (new Set(req.tags).size !== req.tags.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tags'],
        message: 'tags must not contain duplicate values',
      });
    }
  });
export type CreateDealReviewRequest = z.infer<
  typeof CreateDealReviewRequestSchema
>;

export const UpdateDealReviewRequestSchema = z
  .object({
    rating: ReviewRatingStarsSchema.optional(),
    comment: z
      .string()
      .trim()
      .min(1)
      .max(MAX_REVIEW_COMMENT_LENGTH)
      .nullable()
      .optional(),
    tags: z.array(DealReviewTagSchema).max(MAX_REVIEW_TAGS).optional(),
  })
  .superRefine((req, ctx) => {
    if (
      req.rating === undefined &&
      req.comment === undefined &&
      req.tags === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rating'],
        message:
          'Provide at least one of rating, comment, or tags when editing a review within the 48h window',
      });
    }
    if (req.tags && new Set(req.tags).size !== req.tags.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tags'],
        message: 'tags must not contain duplicate values',
      });
    }
  });
export type UpdateDealReviewRequest = z.infer<
  typeof UpdateDealReviewRequestSchema
>;

export const DealReviewDtoSchema = z
  .object({
    id: z.string().uuid(),
    conversationId: z.string().uuid(),
    listingId: z.string().uuid().nullable().optional(),
    listingTitle: z.string().min(1).nullable().optional(),
    reviewerId: z.string().uuid(),
    revieweeId: z.string().uuid(),
    reviewer: DealReviewerSummaryDtoSchema.optional(),
    rating: ReviewRatingStarsSchema,
    comment: z.string().max(MAX_REVIEW_COMMENT_LENGTH).nullable(),
    tags: z.array(DealReviewTagSchema).max(MAX_REVIEW_TAGS).default([]),
    editCount: z.number().int().min(0).max(MAX_REVIEW_EDITS).default(0),
    editedAt: z.string().datetime().nullable().optional(),
    editableUntil: z.string().datetime().nullable().optional(),
    isHidden: z.boolean().default(false).optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime().optional(),
  })
  .superRefine((review, ctx) => {
    if (review.reviewerId === review.revieweeId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['revieweeId'],
        message: 'reviewerId and revieweeId cannot be identical',
      });
    }
    if (review.editedAt != null) {
      const createdMs = Date.parse(review.createdAt);
      const editedMs = Date.parse(review.editedAt);
      if (editedMs < createdMs || editedMs - createdMs > FORTY_EIGHT_HOURS_MS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['editedAt'],
          message: `Review edits must occur within ${REVIEW_EDIT_WINDOW_HOURS} hours of creation`,
        });
      }
    }
  });
export type DealReviewDto = z.infer<typeof DealReviewDtoSchema>;

export const UserReviewsListQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type UserReviewsListQuery = z.infer<typeof UserReviewsListQuerySchema>;

export const UserReviewsListResponseSchema = z.object({
  items: z.array(DealReviewDtoSchema),
  ratingAvg: z.number().min(0).max(MAX_REVIEW_RATING).nullable(),
  ratingCount: z.number().int().min(0),
  pagination: PaginationMetaSchema,
});
export type UserReviewsListResponse = z.infer<
  typeof UserReviewsListResponseSchema
>;
