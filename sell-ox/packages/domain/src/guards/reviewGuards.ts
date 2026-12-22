import {
  LOW_RISK_AGENT_ACTION_KINDS,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_EDITS,
  MAX_REVIEW_RATING,
  MAX_REVIEW_TAGS,
  MIN_REVIEW_RATING,
  REVIEW_EDIT_WINDOW_HOURS,
  REVIEW_SUBMIT_WINDOW_DAYS,
  type AgentActionKind,
  type DealReviewTag,
  type DealStage,
  type ListingStatus,
  type McpClientApprovalRule,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { assertValidClock } from '../machines/types.js';

export {
  LOW_RISK_AGENT_ACTION_KINDS,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_EDITS,
  MAX_REVIEW_RATING,
  MAX_REVIEW_TAGS,
  MIN_REVIEW_RATING,
  REVIEW_EDIT_WINDOW_HOURS,
  REVIEW_SUBMIT_WINDOW_DAYS,
};

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export type ReviewEligibleDealStage = DealStage | 'SOLD';

export interface PostDealReviewEligibilityInput {
  readonly conversationDealStage: ReviewEligibleDealStage;
  readonly listingStatus?: ListingStatus;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly reviewerId: string;
  readonly revieweeId: string;
  readonly dealCompletedAt: Date;
  readonly now: Date;
  readonly hasExistingReviewByReviewer?: boolean;
}

export interface ReviewEditWindowCheckInput {
  readonly createdAt: Date;
  readonly now: Date;
  readonly editCount: number;
  readonly isHidden?: boolean;
}

export interface EvaluateMcpClientApprovalInput {
  readonly actionKind: AgentActionKind;
  readonly rule?: McpClientApprovalRule;
  readonly defaultRule?: McpClientApprovalRule;
  readonly kindOverrides?: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
  readonly clientId?: string;
  readonly isLowRisk?: boolean;
}

export type McpClientApprovalDecision =
  | 'EXECUTE_DIRECTLY'
  | 'REQUIRE_HITL_APPROVAL';

export interface McpClientApprovalEvaluation {
  readonly decision: McpClientApprovalDecision;
  readonly effectiveRule: McpClientApprovalRule;
  readonly isLowRisk: boolean;
  readonly requiresHitlApproval: boolean;
  readonly shouldCreateAgentAction: boolean;
}

const LOW_RISK_KIND_SET: ReadonlySet<string> = new Set<string>(
  LOW_RISK_AGENT_ACTION_KINDS,
);

const ALLOWED_REVIEW_TAGS: ReadonlySet<DealReviewTag> = new Set<DealReviewTag>([
  'PUNCTUAL',
  'FAIR_PRICE',
  'ITEM_AS_DESCRIBED',
  'RESPONSIVE',
  'POLITE',
]);

/**
 * Pure guard blocking self-reviews (`reviewerId === revieweeId`).
 */
export function assertNotSelfReview(reviewerId: string, revieweeId: string): void {
  if (reviewerId === revieweeId) {
    throw DomainError.forbidden('Users cannot submit a review for themselves', {
      messageKey: 'errors.self_review_forbidden',
    });
  }
}

/**
 * Pure guard enforcing integer `1..5` star rating bounds (`10 §13.3`).
 */
export function assertValidReviewRating(rating: number): void {
  if (
    !Number.isInteger(rating) ||
    rating < MIN_REVIEW_RATING ||
    rating > MAX_REVIEW_RATING
  ) {
    throw DomainError.validation(
      `Review rating must be an integer between ${MIN_REVIEW_RATING} and ${MAX_REVIEW_RATING}`,
      [
        {
          field: 'rating',
          issue: 'out_of_range',
          message: `Rating must be an integer in [${MIN_REVIEW_RATING}, ${MAX_REVIEW_RATING}]`,
        },
      ],
    );
  }
}

/**
 * Pure guard enforcing unique valid `DealReviewTag` values (`<= 5`).
 */
export function assertValidReviewTags(
  tags: readonly DealReviewTag[],
): readonly DealReviewTag[] {
  if (tags.length > MAX_REVIEW_TAGS) {
    throw DomainError.validation(
      `Review tags cannot exceed ${MAX_REVIEW_TAGS} tags`,
      [
        {
          field: 'tags',
          issue: 'too_many_tags',
          message: `At most ${MAX_REVIEW_TAGS} tags are allowed`,
        },
      ],
    );
  }

  const seen = new Set<DealReviewTag>();
  for (const tag of tags) {
    if (!ALLOWED_REVIEW_TAGS.has(tag)) {
      throw DomainError.validation(`Unsupported review tag "${String(tag)}"`, [
        {
          field: 'tags',
          issue: 'invalid_tag',
          message: `Unsupported DealReviewTag: ${String(tag)}`,
        },
      ]);
    }
    if (seen.has(tag)) {
      throw DomainError.validation('Review tags must not contain duplicates', [
        {
          field: 'tags',
          issue: 'duplicate_tags',
          message: `Duplicate review tag "${tag}" is not allowed`,
        },
      ]);
    }
    seen.add(tag);
  }

  return Object.freeze([...tags]);
}

/**
 * Sanitizes and bounds optional review comment (`<= 600` chars).
 */
export function sanitizeReviewComment(comment?: string | null): string | null {
  if (comment === undefined || comment === null) {
    return null;
  }

  const trimmed = comment.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (trimmed.length > MAX_REVIEW_COMMENT_LENGTH) {
    throw DomainError.validation(
      `Review comment must be at most ${MAX_REVIEW_COMMENT_LENGTH} characters`,
      [
        {
          field: 'comment',
          issue: 'too_long',
          message: `Comment exceeds ${MAX_REVIEW_COMMENT_LENGTH} characters`,
        },
      ],
    );
  }

  return trimmed;
}

/**
 * Pure boolean check for the `14`-day post-deal review submission window.
 */
export function isWithinReviewSubmitWindow(
  dealCompletedAt: Date,
  now: Date,
): boolean {
  assertValidClock(dealCompletedAt);
  assertValidClock(now);
  const elapsedMs = now.getTime() - dealCompletedAt.getTime();
  return elapsedMs >= 0 && elapsedMs <= REVIEW_SUBMIT_WINDOW_DAYS * MS_PER_DAY;
}

/**
 * Pure assertion enforcing the `14`-day post-deal review submission window (`10 §13.3`).
 */
export function assertWithinReviewSubmitWindow(
  dealCompletedAt: Date,
  now: Date,
): void {
  assertValidClock(dealCompletedAt);
  assertValidClock(now);

  const elapsedMs = now.getTime() - dealCompletedAt.getTime();
  if (elapsedMs < 0) {
    throw DomainError.validation(
      'Review cannot be submitted before deal completion timestamp',
      [
        {
          field: 'dealCompletedAt',
          issue: 'future_completion_timestamp',
          message: 'dealCompletedAt cannot be in the future relative to now',
        },
      ],
    );
  }

  if (elapsedMs > REVIEW_SUBMIT_WINDOW_DAYS * MS_PER_DAY) {
    throw DomainError.invalidTransition(
      `Review submission window (${REVIEW_SUBMIT_WINDOW_DAYS} days from deal completion) has closed`,
    );
  }
}

/**
 * Pure boolean check for the `48`-hour single-edit window.
 */
export function isWithinReviewEditWindow(createdAt: Date, now: Date): boolean {
  assertValidClock(createdAt);
  assertValidClock(now);
  const elapsedMs = now.getTime() - createdAt.getTime();
  return elapsedMs >= 0 && elapsedMs <= REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR;
}

/**
 * Pure assertion enforcing the `48`-hour single-edit window (`max 1 edit`) on non-hidden reviews (`10 §13.3`).
 */
export function assertReviewEditWindowOpen(
  input: ReviewEditWindowCheckInput,
): void {
  assertValidClock(input.createdAt);
  assertValidClock(input.now);

  if (input.isHidden === true) {
    throw DomainError.invalidTransition('Hidden reviews cannot be edited');
  }

  if (input.editCount >= MAX_REVIEW_EDITS) {
    throw DomainError.invalidTransition(
      `Review has already reached the maximum edit limit (${MAX_REVIEW_EDITS})`,
    );
  }

  const elapsedMs = input.now.getTime() - input.createdAt.getTime();
  if (elapsedMs < 0) {
    throw DomainError.validation('Edit timestamp cannot precede review creation', [
      {
        field: 'now',
        issue: 'clock_before_created_at',
        message: 'Edit timestamp must be >= review createdAt',
      },
    ]);
  }

  if (elapsedMs > REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR) {
    throw DomainError.invalidTransition(
      `Review edit window (${REVIEW_EDIT_WINDOW_HOURS} hours) has expired`,
    );
  }
}

/**
 * Enforces post-deal verified review submission invariants (`10 §13.3`):
 * 1. Deal completed (`conversationDealStage === 'COMPLETED'` or `'SOLD'`, or `listingStatus === 'SOLD'`)
 * 2. Non-self-review (`reviewerId !== revieweeId`)
 * 3. Participant check (`reviewerId` & `revieweeId` are `{buyerId, sellerId}`)
 * 4. Single review per reviewer per conversation (`1` review per `(conversationId, reviewerId)`)
 * 5. `14`-day submission window from `dealCompletedAt`
 */
export function assertPostDealReviewEligible(
  input: PostDealReviewEligibilityInput,
): void {
  assertNotSelfReview(input.reviewerId, input.revieweeId);

  const isReviewerParticipant =
    input.reviewerId === input.buyerId || input.reviewerId === input.sellerId;
  if (!isReviewerParticipant) {
    throw DomainError.forbidden(
      'Only conversation participants (buyer or seller) can submit a deal review',
    );
  }

  const expectedCounterpartyId =
    input.reviewerId === input.buyerId ? input.sellerId : input.buyerId;
  if (input.revieweeId !== expectedCounterpartyId) {
    throw DomainError.validation(
      'revieweeId must match the counterparty participant in the conversation',
      [
        {
          field: 'revieweeId',
          issue: 'counterparty_mismatch',
          message: 'revieweeId must be the other conversation participant',
        },
      ],
    );
  }

  const isDealCompleted =
    input.conversationDealStage === 'COMPLETED' ||
    input.conversationDealStage === 'SOLD' ||
    input.listingStatus === 'SOLD';

  if (!isDealCompleted) {
    throw DomainError.invalidTransition(
      `Deal reviews require conversationDealStage COMPLETED or SOLD (current: ${input.conversationDealStage})`,
    );
  }

  if (input.hasExistingReviewByReviewer === true) {
    throw DomainError.conflict(
      'Reviewer has already submitted a review for this conversation',
      { messageKey: 'errors.review_already_submitted' },
    );
  }

  assertWithinReviewSubmitWindow(input.dealCompletedAt, input.now);
}

/**
 * Returns `true` when `actionKind` is classified as a low-risk MCP action
 * (`RENEW_LISTING`, `ASK_QUESTION` per `@sellox/contracts` `LOW_RISK_AGENT_ACTION_KINDS`).
 */
export function isLowRiskAgentActionKind(actionKind: AgentActionKind): boolean {
  return LOW_RISK_KIND_SET.has(actionKind);
}

/**
 * Evaluates a user's per-client MCP approval policy (`PATCH /v1/me/mcp-clients/:id`):
 * - `'NEVER_ALLOW'`: rejects immediately with `DomainError.forbidden` WITHOUT creating an `AgentAction`.
 * - `'ALLOW_LOW_RISK'`: executes low-risk tools directly and requires HITL `AgentAction` for high-risk public/deal writes.
 * - `'ALWAYS_ASK'`: requires HITL `AgentAction` approval for all write actions.
 */
export function evaluateMcpClientApprovalRule(
  rule: McpClientApprovalRule,
  actionKind: AgentActionKind,
): McpClientApprovalEvaluation;
export function evaluateMcpClientApprovalRule(
  input: EvaluateMcpClientApprovalInput,
): McpClientApprovalEvaluation;
export function evaluateMcpClientApprovalRule(
  ruleOrInput: McpClientApprovalRule | EvaluateMcpClientApprovalInput,
  actionKindArg?: AgentActionKind,
): McpClientApprovalEvaluation {
  const normalized: EvaluateMcpClientApprovalInput =
    typeof ruleOrInput === 'string'
      ? {
          rule: ruleOrInput,
          actionKind: actionKindArg ?? 'PUBLISH_LISTING',
        }
      : ruleOrInput;

  const effectiveRule: McpClientApprovalRule =
    normalized.kindOverrides?.[normalized.actionKind] ??
    normalized.rule ??
    normalized.defaultRule ??
    'ALWAYS_ASK';

  const isLowRisk =
    normalized.isLowRisk ?? isLowRiskAgentActionKind(normalized.actionKind);

  if (effectiveRule === 'NEVER_ALLOW') {
    const clientLabel = normalized.clientId
      ? ` for MCP client "${normalized.clientId}"`
      : '';
    throw DomainError.forbidden(
      `MCP write action ${normalized.actionKind} is blocked by NEVER_ALLOW policy${clientLabel}`,
      { messageKey: 'errors.mcp_client_never_allow' },
    );
  }

  if (effectiveRule === 'ALLOW_LOW_RISK' && isLowRisk) {
    return Object.freeze({
      decision: 'EXECUTE_DIRECTLY',
      effectiveRule,
      isLowRisk: true,
      requiresHitlApproval: false,
      shouldCreateAgentAction: false,
    });
  }

  return Object.freeze({
    decision: 'REQUIRE_HITL_APPROVAL',
    effectiveRule,
    isLowRisk,
    requiresHitlApproval: true,
    shouldCreateAgentAction: true,
  });
}
