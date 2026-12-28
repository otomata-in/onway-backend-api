import {
  type CreateDealReviewRequest,
  type DealReviewDto,
  DealReviewDtoSchema,
  type DealReviewTag,
  DealReviewTagSchema,
  MAX_REVIEW_EDITS,
  REVIEW_EDIT_WINDOW_HOURS,
  type UpdateDealReviewRequest,
  type UserReviewsListQuery,
  type UserReviewsListResponse,
  type VerificationType,
} from '@sellox/contracts';
import {
  Prisma,
  type PrismaClient,
  checkReviewEligibility,
  recomputeUserRatingStats,
} from '@sellox/db';
import {
  DomainError,
  assertPostDealReviewEligible,
  assertReviewEditWindowOpen,
  assertValidReviewRating,
  assertValidReviewTags,
  sanitizeReviewComment,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

const MS_PER_HOUR = 3_600_000;

export interface ReviewsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  readonly queues?: QueueRegistry | null | undefined;
  readonly logger?: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  readonly now?: () => Date;
}

function mapDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, {
      ...(err.details ? { details: err.details } : {}),
      cause: err,
    });
  }
  throw err;
}

function buildVerifications(user: {
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  isDealer: boolean;
}): VerificationType[] {
  const verifications: VerificationType[] = [];
  if (user.phoneVerified) verifications.push('PHONE');
  if (user.emailVerified) verifications.push('EMAIL');
  if (user.govtIdVerified) verifications.push('GOVT_ID');
  if (user.isDealer) verifications.push('DEALER_GST');
  return verifications;
}

function normalizeTags(rawTags: readonly string[] | null | undefined): DealReviewTag[] {
  if (!rawTags) {
    return [];
  }
  const out: DealReviewTag[] = [];
  for (const tag of rawTags) {
    const parsed = DealReviewTagSchema.safeParse(tag);
    if (parsed.success) {
      out.push(parsed.data);
    }
  }
  return out;
}

function encodeReviewCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ t: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeReviewCursor(
  cursor: string,
): { createdAt: Date; id: string } | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as { t?: unknown; id?: unknown };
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

function computeEditableUntilIso(
  createdAt: Date,
  editCount: number,
  isHidden: boolean,
  now: Date,
): string | null {
  if (isHidden || editCount >= MAX_REVIEW_EDITS) {
    return null;
  }
  const deadlineMs = createdAt.getTime() + REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR;
  if (now.getTime() > deadlineMs) {
    return null;
  }
  return new Date(deadlineMs).toISOString();
}

export class ReviewsApiService {
  private readonly prisma: PrismaClient;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  private readonly getNow: () => Date;

  constructor(deps: ReviewsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.getNow = deps.now ?? (() => new Date());
  }

  private get notificationDeps() {
    return {
      prisma: this.prisma,
      ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
      ...(this.queues !== undefined ? { queues: this.queues } : {}),
      ...(this.logger !== undefined ? { logger: this.logger } : {}),
    };
  }

  /**
   * Submits a post-deal verified review (`POST /v1/conversations/:id/review`)
   * enforcing:
   * - `COMPLETED` / `SOLD` deal completion gate (`409 INVALID_STATE_TRANSITION` if incomplete)
   * - Conversation participant check (`403 FORBIDDEN` for non-participants / blocked chats)
   * - `14`-day submission window from completion
   * - `1` review per `(conversationId, reviewerId)` (`409 CONFLICT` on duplicate)
   * - Atomic `users.rating_avg` & `users.rating_count` recomputation
   */
  public async submitReview(
    conversationId: string,
    reviewerId: string,
    body: CreateDealReviewRequest,
  ): Promise<DealReviewDto> {
    const now = this.getNow();

    try {
      assertValidReviewRating(body.rating);
      const validTags = assertValidReviewTags(body.tags);
      const cleanComment = sanitizeReviewComment(body.comment ?? null);

      const review = await this.prisma.$transaction(async (tx) => {
        const eligibility = await checkReviewEligibility(
          {
            conversationId,
            reviewerId,
            now,
          },
          tx,
        );

        if (eligibility.reason === 'NOT_FOUND') {
          throw new ApiHttpError(
            'NOT_FOUND',
            `Conversation "${conversationId}" not found`,
          );
        }
        if (
          eligibility.reason === 'NOT_PARTICIPANT' ||
          eligibility.reason === 'CONVERSATION_BLOCKED'
        ) {
          throw new ApiHttpError(
            'FORBIDDEN',
            eligibility.reason === 'CONVERSATION_BLOCKED'
              ? 'Reviews cannot be submitted on a blocked conversation'
              : 'Only conversation participants (buyer or seller) can submit a deal review',
          );
        }
        if (eligibility.reason === 'ALREADY_REVIEWED') {
          throw new ApiHttpError(
            'CONFLICT',
            'You have already submitted a review for this conversation',
          );
        }

        const conv = await tx.conversation.findUnique({
          where: { id: conversationId },
          select: {
            id: true,
            buyerId: true,
            sellerId: true,
            dealStage: true,
            listing: {
              select: {
                id: true,
                title: true,
                status: true,
              },
            },
          },
        });
        if (!conv) {
          throw new ApiHttpError(
            'NOT_FOUND',
            `Conversation "${conversationId}" not found`,
          );
        }

        const revieweeId =
          reviewerId === conv.buyerId ? conv.sellerId : conv.buyerId;
        const effectiveDealCompleted =
          eligibility.dealStage === 'COMPLETED' ||
          (eligibility.listingStatus === 'SOLD' &&
            eligibility.hasVerifiedInteraction);

        assertPostDealReviewEligible({
          conversationDealStage: effectiveDealCompleted
            ? 'COMPLETED'
            : conv.dealStage,
          listingStatus: effectiveDealCompleted ? 'SOLD' : 'ACTIVE',
          buyerId: conv.buyerId,
          sellerId: conv.sellerId,
          reviewerId,
          revieweeId,
          dealCompletedAt: eligibility.eligibleAnchorAt ?? now,
          now,
          hasExistingReviewByReviewer: eligibility.existingReviewId !== null,
        });

        const created = await tx.review.create({
          data: {
            conversationId: conv.id,
            reviewerId,
            revieweeId,
            rating: body.rating,
            comment: cleanComment,
            tags: [...validTags],
            editCount: 0,
            editedAt: null,
            isHidden: false,
            createdAt: now,
            updatedAt: now,
          },
          include: {
            reviewer: {
              select: {
                id: true,
                displayName: true,
                avatarUrl: true,
                phoneVerified: true,
                emailVerified: true,
                govtIdVerified: true,
                isDealer: true,
              },
            },
          },
        });

        await recomputeUserRatingStats(revieweeId, tx);

        return DealReviewDtoSchema.parse({
          id: created.id,
          conversationId: created.conversationId,
          listingId: conv.listing.id,
          listingTitle: conv.listing.title,
          reviewerId: created.reviewerId,
          revieweeId: created.revieweeId,
          reviewer: {
            id: created.reviewer.id,
            displayName: created.reviewer.displayName,
            avatarUrl: created.reviewer.avatarUrl,
            verifications: buildVerifications(created.reviewer),
          },
          rating: created.rating,
          comment: created.comment,
          tags: normalizeTags(created.tags),
          editCount: created.editCount,
          editedAt: null,
          editableUntil: computeEditableUntilIso(
            created.createdAt,
            created.editCount,
            created.isHidden,
            now,
          ),
          isHidden: created.isHidden,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        });
      });

      const starsText = `${review.rating}★`;
      const reviewerName = review.reviewer?.displayName ?? 'A user';
      const listingTitle = review.listingTitle ?? 'your listing';
      await dispatchNotification(this.notificationDeps, {
        userId: review.revieweeId,
        type: 'REVIEW_RECEIVED',
        titleEn: `New ${starsText} review received`,
        titleMl: `പുതിയ ${starsText} റിവ്യൂ ലഭിച്ചു`,
        bodyEn: `${reviewerName} rated you ${review.rating}/5 for "${listingTitle}".`,
        bodyMl: `"${listingTitle}" ഇടപാടിന് ${reviewerName} നിങ്ങൾക്ക് ${review.rating}/5 റേറ്റിംഗ് നൽകി.`,
        deepLink: `sellox://seller/${review.revieweeId}`,
        entityType: 'seller',
        entityId: review.revieweeId,
        data: {
          reviewId: review.id,
          conversationId: review.conversationId,
          listingId: review.listingId,
          rating: review.rating,
        },
        dedupKey: `review_received:${review.id}`,
        templateVars: {
          reviewerName,
          rating: review.rating,
          listingTitle,
        },
      });

      return review;
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  /**
   * Edits a previously submitted review within the single `48`-hour edit window
   * (`PATCH /v1/reviews/:id`, `editCount < 1`) and atomically recomputes reviewee rating stats.
   */
  public async updateReview(
    reviewId: string,
    actorUserId: string,
    body: UpdateDealReviewRequest,
  ): Promise<DealReviewDto> {
    const now = this.getNow();

    try {
      if (body.rating !== undefined) {
        assertValidReviewRating(body.rating);
      }
      const nextTags =
        body.tags !== undefined ? [...assertValidReviewTags(body.tags)] : undefined;
      const nextComment =
        body.comment !== undefined ? sanitizeReviewComment(body.comment) : undefined;

      return await this.prisma.$transaction(async (tx) => {
        const lockedRows = await tx.$queryRaw<
          Array<{
            id: string;
            conversation_id: string;
            reviewer_id: string;
            reviewee_id: string;
            rating: number;
            comment: string | null;
            tags: string[];
            edit_count: number;
            edited_at: Date | null;
            is_hidden: boolean;
            created_at: Date;
          }>
        >(Prisma.sql`
          SELECT
            id,
            conversation_id,
            reviewer_id,
            reviewee_id,
            rating,
            comment,
            tags,
            edit_count,
            edited_at,
            is_hidden,
            created_at
          FROM public.reviews
          WHERE id = ${reviewId}::uuid
          FOR UPDATE
        `);

        const existing = lockedRows[0];
        if (!existing) {
          throw new ApiHttpError('NOT_FOUND', `Review "${reviewId}" not found`);
        }

        if (existing.reviewer_id !== actorUserId) {
          throw new ApiHttpError(
            'FORBIDDEN',
            'Only the original reviewer can edit this review',
          );
        }

        assertReviewEditWindowOpen({
          createdAt: existing.created_at,
          now,
          editCount: existing.edit_count,
          isHidden: existing.is_hidden,
        });

        const updated = await tx.review.update({
          where: { id: existing.id },
          data: {
            ...(body.rating !== undefined ? { rating: body.rating } : {}),
            ...(nextComment !== undefined ? { comment: nextComment } : {}),
            ...(nextTags !== undefined ? { tags: nextTags } : {}),
            editCount: existing.edit_count + 1,
            editedAt: now,
            updatedAt: now,
          },
          include: {
            reviewer: {
              select: {
                id: true,
                displayName: true,
                avatarUrl: true,
                phoneVerified: true,
                emailVerified: true,
                govtIdVerified: true,
                isDealer: true,
              },
            },
            conversation: {
              select: {
                listing: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
          },
        });

        await recomputeUserRatingStats(existing.reviewee_id, tx);

        return DealReviewDtoSchema.parse({
          id: updated.id,
          conversationId: updated.conversationId,
          listingId: updated.conversation.listing.id,
          listingTitle: updated.conversation.listing.title,
          reviewerId: updated.reviewerId,
          revieweeId: updated.revieweeId,
          reviewer: {
            id: updated.reviewer.id,
            displayName: updated.reviewer.displayName,
            avatarUrl: updated.reviewer.avatarUrl,
            verifications: buildVerifications(updated.reviewer),
          },
          rating: updated.rating,
          comment: updated.comment,
          tags: normalizeTags(updated.tags),
          editCount: updated.editCount,
          editedAt: updated.editedAt ? updated.editedAt.toISOString() : now.toISOString(),
          editableUntil: null,
          isHidden: updated.isHidden,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        });
      });
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  /**
   * Lists public non-hidden verified reviews received by `userId` (`GET /v1/users/:id/reviews`).
   * Guarantees zero reviewer PII (`phone`, `email`, or private coordinates).
   */
  public async listUserReviews(
    userId: string,
    query: UserReviewsListQuery,
  ): Promise<UserReviewsListResponse> {
    const now = this.getNow();
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        ratingAvg: true,
        ratingCount: true,
        deletedAt: true,
      },
    });
    if (!user || user.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', `User "${userId}" not found`);
    }

    const decoded = query.cursor ? decodeReviewCursor(query.cursor) : null;
    if (query.cursor && !decoded) {
      throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
    }

    const rows = await this.prisma.review.findMany({
      where: {
        revieweeId: userId,
        isHidden: false,
        ...(decoded
          ? {
              OR: [
                { createdAt: { lt: decoded.createdAt } },
                { createdAt: decoded.createdAt, id: { lt: decoded.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: {
        reviewer: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
            phoneVerified: true,
            emailVerified: true,
            govtIdVerified: true,
            isDealer: true,
          },
        },
        conversation: {
          select: {
            listing: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last ? encodeReviewCursor(last.createdAt, last.id) : null;

    const items: DealReviewDto[] = pageRows.map((row) =>
      DealReviewDtoSchema.parse({
        id: row.id,
        conversationId: row.conversationId,
        listingId: row.conversation.listing.id,
        listingTitle: row.conversation.listing.title,
        reviewerId: row.reviewerId,
        revieweeId: row.revieweeId,
        reviewer: {
          id: row.reviewer.id,
          displayName: row.reviewer.displayName,
          avatarUrl: row.reviewer.avatarUrl,
          verifications: buildVerifications(row.reviewer),
        },
        rating: row.rating,
        comment: row.comment,
        tags: normalizeTags(row.tags),
        editCount: row.editCount,
        editedAt: row.editedAt ? row.editedAt.toISOString() : null,
        editableUntil: computeEditableUntilIso(
          row.createdAt,
          row.editCount,
          row.isHidden,
          now,
        ),
        isHidden: row.isHidden,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }),
    );

    return {
      items,
      ratingAvg:
        user.ratingCount > 0 && user.ratingAvg !== null
          ? Number(user.ratingAvg)
          : null,
      ratingCount: user.ratingCount,
      pagination: {
        cursor: query.cursor ?? null,
        nextCursor,
        hasMore,
        limit: query.limit,
      },
    };
  }
}

