import type {
  DealReviewTag,
  ListingStatus,
  NotificationType,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent } from '../events/DomainEvent.js';
import {
  REVIEW_EDIT_WINDOW_HOURS,
  assertPostDealReviewEligible,
  assertReviewEditWindowOpen,
  assertValidReviewRating,
  assertValidReviewTags,
  sanitizeReviewComment,
  type ReviewEligibleDealStage,
} from '../guards/reviewGuards.js';
import {
  assertActiveUser,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_HOUR = 3_600_000;
const MAX_HIDE_REASON_LENGTH = 500;

export type ReviewStatus = 'PUBLISHED' | 'EDITED' | 'HIDDEN';

export interface ReviewSnapshot {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string | null;
  readonly reviewerId: string;
  readonly revieweeId: string;
  readonly rating: number;
  readonly comment: string | null;
  readonly tags: readonly DealReviewTag[];
  readonly status: ReviewStatus;
  readonly editCount: number;
  readonly editedAt: Date | null;
  readonly editableUntil: Date;
  readonly isHidden: boolean;
  readonly hiddenById: string | null;
  readonly hiddenReason: string | null;
  readonly hiddenAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export type ReviewSideEffect =
  | {
      readonly kind: 'RECOMPUTE_USER_RATING_AGGREGATE';
      readonly userId: string;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<NotificationType, 'REVIEW_RECEIVED'>;
      readonly reviewId: string;
    };

export interface SubmitReviewInput {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId?: string | null;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly reviewerId: string;
  readonly revieweeId: string;
  readonly conversationDealStage: ReviewEligibleDealStage;
  readonly listingStatus?: ListingStatus;
  readonly dealCompletedAt: Date;
  readonly hasExistingReviewByReviewer?: boolean;
  readonly rating: number;
  readonly comment?: string | null;
  readonly tags?: readonly DealReviewTag[];
}

export type ReviewCommand =
  | {
      readonly type: 'EDIT';
      readonly rating?: number;
      readonly comment?: string | null;
      readonly tags?: readonly DealReviewTag[];
    }
  | {
      readonly type: 'HIDE';
      readonly reason: string;
    };

/**
 * Pure factory creating a `PUBLISHED` post-deal verified review (`10 §13.3`).
 *
 * Enforces:
 * - Deal completed (`COMPLETED` or `SOLD`)
 * - Participant & non-self-review invariants
 * - `1` review per `(conversationId, reviewerId)`
 * - `14`-day submission window from `dealCompletedAt`
 * - `1..5` integer star rating, `<= 5` unique tags, `<= 600` char comment
 */
export function submitReview(
  input: SubmitReviewInput,
  ctx: MachineContext,
): TransitionResult<ReviewSnapshot, ReviewSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.reviewerId) {
    throw DomainError.forbidden('Authenticated actor must match reviewerId');
  }

  assertPostDealReviewEligible({
    conversationDealStage: input.conversationDealStage,
    ...(input.listingStatus !== undefined
      ? { listingStatus: input.listingStatus }
      : {}),
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    reviewerId: input.reviewerId,
    revieweeId: input.revieweeId,
    dealCompletedAt: input.dealCompletedAt,
    now: ctx.now,
    ...(input.hasExistingReviewByReviewer !== undefined
      ? { hasExistingReviewByReviewer: input.hasExistingReviewByReviewer }
      : {}),
  });

  assertValidReviewRating(input.rating);
  const cleanTags = assertValidReviewTags(input.tags ?? []);
  const cleanComment = sanitizeReviewComment(input.comment);

  const editableUntil = new Date(
    ctx.now.getTime() + REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR,
  );

  const snapshot: ReviewSnapshot = {
    id: input.id,
    conversationId: input.conversationId,
    listingId: input.listingId ?? null,
    reviewerId: input.reviewerId,
    revieweeId: input.revieweeId,
    rating: input.rating,
    comment: cleanComment,
    tags: cleanTags,
    status: 'PUBLISHED',
    editCount: 0,
    editedAt: null,
    editableUntil,
    isHidden: false,
    hiddenById: null,
    hiddenReason: null,
    hiddenAt: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    version: 1,
  };

  const event = createDomainEvent(
    'ReviewSubmitted',
    {
      reviewId: snapshot.id,
      revieweeId: snapshot.revieweeId,
      rating: snapshot.rating,
    },
    {
      now: ctx.now,
      aggregateType: 'Review',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [
      {
        kind: 'RECOMPUTE_USER_RATING_AGGREGATE',
        userId: snapshot.revieweeId,
      },
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: snapshot.revieweeId,
        notificationType: 'REVIEW_RECEIVED',
        reviewId: snapshot.id,
      },
    ],
  });
}

/**
 * Pure state machine transitioning `ReviewSnapshot` (`10 §13.2–13.3`):
 * `PUBLISHED -> EDITED | HIDDEN`
 * `EDITED -> HIDDEN`
 */
export function transitionReview(
  review: ReviewSnapshot,
  command: ReviewCommand,
  ctx: MachineContext,
): TransitionResult<ReviewSnapshot, ReviewSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'EDIT': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== review.reviewerId) {
        throw DomainError.forbidden('Only the original reviewer can edit this review');
      }

      assertReviewEditWindowOpen({
        createdAt: review.createdAt,
        now: ctx.now,
        editCount: review.status === 'EDITED' ? Math.max(1, review.editCount) : review.editCount,
        isHidden: review.isHidden || review.status === 'HIDDEN',
      });

      if (
        command.rating === undefined &&
        command.comment === undefined &&
        command.tags === undefined
      ) {
        throw DomainError.validation(
          'Provide at least one of rating, comment, or tags when editing a review',
          [
            {
              field: 'rating',
              issue: 'empty_patch',
              message: 'At least one review field must be updated',
            },
          ],
        );
      }

      const nextRating =
        command.rating !== undefined ? command.rating : review.rating;
      assertValidReviewRating(nextRating);

      const nextComment =
        command.comment !== undefined
          ? sanitizeReviewComment(command.comment)
          : review.comment;

      const nextTags =
        command.tags !== undefined
          ? assertValidReviewTags(command.tags)
          : review.tags;

      const nextState: ReviewSnapshot = {
        ...review,
        rating: nextRating,
        comment: nextComment,
        tags: nextTags,
        status: 'EDITED',
        editCount: review.editCount + 1,
        editedAt: ctx.now,
        updatedAt: ctx.now,
        version: review.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [
          {
            kind: 'RECOMPUTE_USER_RATING_AGGREGATE',
            userId: review.revieweeId,
          },
        ],
      });
    }

    case 'HIDE': {
      const moderator = assertModeratorOrAdmin(ctx);

      if (review.status === 'HIDDEN' || review.isHidden) {
        throw DomainError.invalidTransition('Review is already hidden');
      }

      const cleanReason = command.reason.trim();
      if (cleanReason.length === 0) {
        throw DomainError.validation('Moderation hide requires a non-empty reason', [
          {
            field: 'reason',
            issue: 'required',
            message: 'Provide a reason for hiding this review',
          },
        ]);
      }
      if (cleanReason.length > MAX_HIDE_REASON_LENGTH) {
        throw DomainError.validation(
          `Hide reason must be at most ${MAX_HIDE_REASON_LENGTH} characters`,
          [
            {
              field: 'reason',
              issue: 'too_long',
              message: `Hide reason exceeds ${MAX_HIDE_REASON_LENGTH} characters`,
            },
          ],
        );
      }

      const nextState: ReviewSnapshot = {
        ...review,
        status: 'HIDDEN',
        isHidden: true,
        hiddenById: moderator.userId,
        hiddenReason: cleanReason,
        hiddenAt: ctx.now,
        updatedAt: ctx.now,
        version: review.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [
          {
            kind: 'RECOMPUTE_USER_RATING_AGGREGATE',
            userId: review.revieweeId,
          },
        ],
      });
    }
  }
}
