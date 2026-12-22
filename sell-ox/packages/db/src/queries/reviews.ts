import {
  Prisma,
  type ConversationStatus,
  type DealStage,
  type ListingStatus,
  type PrismaClient,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type { DbQueryExecutor } from './types.js';

export const REVIEW_ELIGIBILITY_WINDOW_DAYS = 14 as const;
export const REVIEW_SINGLE_EDIT_WINDOW_HOURS = 48 as const;
export const REVIEW_LIST_DEFAULT_LIMIT = 20 as const;
export const REVIEW_LIST_MAX_LIMIT = 50 as const;

export type DbMutationExecutor = Pick<PrismaClient, '$queryRaw' | '$executeRaw'>;

export type ReviewIneligibilityReason =
  | 'ELIGIBLE'
  | 'NOT_FOUND'
  | 'NOT_PARTICIPANT'
  | 'CONVERSATION_BLOCKED'
  | 'DEAL_NOT_COMPLETED'
  | 'WINDOW_EXPIRED'
  | 'ALREADY_REVIEWED';

export interface ReviewEligibilityCheckInput {
  readonly conversationId: string;
  readonly reviewerId: string;
  readonly now?: Date | undefined;
}

export interface ReviewEligibilityResult {
  readonly eligible: boolean;
  readonly reason: ReviewIneligibilityReason;
  readonly conversationId: string;
  readonly listingId: string | null;
  readonly reviewerId: string;
  readonly reviewerRole: 'BUYER' | 'SELLER' | null;
  readonly revieweeId: string | null;
  readonly conversationStatus: ConversationStatus | null;
  readonly dealStage: DealStage | null;
  readonly listingStatus: ListingStatus | null;
  readonly hasVerifiedInteraction: boolean;
  readonly eligibleAnchorAt: Date | null;
  readonly windowClosesAt: Date | null;
  readonly existingReviewId: string | null;
  readonly canEditExistingReview: boolean;
}

export interface UserRatingStatsSnapshot {
  readonly userId: string;
  readonly ratingAvg: number;
  readonly ratingCount: number;
}

export interface PublicReviewRow {
  readonly id: string;
  readonly conversationId: string;
  readonly reviewer: {
    readonly id: string;
    readonly displayName: string;
    readonly avatarUrl: string | null;
  };
  readonly revieweeId: string;
  readonly rating: number;
  readonly tags: readonly string[];
  readonly comment: string | null;
  readonly listingId: string;
  readonly listingPublicCode: string;
  readonly listingTitle: string;
  readonly editedAt: Date | null;
  readonly createdAt: Date;
}

export interface PublicReviewsListResult {
  readonly items: readonly PublicReviewRow[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

export interface SubmitReviewDbInput {
  readonly conversationId: string;
  readonly reviewerId: string;
  readonly rating: number;
  readonly comment?: string | null | undefined;
  readonly tags?: readonly string[] | undefined;
  readonly now?: Date | undefined;
}

export interface SubmitReviewDbResult {
  readonly reviewId: string;
  readonly conversationId: string;
  readonly reviewerId: string;
  readonly revieweeId: string;
  readonly rating: number;
  readonly comment: string | null;
  readonly tags: readonly string[];
  readonly createdAt: Date;
  readonly revieweeStats: UserRatingStatsSnapshot;
}

interface RawEligibilityRow {
  conversation_id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  conversation_status: ConversationStatus;
  deal_stage: DealStage;
  listing_status: ListingStatus;
  listing_sold_at: Date | null;
  conversation_updated_at: Date;
  has_accepted_offer: boolean;
  latest_completed_visit_at: Date | null;
  has_completed_visit: boolean;
  buyer_msg_count: number;
  seller_msg_count: number;
  existing_review_id: string | null;
  existing_review_edit_count: number | null;
  existing_review_is_hidden: boolean | null;
  existing_review_created_at: Date | null;
}

/**
 * Evaluates post-deal review eligibility for `(conversationId, reviewerId)`
 * (`POST /v1/conversations/:id/review`, `10 §13.3`, `04 §2.8`):
 * - Reviewer must be `buyerId` or `sellerId` (counterparty becomes `revieweeId`).
 * - Conversation must not be `BLOCKED`.
 * - Deal must be completed: `deal_stage = 'COMPLETED'` OR (`listing.status = 'SOLD'` with
 *   accepted offer, completed visit, or two-way buyer+seller messages).
 * - Current timestamp must lie within `14 days` of deal completion / `sold_at`.
 * - At most 1 review per `(conversationId, reviewerId)` (`alreadyReviewed` check), plus
 *   reports `canEditExistingReview` within the single `48h` edit window.
 */
export async function checkReviewEligibility(
  input: ReviewEligibilityCheckInput,
  db?: DbQueryExecutor,
): Promise<ReviewEligibilityResult> {
  const executor = db ?? getPrismaClient();
  const now = input.now ?? new Date();

  const rows = await executor.$queryRaw<RawEligibilityRow[]>(Prisma.sql`
    SELECT
      c.id AS conversation_id,
      c.listing_id,
      c.buyer_id,
      c.seller_id,
      c.status AS conversation_status,
      c.deal_stage,
      l.status AS listing_status,
      l.sold_at AS listing_sold_at,
      c.updated_at AS conversation_updated_at,
      EXISTS (
        SELECT 1
        FROM public.offers o
        WHERE o.conversation_id = c.id AND o.status = 'ACCEPTED'
      ) AS has_accepted_offer,
      (
        SELECT MAX(v.completed_at)
        FROM public.visits v
        WHERE v.conversation_id = c.id AND v.status = 'COMPLETED'
      ) AS latest_completed_visit_at,
      EXISTS (
        SELECT 1
        FROM public.visits v
        WHERE v.conversation_id = c.id AND v.status = 'COMPLETED'
      ) AS has_completed_visit,
      (
        SELECT COUNT(*)::int
        FROM public.messages m
        WHERE m.conversation_id = c.id
          AND m.sender_id = c.buyer_id
          AND m.deleted_at IS NULL
      ) AS buyer_msg_count,
      (
        SELECT COUNT(*)::int
        FROM public.messages m
        WHERE m.conversation_id = c.id
          AND m.sender_id = c.seller_id
          AND m.deleted_at IS NULL
      ) AS seller_msg_count,
      r.id AS existing_review_id,
      r.edit_count AS existing_review_edit_count,
      r.is_hidden AS existing_review_is_hidden,
      r.created_at AS existing_review_created_at
    FROM public.conversations c
    JOIN public.listings l ON l.id = c.listing_id
    LEFT JOIN public.reviews r
      ON r.conversation_id = c.id
     AND r.reviewer_id = ${input.reviewerId}::uuid
    WHERE c.id = ${input.conversationId}::uuid
    LIMIT 1
  `);

  const row = rows[0];
  if (!row) {
    return {
      eligible: false,
      reason: 'NOT_FOUND',
      conversationId: input.conversationId,
      listingId: null,
      reviewerId: input.reviewerId,
      reviewerRole: null,
      revieweeId: null,
      conversationStatus: null,
      dealStage: null,
      listingStatus: null,
      hasVerifiedInteraction: false,
      eligibleAnchorAt: null,
      windowClosesAt: null,
      existingReviewId: null,
      canEditExistingReview: false,
    };
  }

  const isBuyer = row.buyer_id === input.reviewerId;
  const isSeller = row.seller_id === input.reviewerId;

  if (!isBuyer && !isSeller) {
    return {
      eligible: false,
      reason: 'NOT_PARTICIPANT',
      conversationId: row.conversation_id,
      listingId: row.listing_id,
      reviewerId: input.reviewerId,
      reviewerRole: null,
      revieweeId: null,
      conversationStatus: row.conversation_status,
      dealStage: row.deal_stage,
      listingStatus: row.listing_status,
      hasVerifiedInteraction: false,
      eligibleAnchorAt: null,
      windowClosesAt: null,
      existingReviewId: null,
      canEditExistingReview: false,
    };
  }

  const reviewerRole: 'BUYER' | 'SELLER' = isBuyer ? 'BUYER' : 'SELLER';
  const revieweeId = isBuyer ? row.seller_id : row.buyer_id;

  const twoWayChat = row.buyer_msg_count >= 1 && row.seller_msg_count >= 1;
  const hasVerifiedInteraction =
    row.deal_stage === 'COMPLETED' ||
    row.has_accepted_offer ||
    row.has_completed_visit ||
    twoWayChat;

  const dealCompleted =
    row.deal_stage === 'COMPLETED' ||
    (row.listing_status === 'SOLD' && hasVerifiedInteraction);

  const eligibleAnchorAt = dealCompleted
    ? (row.latest_completed_visit_at ?? row.listing_sold_at ?? row.conversation_updated_at)
    : null;

  const windowClosesAt = eligibleAnchorAt
    ? new Date(
        eligibleAnchorAt.getTime() + REVIEW_ELIGIBILITY_WINDOW_DAYS * 24 * 60 * 60 * 1000,
      )
    : null;

  const canEditExistingReview = Boolean(
    row.existing_review_id &&
      !row.existing_review_is_hidden &&
      (row.existing_review_edit_count ?? 0) === 0 &&
      row.existing_review_created_at &&
      now.getTime() <=
        row.existing_review_created_at.getTime() +
          REVIEW_SINGLE_EDIT_WINDOW_HOURS * 60 * 60 * 1000,
  );

  if (row.conversation_status === 'BLOCKED') {
    return {
      eligible: false,
      reason: 'CONVERSATION_BLOCKED',
      conversationId: row.conversation_id,
      listingId: row.listing_id,
      reviewerId: input.reviewerId,
      reviewerRole,
      revieweeId,
      conversationStatus: row.conversation_status,
      dealStage: row.deal_stage,
      listingStatus: row.listing_status,
      hasVerifiedInteraction,
      eligibleAnchorAt,
      windowClosesAt,
      existingReviewId: row.existing_review_id,
      canEditExistingReview: false,
    };
  }

  if (row.existing_review_id) {
    return {
      eligible: false,
      reason: 'ALREADY_REVIEWED',
      conversationId: row.conversation_id,
      listingId: row.listing_id,
      reviewerId: input.reviewerId,
      reviewerRole,
      revieweeId,
      conversationStatus: row.conversation_status,
      dealStage: row.deal_stage,
      listingStatus: row.listing_status,
      hasVerifiedInteraction,
      eligibleAnchorAt,
      windowClosesAt,
      existingReviewId: row.existing_review_id,
      canEditExistingReview,
    };
  }

  if (!dealCompleted) {
    return {
      eligible: false,
      reason: 'DEAL_NOT_COMPLETED',
      conversationId: row.conversation_id,
      listingId: row.listing_id,
      reviewerId: input.reviewerId,
      reviewerRole,
      revieweeId,
      conversationStatus: row.conversation_status,
      dealStage: row.deal_stage,
      listingStatus: row.listing_status,
      hasVerifiedInteraction,
      eligibleAnchorAt: null,
      windowClosesAt: null,
      existingReviewId: null,
      canEditExistingReview: false,
    };
  }

  if (windowClosesAt && now.getTime() > windowClosesAt.getTime()) {
    return {
      eligible: false,
      reason: 'WINDOW_EXPIRED',
      conversationId: row.conversation_id,
      listingId: row.listing_id,
      reviewerId: input.reviewerId,
      reviewerRole,
      revieweeId,
      conversationStatus: row.conversation_status,
      dealStage: row.deal_stage,
      listingStatus: row.listing_status,
      hasVerifiedInteraction,
      eligibleAnchorAt,
      windowClosesAt,
      existingReviewId: null,
      canEditExistingReview: false,
    };
  }

  return {
    eligible: true,
    reason: 'ELIGIBLE',
    conversationId: row.conversation_id,
    listingId: row.listing_id,
    reviewerId: input.reviewerId,
    reviewerRole,
    revieweeId,
    conversationStatus: row.conversation_status,
    dealStage: row.deal_stage,
    listingStatus: row.listing_status,
    hasVerifiedInteraction,
    eligibleAnchorAt,
    windowClosesAt,
    existingReviewId: null,
    canEditExistingReview: false,
  };
}

/**
 * Atomically recomputes and persists `users.rating_avg` (`0..5`, rounded to 2 decimal places)
 * and `users.rating_count` from all non-hidden `reviews` where `reviewee_id = userId`
 * (`10 §13.4` — zero incremental floating-point drift under concurrent reviews or hides).
 */
export async function recomputeUserRatingStats(
  userId: string,
  db?: DbQueryExecutor,
): Promise<UserRatingStatsSnapshot> {
  const executor = db ?? getPrismaClient();

  const rows = await executor.$queryRaw<
    Array<{ id: string; rating_avg: number; rating_count: number }>
  >(Prisma.sql`
    WITH agg AS (
      SELECT
        COUNT(*)::int AS cnt,
        COALESCE(ROUND(AVG(r.rating)::numeric, 2)::double precision, 0::double precision) AS avg_rating
      FROM public.reviews r
      WHERE r.reviewee_id = ${userId}::uuid
        AND r.is_hidden = false
    )
    UPDATE public.users u
    SET
      rating_count = agg.cnt,
      rating_avg = agg.avg_rating,
      updated_at = NOW()
    FROM agg
    WHERE u.id = ${userId}::uuid
    RETURNING u.id, u.rating_avg, u.rating_count
  `);

  const updated = rows[0];
  if (!updated) {
    throw new RangeError(`User '${userId}' not found for rating recomputation`);
  }

  return {
    userId: updated.id,
    ratingAvg: updated.rating_avg,
    ratingCount: updated.rating_count,
  };
}

/**
 * Atomically verifies review eligibility, inserts the `Review` row, and recomputes
 * the reviewee's `ratingAvg` and `ratingCount` inside a single transaction.
 */
export async function submitReviewWithAtomicRating(
  input: SubmitReviewDbInput,
  db?: PrismaClient,
): Promise<SubmitReviewDbResult> {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new RangeError(`Review rating must be an integer 1..5, got '${String(input.rating)}'`);
  }

  const client = db ?? getPrismaClient();
  const cleanTags = (input.tags ?? []).slice(0, 5);
  const cleanComment = input.comment?.trim() ? input.comment.trim() : null;

  return client.$transaction(async (tx) => {
    const eligibility = await checkReviewEligibility(
      {
        conversationId: input.conversationId,
        reviewerId: input.reviewerId,
        now: input.now,
      },
      tx,
    );

    if (!eligibility.eligible || !eligibility.revieweeId) {
      throw new Error(`Review ineligible: ${eligibility.reason}`);
    }

    const inserted = await tx.$queryRaw<
      Array<{
        id: string;
        conversation_id: string;
        reviewer_id: string;
        reviewee_id: string;
        rating: number;
        comment: string | null;
        tags: string[];
        created_at: Date;
      }>
    >(Prisma.sql`
      INSERT INTO public.reviews (
        conversation_id,
        reviewer_id,
        reviewee_id,
        rating,
        comment,
        tags
      ) VALUES (
        ${input.conversationId}::uuid,
        ${input.reviewerId}::uuid,
        ${eligibility.revieweeId}::uuid,
        ${input.rating}::int,
        ${cleanComment},
        ${cleanTags}::text[]
      )
      RETURNING id, conversation_id, reviewer_id, reviewee_id, rating, comment, tags, created_at
    `);

    const row = inserted[0]!;
    const revieweeStats = await recomputeUserRatingStats(eligibility.revieweeId, tx);

    return {
      reviewId: row.id,
      conversationId: row.conversation_id,
      reviewerId: row.reviewer_id,
      revieweeId: row.reviewee_id,
      rating: row.rating,
      comment: row.comment,
      tags: row.tags ?? [],
      createdAt: row.created_at,
      revieweeStats,
    };
  });
}

function encodeReviewCursor(createdAt: Date, id: string): string {
  return Buffer.from(JSON.stringify({ t: createdAt.toISOString(), id }), 'utf8').toString(
    'base64url',
  );
}

function decodeReviewCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as {
      t?: unknown;
      id?: unknown;
    };
    if (typeof parsed.t !== 'string' || typeof parsed.id !== 'string') {
      return null;
    }
    const createdAt = new Date(parsed.t);
    if (Number.isNaN(createdAt.getTime())) {
      return null;
    }
    return { createdAt, id: parsed.id };
  } catch {
    return null;
  }
}

/**
 * Lists visible (`is_hidden = false`) post-deal reviews received by `userId`
 * (`GET /v1/users/:id/reviews`, `04 §2.8`) with zero reviewer PII exposure.
 */
export async function listUserReviews(
  input: {
    readonly userId: string;
    readonly limit?: number | undefined;
    readonly cursor?: string | undefined;
  },
  db?: DbQueryExecutor,
): Promise<PublicReviewsListResult> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(
    1,
    Math.min(Math.floor(input.limit ?? REVIEW_LIST_DEFAULT_LIMIT), REVIEW_LIST_MAX_LIMIT),
  );
  const decoded = input.cursor ? decodeReviewCursor(input.cursor) : null;

  const cursorSql = decoded
    ? Prisma.sql`AND (r.created_at, r.id) < (${decoded.createdAt}::timestamptz, ${decoded.id}::uuid)`
    : Prisma.empty;

  const rows = await executor.$queryRaw<
    Array<{
      id: string;
      conversation_id: string;
      reviewer_id: string;
      reviewer_display_name: string;
      reviewer_avatar_url: string | null;
      reviewee_id: string;
      rating: number;
      tags: string[] | null;
      comment: string | null;
      listing_id: string;
      listing_public_code: string;
      listing_title: string;
      edited_at: Date | null;
      created_at: Date;
    }>
  >(Prisma.sql`
    SELECT
      r.id,
      r.conversation_id,
      r.reviewer_id,
      u.display_name AS reviewer_display_name,
      u.avatar_url AS reviewer_avatar_url,
      r.reviewee_id,
      r.rating,
      r.tags,
      r.comment,
      l.id AS listing_id,
      l.public_code AS listing_public_code,
      l.title AS listing_title,
      r.edited_at,
      r.created_at
    FROM public.reviews r
    JOIN public.users u ON u.id = r.reviewer_id
    JOIN public.conversations c ON c.id = r.conversation_id
    JOIN public.listings l ON l.id = c.listing_id
    WHERE r.reviewee_id = ${input.userId}::uuid
      AND r.is_hidden = false
      ${cursorSql}
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT ${limit + 1}
  `);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const items: PublicReviewRow[] = pageRows.map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    reviewer: {
      id: row.reviewer_id,
      displayName: row.reviewer_display_name,
      avatarUrl: row.reviewer_avatar_url,
    },
    revieweeId: row.reviewee_id,
    rating: row.rating,
    tags: row.tags ?? [],
    comment: row.comment,
    listingId: row.listing_id,
    listingPublicCode: row.listing_public_code,
    listingTitle: row.listing_title,
    editedAt: row.edited_at,
    createdAt: row.created_at,
  }));

  const last = items[items.length - 1];
  const nextCursor = hasMore && last ? encodeReviewCursor(last.createdAt, last.id) : null;

  return {
    items,
    nextCursor,
    hasMore,
  };
}
