import { TTLS } from '@sellox/config';
import type {
  NotificationType,
  VerificationStatus,
  VerificationType,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export const VERIFICATION_TRUST_BONUS: Readonly<Record<VerificationType, number>> = Object.freeze({
  PHONE: 0,
  EMAIL: 5,
  GOVT_ID: 20,
  DEALER_GST: 10,
});

export interface VerificationSnapshot {
  readonly id: string;
  readonly userId: string;
  readonly type: VerificationType;
  readonly status: VerificationStatus;
  readonly maskedTarget: string;
  readonly providerRef: string | null;
  readonly verifiedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly rejectedReason: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export type VerificationSideEffect =
  | {
      readonly kind: 'SYNC_USER_VERIFICATION_FLAG';
      readonly userId: string;
      readonly verificationType: VerificationType;
      readonly verified: boolean;
      readonly trustScore: number;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<NotificationType, 'SYSTEM'>;
    };

export interface InitiateVerificationInput {
  readonly id: string;
  readonly userId: string;
  readonly type: VerificationType;
  readonly maskedTarget: string;
  readonly providerRef?: string | null;
  readonly userPhoneVerified?: boolean;
  readonly userGovtIdVerified?: boolean;
  readonly requestsInLast15m?: number;
  readonly targetAlreadyClaimedByAnotherAccount?: boolean;
  readonly alreadyVerifiedOnSameTarget?: boolean;
}

export type VerificationCommand =
  | {
      readonly type: 'VERIFY_SUCCESS';
      readonly currentTrustScore: number;
      readonly wasPreviouslyVerified?: boolean;
      readonly providerRef?: string | null;
      readonly expiresAt?: Date | null;
      readonly providerSubjectClaimedByAnotherAccount?: boolean;
    }
  | {
      readonly type: 'VERIFY_REJECT';
      readonly reason: string;
      readonly currentTrustScore?: number;
    }
  | {
      readonly type: 'RETRY';
      readonly maskedTarget?: string;
      readonly providerRef?: string | null;
      readonly requestsInLast15m?: number;
    }
  | {
      readonly type: 'EXPIRE';
      readonly currentTrustScore: number;
    };

function assertVerificationPrerequisites(params: {
  readonly type: VerificationType;
  readonly userPhoneVerified?: boolean;
  readonly userGovtIdVerified?: boolean;
}): void {
  if (params.type === 'GOVT_ID' && params.userPhoneVerified === false) {
    throw DomainError.invalidTransition(
      'Phone verification is required before initiating GOVT_ID verification',
    );
  }
  if (params.type === 'DEALER_GST' && params.userGovtIdVerified === false) {
    throw DomainError.invalidTransition(
      'GOVT_ID verification is required before initiating DEALER_GST verification',
    );
  }
}

/**
 * Returns `true` when a `VERIFIED` record has passed its periodic renewal `expiresAt` (`10 §12.2`).
 */
export function isVerificationExpired(
  verification: Pick<VerificationSnapshot, 'status' | 'expiresAt'>,
  now: Date,
): boolean {
  assertValidClock(now);
  return (
    verification.status === 'VERIFIED' &&
    verification.expiresAt !== null &&
    verification.expiresAt.getTime() <= now.getTime()
  );
}

/**
 * Pure factory initiating a `PENDING` verification across `PHONE`, `EMAIL`, `GOVT_ID`, or `DEALER_GST`
 * (`10 §12.2–12.4`).
 */
export function initiateVerification(
  input: InitiateVerificationInput,
  ctx: MachineContext,
): TransitionResult<VerificationSnapshot, VerificationSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.userId) {
    throw DomainError.forbidden('Cannot initiate verification for another user');
  }

  if (
    input.requestsInLast15m !== undefined &&
    input.requestsInLast15m >= TTLS.OTP_MAX_REQ_15M
  ) {
    throw DomainError.rateLimited(
      `Verification rate limit exceeded (max ${TTLS.OTP_MAX_REQ_15M} requests per 15 minutes)`,
    );
  }

  if (input.targetAlreadyClaimedByAnotherAccount) {
    throw DomainError.conflict(
      `This ${input.type} identity is already verified on another active Sell-Ox account`,
    );
  }

  if (input.alreadyVerifiedOnSameTarget) {
    throw DomainError.conflict(`${input.type} is already verified for this target`);
  }

  const trimmedTarget = input.maskedTarget.trim();
  if (trimmedTarget.length === 0) {
    throw DomainError.validation('maskedTarget must not be empty', [
      { field: 'maskedTarget', issue: 'required', message: 'Masked verification target is required' },
    ]);
  }

  assertVerificationPrerequisites({
    type: input.type,
    ...(input.userPhoneVerified !== undefined
      ? { userPhoneVerified: input.userPhoneVerified }
      : actor.phoneVerified !== undefined
        ? { userPhoneVerified: actor.phoneVerified }
        : {}),
    ...(input.userGovtIdVerified !== undefined
      ? { userGovtIdVerified: input.userGovtIdVerified }
      : {}),
  });

  const snapshot: VerificationSnapshot = {
    id: input.id,
    userId: input.userId,
    type: input.type,
    status: 'PENDING',
    maskedTarget: trimmedTarget,
    providerRef: input.providerRef ?? null,
    verifiedAt: null,
    expiresAt: null,
    rejectedReason: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };

  return createTransitionResult({
    state: snapshot,
    events: [],
    effects: [],
  });
}

/**
 * Pure state machine transitioning `VerificationSnapshot` (`PENDING -> VERIFIED | REJECTED`,
 * retry from `REJECTED` / expired `VERIFIED`, and revocation/expiry per `10 §12.2–12.4`).
 */
export function transitionVerification(
  verification: VerificationSnapshot,
  command: VerificationCommand,
  ctx: MachineContext,
): TransitionResult<VerificationSnapshot, VerificationSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'VERIFY_SUCCESS': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        const userActor = assertActiveUser(ctx);
        if (userActor.userId !== verification.userId && actor.kind !== 'MODERATOR' && actor.kind !== 'ADMIN') {
          throw DomainError.forbidden('Unauthorized verification confirmation');
        }
      }

      if (verification.status !== 'PENDING') {
        throw DomainError.invalidTransition(
          `Cannot complete verification from status ${verification.status}`,
        );
      }

      if (command.providerSubjectClaimedByAnotherAccount) {
        throw DomainError.conflict(
          `Verified ${verification.type} credential is already bound to another active account`,
        );
      }

      const bonus = command.wasPreviouslyVerified
        ? 0
        : VERIFICATION_TRUST_BONUS[verification.type];
      const nextTrustScore = Math.min(100, Math.max(0, command.currentTrustScore + bonus));

      const nextState: VerificationSnapshot = {
        ...verification,
        status: 'VERIFIED',
        providerRef:
          command.providerRef !== undefined ? command.providerRef : verification.providerRef,
        verifiedAt: ctx.now,
        expiresAt: command.expiresAt ?? null,
        rejectedReason: null,
        updatedAt: ctx.now,
      };

      const event: DomainEvent = createDomainEvent(
        'VerificationVerified',
        {
          userId: verification.userId,
          verificationType: verification.type,
          trustScore: nextTrustScore,
        },
        {
          now: ctx.now,
          aggregateType: 'Verification',
          aggregateId: verification.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'SYNC_USER_VERIFICATION_FLAG',
            userId: verification.userId,
            verificationType: verification.type,
            verified: true,
            trustScore: nextTrustScore,
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: verification.userId,
            notificationType: 'SYSTEM',
          },
        ],
      });
    }

    case 'VERIFY_REJECT': {
      const actor = resolveActor(ctx);
      if (verification.status === 'VERIFIED') {
        // Revoking an already-verified badge on fraud requires MODERATOR or ADMIN (`10 §12.2`)
        assertModeratorOrAdmin(ctx);
      } else if (verification.status === 'PENDING') {
        if (actor.kind !== 'SYSTEM_WORKER') {
          assertModeratorOrAdmin(ctx);
        }
      } else {
        throw DomainError.invalidTransition('Verification is already REJECTED');
      }

      const trimmedReason = command.reason.trim();
      if (trimmedReason.length === 0) {
        throw DomainError.validation('Rejection reason must not be empty', [
          { field: 'reason', issue: 'required', message: 'Verification rejection reason is required' },
        ]);
      }

      const wasVerified = verification.status === 'VERIFIED';
      const nextState: VerificationSnapshot = {
        ...verification,
        status: 'REJECTED',
        rejectedReason: trimmedReason,
        verifiedAt: wasVerified ? null : verification.verifiedAt,
        updatedAt: ctx.now,
      };

      const event = createDomainEvent(
        'VerificationRejected',
        {
          userId: verification.userId,
          verificationType: verification.type,
          reason: trimmedReason,
        },
        {
          now: ctx.now,
          aggregateType: 'Verification',
          aggregateId: verification.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: VerificationSideEffect[] = [
        {
          kind: 'ENQUEUE_NOTIFICATION',
          userId: verification.userId,
          notificationType: 'SYSTEM',
        },
      ];

      if (wasVerified) {
        const deductedTrust = Math.max(
          0,
          (command.currentTrustScore ?? 50) - VERIFICATION_TRUST_BONUS[verification.type],
        );
        effects.unshift({
          kind: 'SYNC_USER_VERIFICATION_FLAG',
          userId: verification.userId,
          verificationType: verification.type,
          verified: false,
          trustScore: deductedTrust,
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'RETRY': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== verification.userId) {
        throw DomainError.forbidden('Only owner can retry verification');
      }

      const expired = isVerificationExpired(verification, ctx.now);
      if (verification.status !== 'REJECTED' && !expired) {
        throw DomainError.invalidTransition(
          `Cannot retry verification in status ${verification.status}`,
        );
      }

      if (
        command.requestsInLast15m !== undefined &&
        command.requestsInLast15m >= TTLS.OTP_MAX_REQ_15M
      ) {
        throw DomainError.rateLimited(
          `Verification retry rate limit exceeded (${TTLS.OTP_MAX_REQ_15M}/15m)`,
        );
      }

      const nextMaskedTarget =
        command.maskedTarget !== undefined
          ? command.maskedTarget.trim()
          : verification.maskedTarget;
      if (nextMaskedTarget.length === 0) {
        throw DomainError.validation('maskedTarget must not be empty');
      }

      const nextState: VerificationSnapshot = {
        ...verification,
        status: 'PENDING',
        maskedTarget: nextMaskedTarget,
        providerRef:
          command.providerRef !== undefined ? command.providerRef : verification.providerRef,
        verifiedAt: null,
        expiresAt: null,
        rejectedReason: null,
        updatedAt: ctx.now,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'EXPIRE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can expire verifications');
      }

      if (!isVerificationExpired(verification, ctx.now)) {
        throw DomainError.invalidTransition(
          'Verification is not VERIFIED or has not reached expiresAt yet',
        );
      }

      const nextTrust = Math.max(
        0,
        command.currentTrustScore - VERIFICATION_TRUST_BONUS[verification.type],
      );

      const nextState: VerificationSnapshot = {
        ...verification,
        status: 'REJECTED',
        rejectedReason: 'VERIFICATION_EXPIRED',
        updatedAt: ctx.now,
      };

      const event = createDomainEvent(
        'VerificationRejected',
        {
          userId: verification.userId,
          verificationType: verification.type,
          reason: 'VERIFICATION_EXPIRED',
        },
        {
          now: ctx.now,
          aggregateType: 'Verification',
          aggregateId: verification.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'SYNC_USER_VERIFICATION_FLAG',
            userId: verification.userId,
            verificationType: verification.type,
            verified: false,
            trustScore: nextTrust,
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: verification.userId,
            notificationType: 'SYSTEM',
          },
        ],
      });
    }
  }
}

