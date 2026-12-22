import { z } from 'zod';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';
import { SellerPublicDtoSchema } from './listings.js';

// ============================================================================
// Public Listing Q&A DTOs (Phase 2)
//
// SECURITY & PRIVACY INVARIANT:
// Asker/answerer projections NEVER expose raw phone, phoneE164, email, or
// private location.
// ============================================================================

export const QuestionIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type QuestionIdParam = z.infer<typeof QuestionIdParamSchema>;

export const QuestionAuthorSummaryDtoSchema = SellerPublicDtoSchema.pick({
  id: true,
  displayName: true,
  avatarUrl: true,
  verifications: true,
});
export type QuestionAuthorSummaryDto = z.infer<
  typeof QuestionAuthorSummaryDtoSchema
>;

export const CreateQuestionRequestSchema = z.object({
  body: z.string().trim().min(5).max(500),
  isAnonymous: z.boolean().default(false),
});
export type CreateQuestionRequest = z.infer<typeof CreateQuestionRequestSchema>;

export const AnswerQuestionRequestSchema = z.object({
  answer: z.string().trim().min(2).max(1000),
});
export type AnswerQuestionRequest = z.infer<typeof AnswerQuestionRequestSchema>;

export const ListingQuestionDtoSchema = z.object({
  id: z.string().uuid(),
  listingId: z.string().uuid(),
  asker: QuestionAuthorSummaryDtoSchema.nullable(),
  body: z.string().min(1).max(500),
  answer: z.string().min(1).max(1000).nullable(),
  answeredBy: QuestionAuthorSummaryDtoSchema.nullable(),
  answeredAt: z.string().datetime().nullable(),
  isPinned: z.boolean().default(false),
  isVisible: z.boolean().default(true),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ListingQuestionDto = z.infer<typeof ListingQuestionDtoSchema>;

export const ListingQuestionsQuerySchema = z.object({
  answeredOnly: z.coerce.boolean().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type ListingQuestionsQuery = z.infer<typeof ListingQuestionsQuerySchema>;

export const ListingQuestionsListResponseSchema = z.object({
  items: z.array(ListingQuestionDtoSchema),
  totalCount: z.number().int().min(0),
  unansweredCount: z.number().int().min(0),
  pagination: PaginationMetaSchema,
});
export type ListingQuestionsListResponse = z.infer<
  typeof ListingQuestionsListResponseSchema
>;
