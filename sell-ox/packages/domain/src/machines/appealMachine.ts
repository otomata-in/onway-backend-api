import {
  APPEAL_SUBMISSION_WINDOW_DAYS as CONTRACT_APPEAL_WINDOW_DAYS,
  MAX_APPEAL_EVIDENCE_MEDIA_IDS,
  type AppealStatus,
  type ModerationActionType,
  type ModerationAppealDecision,
  type NotificationType,
  type ReportTargetType,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertAdmin,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export { MAX_APPEAL_EVIDENCE_MEDIA_IDS };

export const APPEAL_WINDOW_DAYS = CONTRACT_APPEAL_WINDOW_DAYS;

const MS_PER_DAY = 86_400_000;
const MIN_APPEAL_REASON_LENGTH = 10;
const MAX_APPEAL_REASON_LENGTH = 2_000;
const MIN_DECISION_REASON_CODE_LENGTH = 2;
const MAX_DECISION_REASON_CODE_LENGTH = 64;
const MAX_DECISION_NOTE_LENGTH = 1_000;

export type AppealMachineStatus =
  | 'OPEN'
  | 'APPROVED_OVERTURNED'
  | 'REJECTED_UPHELD';

export type SuspensionTier = 1 | 2 | 3 | 4;

const APPEALABLE_ACTIONS: ReadonlySet<ModerationActionType> =
  new Set<ModerationActionType>(['REJECT', 'REMOVE', 'SUSPEND_USER']);

export interface AppealSnapshot {
  readonly id: string;
  readonly moderationActionId: string;
  readonly originalModeratorId: string;
  readonly appellantId: string;
  readonly actionType: ModerationActionType;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetListingId: string | null;
  readonly targetUserId: string | null;
  readonly suspensionTier: SuspensionTier | null;
  readonly isTier4PermanentBan: boolean;
  readonly status: AppealMachineStatus;
  readonly contractStatus: AppealStatus;
  readonly reasonText: string;
  readonly evidenceMediaIds: readonly string[];
  readonly reviewerId: string | null;
  readonly reasonCode: string | null;
  readonly decisionNote: string | null;
  readonly actionCreatedAt: Date;
  readonly decidedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export type AppealSideEffect =
  | {
      readonly kind: 'RESTORE_MODERATED_LISTING';
      readonly listingId: string;
      readonly appealId: string;
      readonly counterActionId: string;
      readonly reviewerId: string;
      readonly reasonCode: string;
      readonly notes: string | null;
    }
  | {
      readonly kind: 'LIFT_USER_SUSPENSION';
      readonly userId: string;
      readonly appealId: string;
      readonly counterActionId: string;
      readonly reviewerId: string;
      readonly reasonCode: string;
      readonly notes: string | null;
      readonly clearBannedIdentityHashes: boolean;
    }
  | {
      readonly kind: 'CLEAR_FALSE_POSITIVE_RISK_SIGNALS';
      readonly targetId: string;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<
        NotificationType,
        'LISTING_APPROVED' | 'SYSTEM'
      >;
      readonly appealId: string;
    };

export interface CreateAppealInput {
  readonly id: string;
  readonly moderationActionId: string;
  readonly originalModeratorId: string;
  readonly appellantId: string;
  readonly affectedOwnerId?: string;
  readonly actionType: ModerationActionType;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetListingId?: string | null;
  readonly targetUserId?: string | null;
  readonly actionCreatedAt: Date;
  readonly suspensionTier?: SuspensionTier | null;
  readonly isTier4PermanentBan?: boolean;
  readonly reasonText: string;
  readonly evidenceMediaIds?: readonly string[];
  readonly hasExistingAppealForAction?: boolean;
}

export type AppealDecisionCommand =
  | {
      readonly type: 'APPROVE_OVERTURN';
      readonly counterActionId?: string;
      readonly reasonCode: string;
      readonly decisionNote?: string | null;
    }
  | {
      readonly type: 'REJECT_UPHOLD';
      readonly reasonCode: string;
      readonly decisionNote?: string | null;
    };

/**
 * Maps `AppealMachineStatus` (`OPEN | APPROVED_OVERTURNED | REJECTED_UPHELD`)
 * to `@sellox/contracts` `AppealStatus` (`SUBMITTED | OVERTURNED | UPHELD`).
 */
export function toContractAppealStatus(
  status: AppealMachineStatus,
): AppealStatus {
  switch (status) {
    case 'OPEN':
      return 'SUBMITTED';
    case 'APPROVED_OVERTURNED':
      return 'OVERTURNED';
    case 'REJECTED_UPHELD':
      return 'UPHELD';
  }
}

/**
 * Maps `@sellox/contracts` `AppealStatus` to `AppealMachineStatus`.
 */
export function fromContractAppealStatus(
  status: AppealStatus,
): AppealMachineStatus {
  switch (status) {
    case 'SUBMITTED':
    case 'IN_REVIEW':
      return 'OPEN';
    case 'OVERTURNED':
      return 'APPROVED_OVERTURNED';
    case 'UPHELD':
      return 'REJECTED_UPHELD';
  }
}

/**
 * Strict 4-eyes governance guard (`10 §16.4`, `@sellox/contracts` `appeals.ts`):
 * - `reviewerId !== originalModeratorId` (`DomainError.forbidden`)
 * - `reviewerId !== appellantId` (`DomainError.forbidden`)
 */
export function assertFourEyesReviewer(params: {
  readonly reviewerId: string;
  readonly originalModeratorId: string;
  readonly appellantId: string;
}): void {
  if (params.reviewerId === params.originalModeratorId) {
    throw DomainError.forbidden(
      'Four-eyes principle violation: reviewerId must not equal originalModeratorId',
      { messageKey: 'errors.appeal_four_eyes_original_moderator' },
    );
  }

  if (params.reviewerId === params.appellantId) {
    throw DomainError.forbidden(
      'Four-eyes principle violation: reviewerId must not equal appellantId',
      { messageKey: 'errors.appeal_four_eyes_self_appellant' },
    );
  }
}

function validateEvidenceMediaIds(
  mediaIds: readonly string[],
): readonly string[] {
  if (mediaIds.length > MAX_APPEAL_EVIDENCE_MEDIA_IDS) {
    throw DomainError.validation(
      `Appeal cannot include more than ${MAX_APPEAL_EVIDENCE_MEDIA_IDS} evidence media IDs`,
      [
        {
          field: 'evidenceMediaIds',
          issue: 'too_many_items',
          message: `At most ${MAX_APPEAL_EVIDENCE_MEDIA_IDS} evidence media items are allowed`,
        },
      ],
    );
  }

  const normalized: string[] = [];
  const seen = new Set<string>();
  for (const id of mediaIds) {
    const trimmed = id.trim();
    if (trimmed.length === 0) {
      throw DomainError.validation('evidenceMediaIds must not contain empty IDs', [
        {
          field: 'evidenceMediaIds',
          issue: 'invalid_media_id',
          message: 'Each evidenceMediaId must be non-empty',
        },
      ]);
    }
    if (seen.has(trimmed)) {
      throw DomainError.validation(
        'evidenceMediaIds must not contain duplicate media IDs',
        [
          {
            field: 'evidenceMediaIds',
            issue: 'duplicate_media_id',
            message: `Duplicate media ID "${trimmed}" is not allowed`,
          },
        ],
      );
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }

  return Object.freeze(normalized);
}

function validateReasonCode(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length < MIN_DECISION_REASON_CODE_LENGTH ||
    trimmed.length > MAX_DECISION_REASON_CODE_LENGTH
  ) {
    throw DomainError.validation(
      `reasonCode must be ${MIN_DECISION_REASON_CODE_LENGTH}..${MAX_DECISION_REASON_CODE_LENGTH} characters`,
      [
        {
          field: 'reasonCode',
          issue: 'invalid_reason_code',
          message: 'Provide a valid moderation reasonCode',
        },
      ],
    );
  }
  return trimmed;
}

function sanitizeDecisionNote(raw?: string | null): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > MAX_DECISION_NOTE_LENGTH) {
    throw DomainError.validation(
      `decisionNote must be at most ${MAX_DECISION_NOTE_LENGTH} characters`,
      [
        {
          field: 'decisionNote',
          issue: 'too_long',
          message: `decisionNote exceeds ${MAX_DECISION_NOTE_LENGTH} characters`,
        },
      ],
    );
  }
  return trimmed;
}

/**
 * Pure factory creating an `OPEN` moderation appeal (`10 §16.3`).
 *
 * Enforces:
 * - Affected owner authorization (`ACTIVE` or `SUSPENDED` allowed; `DELETED` or non-owner rejected)
 * - Appealable action type (`REJECT`, `REMOVE`, `SUSPEND_USER`)
 * - Single appeal per `moderationActionId`
 * - `7`-day submission window from `actionCreatedAt`
 * - `reasonText` (`10..2000` chars) & unique `evidenceMediaIds` (`<= 5`)
 */
export function createModerationAppeal(
  input: CreateAppealInput,
  ctx: MachineContext,
): TransitionResult<AppealSnapshot, AppealSideEffect> {
  assertValidClock(ctx.now);
  assertValidClock(input.actionCreatedAt);

  const actor = resolveActor(ctx);
  const expectedOwnerId = input.affectedOwnerId ?? input.appellantId;

  if (
    !actor.userId ||
    actor.userId !== input.appellantId ||
    input.appellantId !== expectedOwnerId ||
    actor.userStatus === 'DELETED'
  ) {
    throw DomainError.forbidden(
      'Only the affected user can submit an appeal for this moderation action',
    );
  }

  if (!APPEALABLE_ACTIONS.has(input.actionType)) {
    throw DomainError.invalidTransition(
      `Moderation action type ${input.actionType} is not eligible for appeal`,
    );
  }

  if (input.hasExistingAppealForAction === true) {
    throw DomainError.conflict(
      'An appeal has already been submitted for this moderation action',
      { messageKey: 'errors.appeal_already_exists' },
    );
  }

  const elapsedMs = ctx.now.getTime() - input.actionCreatedAt.getTime();
  if (elapsedMs < 0) {
    throw DomainError.validation(
      'Appeal timestamp cannot precede contested moderation action timestamp',
      [
        {
          field: 'actionCreatedAt',
          issue: 'future_action_timestamp',
          message: 'actionCreatedAt must not be after now',
        },
      ],
    );
  }

  if (elapsedMs > APPEAL_WINDOW_DAYS * MS_PER_DAY) {
    throw DomainError.invalidTransition(
      `Moderation appeal submission window (${APPEAL_WINDOW_DAYS} days) has closed`,
    );
  }

  const cleanReason = input.reasonText.trim();
  if (cleanReason.length < MIN_APPEAL_REASON_LENGTH) {
    throw DomainError.validation(
      `Appeal reasonText must be at least ${MIN_APPEAL_REASON_LENGTH} characters`,
      [
        {
          field: 'reasonText',
          issue: 'too_short',
          message: `Provide at least ${MIN_APPEAL_REASON_LENGTH} characters explaining the appeal`,
        },
      ],
    );
  }
  if (cleanReason.length > MAX_APPEAL_REASON_LENGTH) {
    throw DomainError.validation(
      `Appeal reasonText must be at most ${MAX_APPEAL_REASON_LENGTH} characters`,
      [
        {
          field: 'reasonText',
          issue: 'too_long',
          message: `Appeal reasonText exceeds ${MAX_APPEAL_REASON_LENGTH} characters`,
        },
      ],
    );
  }

  const cleanEvidenceIds = validateEvidenceMediaIds(
    input.evidenceMediaIds ?? [],
  );

  const isTier4 =
    input.suspensionTier === 4 || input.isTier4PermanentBan === true;
  const resolvedTier: SuspensionTier | null =
    input.suspensionTier !== undefined
      ? input.suspensionTier
      : isTier4
        ? 4
        : null;

  const resolvedListingId =
    input.targetListingId !== undefined
      ? input.targetListingId
      : input.targetType === 'LISTING'
        ? input.targetId
        : null;

  const resolvedUserId =
    input.targetUserId !== undefined
      ? input.targetUserId
      : input.targetType === 'USER'
        ? input.targetId
        : null;

  const snapshot: AppealSnapshot = {
    id: input.id,
    moderationActionId: input.moderationActionId,
    originalModeratorId: input.originalModeratorId,
    appellantId: input.appellantId,
    actionType: input.actionType,
    targetType: input.targetType,
    targetId: input.targetId,
    targetListingId: resolvedListingId,
    targetUserId: resolvedUserId,
    suspensionTier: resolvedTier,
    isTier4PermanentBan: isTier4,
    status: 'OPEN',
    contractStatus: toContractAppealStatus('OPEN'),
    reasonText: cleanReason,
    evidenceMediaIds: cleanEvidenceIds,
    reviewerId: null,
    reasonCode: null,
    decisionNote: null,
    actionCreatedAt: input.actionCreatedAt,
    decidedAt: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    version: 1,
  };

  const event = createDomainEvent(
    'ModerationAppealSubmitted',
    {
      appealId: snapshot.id,
      moderationActionId: snapshot.moderationActionId,
    },
    {
      now: ctx.now,
      aggregateType: 'ModerationAction',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [],
  });
}

/**
 * Pure 4-eyes moderation appeal adjudication machine (`10 §16.3–16.4`):
 * `OPEN -> APPROVED_OVERTURNED | REJECTED_UPHELD`
 *
 * Governance invariants:
 * 1. Only `OPEN` appeals can be decided.
 * 2. Active `MODERATOR` or `ADMIN` required.
 * 3. **Strict 4-eyes**: `reviewerId !== originalModeratorId` and `reviewerId !== appellantId` (`DomainError.forbidden`).
 * 4. **`ADMIN`-only Tier 4 permanent suspension overturn**: `MODERATOR` is rejected with `403 FORBIDDEN`
 *    when overturning `suspensionTier === 4` (`isTier4PermanentBan === true`).
 */
export function decideModerationAppeal(
  appeal: AppealSnapshot,
  command: AppealDecisionCommand,
  ctx: MachineContext,
): TransitionResult<AppealSnapshot, AppealSideEffect> {
  assertValidClock(ctx.now);

  if (appeal.status !== 'OPEN') {
    throw DomainError.invalidTransition(
      `Appeal in terminal status ${appeal.status} cannot be decided again`,
    );
  }

  const reviewer = assertModeratorOrAdmin(ctx);

  assertFourEyesReviewer({
    reviewerId: reviewer.userId,
    originalModeratorId: appeal.originalModeratorId,
    appellantId: appeal.appellantId,
  });

  const isTier4 =
    appeal.suspensionTier === 4 || appeal.isTier4PermanentBan === true;

  const decision: ModerationAppealDecision = command.type;
  if (decision === 'APPROVE_OVERTURN' && isTier4) {
    assertAdmin(ctx);
  }

  const cleanReasonCode = validateReasonCode(command.reasonCode);
  const cleanDecisionNote = sanitizeDecisionNote(command.decisionNote);

  if (command.type === 'REJECT_UPHOLD') {
    const nextState: AppealSnapshot = {
      ...appeal,
      status: 'REJECTED_UPHELD',
      contractStatus: toContractAppealStatus('REJECTED_UPHELD'),
      reviewerId: reviewer.userId,
      reasonCode: cleanReasonCode,
      decisionNote: cleanDecisionNote,
      decidedAt: ctx.now,
      updatedAt: ctx.now,
      version: appeal.version + 1,
    };

    return createTransitionResult({
      state: nextState,
      events: [],
      effects: [
        {
          kind: 'ENQUEUE_NOTIFICATION',
          userId: appeal.appellantId,
          notificationType: 'SYSTEM',
          appealId: appeal.id,
        },
      ],
    });
  }

  // APPROVE_OVERTURN
  const counterActionId =
    command.counterActionId?.trim() || `${appeal.id}:overturn`;
  const inverseActionType: ModerationActionType =
    appeal.actionType === 'SUSPEND_USER' ? 'UNSUSPEND_USER' : 'RESTORE';

  const events: DomainEvent[] = [
    createDomainEvent(
      'ModerationActionRecorded',
      {
        moderationActionId: counterActionId,
        actionType: inverseActionType,
      },
      {
        now: ctx.now,
        aggregateType: 'ModerationAction',
        aggregateId: counterActionId,
        actorId: reviewer.userId,
        ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
      },
    ),
  ];

  const effects: AppealSideEffect[] = [];

  if (appeal.actionType === 'SUSPEND_USER') {
    const userId = appeal.targetUserId ?? appeal.targetId;
    effects.push({
      kind: 'LIFT_USER_SUSPENSION',
      userId,
      appealId: appeal.id,
      counterActionId,
      reviewerId: reviewer.userId,
      reasonCode: cleanReasonCode,
      notes: cleanDecisionNote,
      clearBannedIdentityHashes: isTier4,
    });
    events.push(
      createDomainEvent(
        'UserUnsuspended',
        {
          userId,
          actorId: reviewer.userId,
          reason: 'ADMIN_OVERTURN',
        },
        {
          now: ctx.now,
          aggregateType: 'User',
          aggregateId: userId,
          actorId: reviewer.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      ),
    );
  } else {
    const listingId = appeal.targetListingId ?? appeal.targetId;
    effects.push({
      kind: 'RESTORE_MODERATED_LISTING',
      listingId,
      appealId: appeal.id,
      counterActionId,
      reviewerId: reviewer.userId,
      reasonCode: cleanReasonCode,
      notes: cleanDecisionNote,
    });
    events.push(
      createDomainEvent(
        'ListingRestored',
        {
          listingId,
          targetStatus: 'ACTIVE',
        },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listingId,
          actorId: reviewer.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      ),
    );
  }

  effects.push(
    {
      kind: 'CLEAR_FALSE_POSITIVE_RISK_SIGNALS',
      targetId: appeal.targetId,
    },
    {
      kind: 'ENQUEUE_NOTIFICATION',
      userId: appeal.appellantId,
      notificationType:
        inverseActionType === 'RESTORE' ? 'LISTING_APPROVED' : 'SYSTEM',
      appealId: appeal.id,
    },
  );

  const nextState: AppealSnapshot = {
    ...appeal,
    status: 'APPROVED_OVERTURNED',
    contractStatus: toContractAppealStatus('APPROVED_OVERTURNED'),
    reviewerId: reviewer.userId,
    reasonCode: cleanReasonCode,
    decisionNote: cleanDecisionNote,
    decidedAt: ctx.now,
    updatedAt: ctx.now,
    version: appeal.version + 1,
  };

  return createTransitionResult({
    state: nextState,
    events,
    effects,
  });
}

export const transitionAppeal = decideModerationAppeal;
