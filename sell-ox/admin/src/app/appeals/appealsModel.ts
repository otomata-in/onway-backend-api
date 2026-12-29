import {
  DecideModerationAppealRequestSchema,
  type DecideModerationAppealRequest,
  type ModerationAppealDecision,
  type ModerationAppealDto,
} from '@sellox/contracts';
import {
  AdminRbacError,
  assertModeratorOrAdmin,
  canOverturnTier4Suspension,
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';

// ============================================================================
// Moderation Appeals Workbench — Strict 4-Eyes Principle & Tier 4 Admin Gate
// (`P3-ADM-03`, `01 US-19.01`, `09 §12.4 #3`, `10 §16.4`)
//
// GOVERNANCE INVARIANTS:
// 1. Four-Eyes Principle: An actor CANNOT claim or adjudicate an appeal when
//    `appeal.originalModeratorId === actor.userId` OR `appeal.appellantId === actor.userId`.
// 2. Tier 4 Permanent Suspension Overturn Gate: Overturning (`APPROVE_OVERTURN`)
//    a Tier 4 permanent suspension (`appeal.isTier4PermanentBan === true`) is
//    strictly gated to `UserRole.ADMIN` (`MODERATOR` is blocked with `403 FORBIDDEN`).
// ============================================================================

export type AppealBlockReasonCode =
  | 'UNAUTHENTICATED'
  | 'ROLE_FORBIDDEN'
  | 'ALREADY_DECIDED'
  | 'FOUR_EYES_ORIGINAL_MODERATOR'
  | 'FOUR_EYES_SELF_APPEAL'
  | 'TIER4_ADMIN_REQUIRED';

export interface AppealDecisionGateViewModel {
  readonly canUphold: boolean;
  readonly canOverturn: boolean;
  readonly controlsDisabled: boolean;
  readonly blockReasonCode: AppealBlockReasonCode | null;
  readonly blockMessage: string | null;
  readonly isFourEyesBlocked: boolean;
  readonly isTier4OverturnRestricted: boolean;
}

export interface AppealDecisionSubject {
  readonly status: ModerationAppealDto['status'];
  readonly originalModeratorId: string | null | undefined;
  readonly appellantId: string;
  readonly isTier4PermanentBan?: boolean | undefined;
  readonly version?: number | undefined;
}

export function evaluateAppealDecisionGate(
  appeal: AppealDecisionSubject,
  actor: AdminActorIdentity | null | undefined,
): AppealDecisionGateViewModel {
  const access = evaluateAdminAccess(actor);
  if (!access.allowed) {
    return {
      canUphold: false,
      canOverturn: false,
      controlsDisabled: true,
      blockReasonCode:
        access.statusCode === 401 ? 'UNAUTHENTICATED' : 'ROLE_FORBIDDEN',
      blockMessage: access.reason,
      isFourEyesBlocked: false,
      isTier4OverturnRestricted: false,
    };
  }

  if (appeal.status === 'UPHELD' || appeal.status === 'OVERTURNED') {
    return {
      canUphold: false,
      canOverturn: false,
      controlsDisabled: true,
      blockReasonCode: 'ALREADY_DECIDED',
      blockMessage: `Appeal is already in terminal state '${appeal.status}'.`,
      isFourEyesBlocked: false,
      isTier4OverturnRestricted: false,
    };
  }

  if (
    appeal.originalModeratorId !== null &&
    appeal.originalModeratorId !== undefined &&
    appeal.originalModeratorId === access.actorId
  ) {
    return {
      canUphold: false,
      canOverturn: false,
      controlsDisabled: true,
      blockReasonCode: 'FOUR_EYES_ORIGINAL_MODERATOR',
      blockMessage:
        '4-Eyes Rule: You authored the original moderation action — an independent moderator or admin must review this appeal.',
      isFourEyesBlocked: true,
      isTier4OverturnRestricted: false,
    };
  }

  if (appeal.appellantId === access.actorId) {
    return {
      canUphold: false,
      canOverturn: false,
      controlsDisabled: true,
      blockReasonCode: 'FOUR_EYES_SELF_APPEAL',
      blockMessage:
        '4-Eyes Rule: You cannot adjudicate an appeal submitted for your own account.',
      isFourEyesBlocked: true,
      isTier4OverturnRestricted: false,
    };
  }

  const isTier4 = Boolean(appeal.isTier4PermanentBan);
  const overturnAllowed = canOverturnTier4Suspension(actor, isTier4);

  return {
    canUphold: true,
    canOverturn: overturnAllowed,
    controlsDisabled: false,
    blockReasonCode: overturnAllowed ? null : 'TIER4_ADMIN_REQUIRED',
    blockMessage: overturnAllowed
      ? null
      : 'Tier 4 Permanent Suspension overturns strictly require ADMIN role elevation.',
    isFourEyesBlocked: false,
    isTier4OverturnRestricted: !overturnAllowed,
  };
}

export function buildValidatedAppealDecision(params: {
  readonly appeal: AppealDecisionSubject;
  readonly actor: AdminActorIdentity | null | undefined;
  readonly decision: ModerationAppealDecision;
  readonly reasonCode: string;
  readonly decisionNote?: string;
}): DecideModerationAppealRequest {
  const { actorId } = assertModeratorOrAdmin(params.actor);

  if (
    params.appeal.status === 'UPHELD' ||
    params.appeal.status === 'OVERTURNED'
  ) {
    throw new AdminRbacError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: `Cannot adjudicate appeal in terminal state '${params.appeal.status}'`,
    });
  }

  if (
    params.appeal.originalModeratorId !== null &&
    params.appeal.originalModeratorId !== undefined &&
    params.appeal.originalModeratorId === actorId
  ) {
    throw new AdminRbacError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message:
        'Four-eyes rule violation: originalModeratorId cannot decide their own contested action',
    });
  }

  if (params.appeal.appellantId === actorId) {
    throw new AdminRbacError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'Four-eyes rule violation: appellantId cannot self-adjudicate',
    });
  }

  if (
    params.decision === 'APPROVE_OVERTURN' &&
    Boolean(params.appeal.isTier4PermanentBan) &&
    !canOverturnTier4Suspension(params.actor, true)
  ) {
    throw new AdminRbacError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message:
        'Tier 4 permanent suspension overturns strictly require UserRole.ADMIN',
    });
  }

  return DecideModerationAppealRequestSchema.parse({
    decision: params.decision,
    reasonCode: params.reasonCode,
    ...(params.decisionNote !== undefined && params.decisionNote.trim().length > 0
      ? { decisionNote: params.decisionNote.trim() }
      : {}),
    ...(params.appeal.version !== undefined
      ? { expectedVersion: params.appeal.version }
      : {}),
  });
}
