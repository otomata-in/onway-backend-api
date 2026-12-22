import crypto from 'node:crypto';
import { TTLS } from '@sellox/config';
import type {
  OtpChallengeStatus,
  RefreshTokenState,
  UserStatus,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_SEC = 1_000;
const MS_PER_DAY = 86_400_000;
const OTP_TTL_MS = TTLS.OTP_TTL_SEC * MS_PER_SEC; // 5 minutes (300_000 ms)
const OTP_RATE_WINDOW_MS = TTLS.OTP_WINDOW_SEC * MS_PER_SEC; // 15 minutes (900_000 ms)
const OTP_MAX_IP_REQ_15M = 10;
const REFRESH_TTL_MS = TTLS.REFRESH_DAYS * MS_PER_DAY; // 30 days
const E164_REGEX = /^\+[1-9]\d{7,14}$/;

// ============================================================================
// Part 1: OtpChallenge State Machine (`10 §2.2`, `10 §2.3.2`, `00 §14`)
// ============================================================================

export type OtpMachineState =
  | 'OTP_ACTIVE'
  | 'OTP_CONSUMED'
  | 'OTP_LOCKED'
  | 'OTP_EXPIRED'
  | 'OTP_SUPERSEDED';

export type OtpPurpose = 'LOGIN' | 'VERIFY_PHONE' | 'VERIFY_EMAIL' | 'DELETE_ACCOUNT';

export interface OtpChallengeSnapshot {
  readonly id: string;
  readonly phoneE164: string;
  readonly purpose: OtpPurpose;
  /** HMAC-SHA256 hex digest of the 6-digit OTP (`00 D-20`). */
  readonly codeHash: string;
  readonly status: OtpMachineState;
  readonly attempts: number;
  readonly maxAttempts: number;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
  readonly supersededAt: Date | null;
}

export type OtpSideEffect =
  | {
      readonly kind: 'SUPERSEDE_PRIOR_CHALLENGES';
      readonly phoneE164: string;
      readonly purpose: OtpPurpose;
      readonly supersededChallengeIds: readonly string[];
    }
  | {
      readonly kind: 'DISPATCH_OTP';
      readonly challengeId: string;
      readonly phoneE164: string;
      readonly expiresAt: string;
    }
  | {
      readonly kind: 'PERSIST_OTP_ATTEMPT';
      readonly challengeId: string;
      readonly attempts: number;
      readonly status: OtpMachineState;
    };

export interface OtpRateGuardInput {
  /** Timestamps of OTP requests for the same E.164 phone (any horizon; filtered to 15m window). */
  readonly phoneRequestTimestamps: readonly Date[];
  /** Optional timestamps of OTP requests from the same caller IP. */
  readonly ipRequestTimestamps?: readonly Date[];
  readonly maxPhoneRequestsInWindow?: number;
  readonly maxIpRequestsInWindow?: number;
  readonly windowMs?: number;
}

export interface IssueOtpChallengeInput {
  readonly id: string;
  readonly phoneE164: string;
  readonly purpose?: OtpPurpose;
  readonly codeHash: string;
  readonly priorChallenges?: readonly OtpChallengeSnapshot[];
  readonly phoneRequestTimestamps?: readonly Date[];
  readonly ipRequestTimestamps?: readonly Date[];
  readonly maxAttempts?: number;
  readonly ttlMs?: number;
}

export type OtpCommand =
  | {
      readonly type: 'VERIFY';
      readonly presentedCodeHash: string;
    }
  | {
      readonly type: 'SUPERSEDE';
    }
  | {
      readonly type: 'EXPIRE';
    };

export function toContractOtpStatus(state: OtpMachineState): OtpChallengeStatus {
  switch (state) {
    case 'OTP_ACTIVE':
      return 'ACTIVE';
    case 'OTP_CONSUMED':
      return 'CONSUMED';
    case 'OTP_LOCKED':
      return 'LOCKED';
    case 'OTP_EXPIRED':
      return 'EXPIRED';
    case 'OTP_SUPERSEDED':
      return 'SUPERSEDED';
  }
}

export function fromContractOtpStatus(status: OtpChallengeStatus): OtpMachineState {
  switch (status) {
    case 'ACTIVE':
      return 'OTP_ACTIVE';
    case 'CONSUMED':
      return 'OTP_CONSUMED';
    case 'LOCKED':
      return 'OTP_LOCKED';
    case 'EXPIRED':
      return 'OTP_EXPIRED';
    case 'SUPERSEDED':
      return 'OTP_SUPERSEDED';
  }
}

/**
 * Pure derivation of `OtpMachineState` from persisted DB fields (`10 §2.1`).
 */
export function deriveOtpChallengeState(
  row: {
    readonly consumedAt: Date | null;
    readonly supersededAt?: Date | null;
    readonly attempts: number;
    readonly maxAttempts: number;
    readonly expiresAt: Date;
  },
  now: Date,
): OtpMachineState {
  assertValidClock(now);
  if (row.consumedAt !== null) {
    return 'OTP_CONSUMED';
  }
  if (row.supersededAt !== undefined && row.supersededAt !== null) {
    return 'OTP_SUPERSEDED';
  }
  if (row.attempts >= row.maxAttempts) {
    return 'OTP_LOCKED';
  }
  if (now.getTime() >= row.expiresAt.getTime()) {
    return 'OTP_EXPIRED';
  }
  return 'OTP_ACTIVE';
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Enforces the `3 requests / 15m` per-E.164 phone rate cap (`00 §14`, `10 §2.3.2`)
 * and optional `10 requests / 15m` per-IP cap.
 */
export function assertOtpRequestRateAllowed(
  input: OtpRateGuardInput,
  ctx: MachineContext,
): void {
  assertValidClock(ctx.now);
  const windowMs = input.windowMs ?? OTP_RATE_WINDOW_MS;
  const maxPhone = input.maxPhoneRequestsInWindow ?? TTLS.OTP_MAX_REQ_15M;
  const maxIp = input.maxIpRequestsInWindow ?? OTP_MAX_IP_REQ_15M;
  const windowStartMs = ctx.now.getTime() - windowMs;

  const recentPhoneCount = input.phoneRequestTimestamps.filter((ts) => {
    const ms = ts.getTime();
    return ms > windowStartMs && ms <= ctx.now.getTime();
  }).length;

  if (recentPhoneCount >= maxPhone) {
    throw DomainError.otpTooManyAttempts(
      `Maximum ${maxPhone} OTP requests per 15 minutes exceeded for this phone number`,
    );
  }

  if (input.ipRequestTimestamps !== undefined) {
    const recentIpCount = input.ipRequestTimestamps.filter((ts) => {
      const ms = ts.getTime();
      return ms > windowStartMs && ms <= ctx.now.getTime();
    }).length;

    if (recentIpCount >= maxIp) {
      throw DomainError.rateLimited(
        `Maximum ${maxIp} OTP requests per 15 minutes exceeded from this IP address`,
      );
    }
  }
}

export interface IssuedOtpBatchState {
  readonly challenge: OtpChallengeSnapshot;
  readonly supersededChallenges: readonly OtpChallengeSnapshot[];
}

/**
 * Issues a new `OTP_ACTIVE` challenge (5m TTL, max 5 attempts), superseding any prior
 * active challenges for `(phoneE164, purpose)` after validating the 3/15m rate guard.
 */
export function issueOtpChallenge(
  input: IssueOtpChallengeInput,
  ctx: MachineContext,
): TransitionResult<IssuedOtpBatchState, OtpSideEffect> {
  assertValidClock(ctx.now);

  if (!E164_REGEX.test(input.phoneE164)) {
    throw DomainError.validation('Invalid E.164 phone number format', [
      { field: 'phoneE164', issue: 'invalid_format', message: 'Expected valid E.164 phone number' },
    ]);
  }
  if (input.codeHash.trim().length < 32) {
    throw DomainError.validation('codeHash must be a non-empty HMAC-SHA256 digest', [
      { field: 'codeHash', issue: 'invalid_hash', message: 'OTP codeHash must be at least 32 chars' },
    ]);
  }

  const purpose: OtpPurpose = input.purpose ?? 'LOGIN';
  const priorForPhone = (input.priorChallenges ?? []).filter(
    (c) => c.phoneE164 === input.phoneE164,
  );
  const derivedPhoneTimestamps =
    input.phoneRequestTimestamps ?? priorForPhone.map((c) => c.createdAt);

  assertOtpRequestRateAllowed(
    {
      phoneRequestTimestamps: derivedPhoneTimestamps,
      ...(input.ipRequestTimestamps !== undefined
        ? { ipRequestTimestamps: input.ipRequestTimestamps }
        : {}),
    },
    ctx,
  );

  const supersededChallenges: OtpChallengeSnapshot[] = [];
  for (const prior of priorForPhone) {
    if (prior.purpose === purpose && prior.status === 'OTP_ACTIVE') {
      supersededChallenges.push(
        Object.freeze({
          ...prior,
          status: 'OTP_SUPERSEDED',
          supersededAt: ctx.now,
          expiresAt: ctx.now,
        }),
      );
    }
  }

  const ttlMs = input.ttlMs ?? OTP_TTL_MS;
  const maxAttempts = input.maxAttempts ?? TTLS.OTP_MAX_ATTEMPTS;
  const expiresAt = new Date(ctx.now.getTime() + ttlMs);

  const challenge: OtpChallengeSnapshot = Object.freeze({
    id: input.id,
    phoneE164: input.phoneE164,
    purpose,
    codeHash: input.codeHash,
    status: 'OTP_ACTIVE',
    attempts: 0,
    maxAttempts,
    createdAt: ctx.now,
    expiresAt,
    consumedAt: null,
    supersededAt: null,
  });

  const effects: OtpSideEffect[] = [];
  if (supersededChallenges.length > 0) {
    effects.push({
      kind: 'SUPERSEDE_PRIOR_CHALLENGES',
      phoneE164: input.phoneE164,
      purpose,
      supersededChallengeIds: supersededChallenges.map((c) => c.id),
    });
  }
  effects.push({
    kind: 'DISPATCH_OTP',
    challengeId: challenge.id,
    phoneE164: challenge.phoneE164,
    expiresAt: expiresAt.toISOString(),
  });

  const event = createDomainEvent(
    'OtpRequested',
    {
      challengeId: challenge.id,
      purpose,
      expiresAt: expiresAt.toISOString(),
    },
    {
      now: ctx.now,
      aggregateType: 'OtpChallenge',
      aggregateId: challenge.id,
      ...(ctx.actorId !== undefined ? { actorId: ctx.actorId } : {}),
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: {
      challenge,
      supersededChallenges: Object.freeze(supersededChallenges),
    },
    events: [event],
    effects,
  });
}

/**
 * Pure state machine transitioning an `OtpChallengeSnapshot`:
 * - `OTP_ACTIVE -> OTP_CONSUMED` on constant-time HMAC match within 5m TTL & < 5 attempts
 * - `OTP_ACTIVE -> OTP_ACTIVE` (attempts 1..4) with `rejection: OTP_INVALID`
 * - `OTP_ACTIVE -> OTP_LOCKED` (on 5th failed attempt) with `rejection: OTP_TOO_MANY_ATTEMPTS`
 * - `OTP_ACTIVE -> OTP_EXPIRED` (when `now >= expiresAt`) with `rejection: OTP_EXPIRED`
 * - `OTP_ACTIVE -> OTP_SUPERSEDED` (when newer OTP requested for same phone+purpose)
 */
export function transitionOtpChallenge(
  challenge: OtpChallengeSnapshot,
  command: OtpCommand,
  ctx: MachineContext,
): TransitionResult<OtpChallengeSnapshot, OtpSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'SUPERSEDE': {
      if (challenge.status !== 'OTP_ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot supersede OTP challenge in status ${challenge.status}`,
        );
      }

      const nextState: OtpChallengeSnapshot = {
        ...challenge,
        status: 'OTP_SUPERSEDED',
        supersededAt: ctx.now,
        expiresAt: ctx.now,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'EXPIRE': {
      if (challenge.status !== 'OTP_ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot expire OTP challenge in status ${challenge.status}`,
        );
      }
      if (ctx.now.getTime() < challenge.expiresAt.getTime()) {
        throw DomainError.invalidTransition('OTP challenge has not reached expiresAt yet');
      }

      const nextState: OtpChallengeSnapshot = {
        ...challenge,
        status: 'OTP_EXPIRED',
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'VERIFY': {
      if (challenge.status === 'OTP_LOCKED' || challenge.attempts >= challenge.maxAttempts) {
        throw DomainError.otpTooManyAttempts('OTP challenge is locked due to 5 failed attempts');
      }
      if (challenge.status === 'OTP_EXPIRED') {
        throw DomainError.otpExpired('OTP challenge has expired');
      }
      if (challenge.status === 'OTP_CONSUMED' || challenge.status === 'OTP_SUPERSEDED') {
        throw DomainError.otpInvalid(`OTP challenge is already ${challenge.status}`);
      }

      // Active challenge past 5m TTL transitions cleanly to OTP_EXPIRED
      if (ctx.now.getTime() >= challenge.expiresAt.getTime()) {
        const expiredState: OtpChallengeSnapshot = {
          ...challenge,
          status: 'OTP_EXPIRED',
        };
        return createTransitionResult({
          state: expiredState,
          events: [],
          effects: [
            {
              kind: 'PERSIST_OTP_ATTEMPT',
              challengeId: challenge.id,
              attempts: challenge.attempts,
              status: 'OTP_EXPIRED',
            },
          ],
          rejection: DomainError.otpExpired('OTP code has expired'),
        });
      }

      const nextAttempts = challenge.attempts + 1;
      const matches = timingSafeStringEqual(command.presentedCodeHash, challenge.codeHash);

      if (matches) {
        const consumedState: OtpChallengeSnapshot = {
          ...challenge,
          status: 'OTP_CONSUMED',
          attempts: nextAttempts,
          consumedAt: ctx.now,
        };

        const event = createDomainEvent(
          'OtpVerified',
          {
            challengeId: challenge.id,
            purpose: challenge.purpose,
            attemptsUsed: nextAttempts,
          },
          {
            now: ctx.now,
            aggregateType: 'OtpChallenge',
            aggregateId: challenge.id,
            ...(ctx.actorId !== undefined ? { actorId: ctx.actorId } : {}),
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );

        return createTransitionResult({
          state: consumedState,
          events: [event],
          effects: [
            {
              kind: 'PERSIST_OTP_ATTEMPT',
              challengeId: challenge.id,
              attempts: nextAttempts,
              status: 'OTP_CONSUMED',
            },
          ],
        });
      }

      const reachedLockThreshold = nextAttempts >= challenge.maxAttempts;
      const nextStatus: OtpMachineState = reachedLockThreshold ? 'OTP_LOCKED' : 'OTP_ACTIVE';
      const failedState: OtpChallengeSnapshot = {
        ...challenge,
        status: nextStatus,
        attempts: nextAttempts,
      };

      const rejection = reachedLockThreshold
        ? DomainError.otpTooManyAttempts('OTP challenge locked after 5 failed attempts')
        : DomainError.otpInvalid('Incorrect OTP code');

      return createTransitionResult({
        state: failedState,
        events: [],
        effects: [
          {
            kind: 'PERSIST_OTP_ATTEMPT',
            challengeId: challenge.id,
            attempts: nextAttempts,
            status: nextStatus,
          },
        ],
        rejection,
      });
    }
  }
}

// ============================================================================
// Part 2: RefreshTokenFamily State Machine (`00 D-20`, `10 §2.2`, `10 §2.3.1`)
// ============================================================================

export type RefreshRevokeReason =
  | 'ROTATED'
  | 'LOGOUT'
  | 'LOGOUT_ALL'
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_DELETED'
  | 'REUSE_DETECTED';

export interface RefreshTokenRecord {
  readonly id: string;
  readonly familyId: string;
  readonly userId: string;
  /** `SHA-256(opaqueToken + JWT_REFRESH_PEPPER)` hex digest (`00 D-20`). */
  readonly tokenHash: string;
  readonly deviceId: string | null;
  readonly state: RefreshTokenState;
  readonly issuedAt: Date;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly replacedById: string | null;
  readonly revokeReason: RefreshRevokeReason | null;
}

export interface RefreshTokenFamilySnapshot {
  readonly familyId: string;
  readonly userId: string;
  readonly deviceId: string | null;
  readonly status: RefreshTokenState;
  readonly tokens: readonly RefreshTokenRecord[];
}

export type AuthSessionSideEffect =
  | {
      readonly kind: 'ISSUE_ACCESS_JWT';
      readonly userId: string;
      readonly familyId: string;
      readonly ttlSec: number;
    }
  | {
      readonly kind: 'REVOKE_TOKEN_FAMILY';
      readonly familyId: string;
      readonly userId: string;
      readonly reason: RefreshRevokeReason;
    }
  | {
      readonly kind: 'REVOKE_ALL_USER_SESSIONS';
      readonly userId: string;
      readonly reason: 'LOGOUT_ALL' | 'ACCOUNT_SUSPENDED' | 'ACCOUNT_DELETED';
    }
  | {
      readonly kind: 'INVALIDATE_SESSION_CACHE';
      readonly familyId: string;
      readonly userId: string;
    }
  | {
      readonly kind: 'DISCONNECT_FAMILY_SOCKETS';
      readonly familyId: string;
      readonly userId: string;
    }
  | {
      readonly kind: 'SEND_SAFETY_ALERT';
      readonly userId: string;
      readonly familyId: string;
    };

export interface IssueRefreshTokenFamilyInput {
  readonly familyId: string;
  readonly tokenId: string;
  readonly tokenHash: string;
  readonly userId: string;
  readonly userStatus: UserStatus;
  readonly deviceId?: string | null;
  readonly ttlMs?: number;
}

export type RefreshFamilyCommand =
  | {
      readonly type: 'ROTATE';
      readonly presentedTokenHash: string;
      readonly nextTokenId: string;
      readonly nextTokenHash: string;
      readonly userStatus: UserStatus;
      readonly ttlMs?: number;
    }
  | {
      readonly type: 'REVOKE';
      readonly reason: 'LOGOUT' | 'LOGOUT_ALL' | 'ACCOUNT_SUSPENDED' | 'ACCOUNT_DELETED';
    }
  | {
      readonly type: 'EXPIRE';
    };

/**
 * Pure derivation of `RefreshTokenState` from persisted DB fields (`10 §2.1`).
 */
export function deriveRefreshTokenState(
  row: {
    readonly revokedAt: Date | null;
    readonly replacedById: string | null;
    readonly revokeReason: RefreshRevokeReason | null;
    readonly expiresAt: Date;
  },
  now: Date,
): RefreshTokenState {
  assertValidClock(now);
  if (row.revokeReason === 'REUSE_DETECTED') {
    return 'REUSE_COMPROMISED';
  }
  if (row.revokedAt !== null && (row.revokeReason === 'ROTATED' || row.replacedById !== null)) {
    return 'ROTATED';
  }
  if (row.revokedAt !== null) {
    return 'REVOKED';
  }
  if (now.getTime() >= row.expiresAt.getTime()) {
    return 'EXPIRED';
  }
  return 'ACTIVE';
}

/**
 * Issues a new 30-day `RefreshTokenFamily` on login (`10 §2.3.1`).
 */
export function issueRefreshTokenFamily(
  input: IssueRefreshTokenFamilyInput,
  ctx: MachineContext,
): TransitionResult<RefreshTokenFamilySnapshot, AuthSessionSideEffect> {
  assertValidClock(ctx.now);

  if (input.userStatus !== 'ACTIVE') {
    throw DomainError.forbidden(`Cannot start session for user in status ${input.userStatus}`);
  }
  if (input.familyId.trim().length === 0 || input.tokenId.trim().length === 0) {
    throw DomainError.validation('familyId and tokenId are required');
  }
  if (input.tokenHash.trim().length < 32) {
    throw DomainError.validation('tokenHash must be a valid SHA-256 hex digest');
  }

  const ttlMs = input.ttlMs ?? REFRESH_TTL_MS;
  const expiresAt = new Date(ctx.now.getTime() + ttlMs);
  const deviceId = input.deviceId ?? null;

  const token: RefreshTokenRecord = Object.freeze({
    id: input.tokenId,
    familyId: input.familyId,
    userId: input.userId,
    tokenHash: input.tokenHash,
    deviceId,
    state: 'ACTIVE',
    issuedAt: ctx.now,
    expiresAt,
    revokedAt: null,
    replacedById: null,
    revokeReason: null,
  });

  const family: RefreshTokenFamilySnapshot = {
    familyId: input.familyId,
    userId: input.userId,
    deviceId,
    status: 'ACTIVE',
    tokens: Object.freeze([token]),
  };

  const event = createDomainEvent(
    'SessionStarted',
    {
      familyId: input.familyId,
      tokenId: input.tokenId,
      userId: input.userId,
      deviceId,
      expiresAt: expiresAt.toISOString(),
    },
    {
      now: ctx.now,
      aggregateType: 'RefreshTokenFamily',
      aggregateId: input.familyId,
      actorId: input.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: family,
    events: [event],
    effects: [
      {
        kind: 'ISSUE_ACCESS_JWT',
        userId: input.userId,
        familyId: input.familyId,
        ttlSec: TTLS.JWT_ACCESS_SEC,
      },
    ],
  });
}

/**
 * Pure state machine for `RefreshTokenFamily` (`10 §2.2`, `10 §2.3.1`):
 * - `ACTIVE -> ROTATED` (old token) + new `ACTIVE` token in same `familyId`
 * - Presenting an already-`ROTATED` (or `REVOKED` / `REUSE_COMPROMISED`) token
 *   triggers **`REUSE_COMPROMISED`** across the **entire `familyId`**, revoking
 *   every active descendant token and emitting `TokenReuseDetected` + `SAFETY_ALERT`!
 * - `ACTIVE -> REVOKED` on logout, suspension, or DPDP account deletion
 * - `ACTIVE -> EXPIRED` when `expiresAt <= now`
 */
export function transitionRefreshTokenFamily(
  family: RefreshTokenFamilySnapshot,
  command: RefreshFamilyCommand,
  ctx: MachineContext,
): TransitionResult<RefreshTokenFamilySnapshot, AuthSessionSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'ROTATE': {
      if (command.nextTokenId.trim().length === 0 || command.nextTokenHash.trim().length < 32) {
        throw DomainError.validation('nextTokenId and nextTokenHash (SHA-256) are required');
      }

      const presented = family.tokens.find((t) =>
        timingSafeStringEqual(t.tokenHash, command.presentedTokenHash),
      );

      if (!presented) {
        throw DomainError.unauthorized('Invalid or unknown refresh token');
      }

      if (family.tokens.some((t) => t.id === command.nextTokenId)) {
        throw DomainError.conflict('nextTokenId already exists in refresh token family');
      }

      // 1. Replay / theft detection BEFORE user status or expiry checks:
      //    Presenting an already-ROTATED (or REVOKED / REUSE_COMPROMISED) token compromises
      //    the entire familyId (`00 D-20`, `10 §2.2`, `10 §2.3.1`).
      if (
        presented.state === 'ROTATED' ||
        presented.state === 'REUSE_COMPROMISED' ||
        presented.state === 'REVOKED'
      ) {
        let newlyRevokedOrCompromised = 0;
        const compromisedTokens = family.tokens.map((t) => {
          if (t.state !== 'REUSE_COMPROMISED') {
            newlyRevokedOrCompromised += 1;
          }
          return Object.freeze({
            ...t,
            state: 'REUSE_COMPROMISED' as const,
            revokedAt: t.revokedAt ?? ctx.now,
            revokeReason: 'REUSE_DETECTED' as const,
          });
        });

        const compromisedFamily: RefreshTokenFamilySnapshot = {
          ...family,
          status: 'REUSE_COMPROMISED',
          tokens: Object.freeze(compromisedTokens),
        };

        const reuseEvent = createDomainEvent(
          'TokenReuseDetected',
          {
            familyId: family.familyId,
            userId: family.userId,
            replayedTokenId: presented.id,
            revokedCount: newlyRevokedOrCompromised,
          },
          {
            now: ctx.now,
            aggregateType: 'RefreshTokenFamily',
            aggregateId: family.familyId,
            actorId: family.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );

        return createTransitionResult({
          state: compromisedFamily,
          events: [reuseEvent],
          effects: [
            {
              kind: 'REVOKE_TOKEN_FAMILY',
              familyId: family.familyId,
              userId: family.userId,
              reason: 'REUSE_DETECTED',
            },
            {
              kind: 'INVALIDATE_SESSION_CACHE',
              familyId: family.familyId,
              userId: family.userId,
            },
            {
              kind: 'DISCONNECT_FAMILY_SOCKETS',
              familyId: family.familyId,
              userId: family.userId,
            },
            {
              kind: 'SEND_SAFETY_ALERT',
              userId: family.userId,
              familyId: family.familyId,
            },
          ],
          rejection: DomainError.unauthorized(
            'Refresh token reuse detected; entire session family has been revoked',
          ),
        });
      }

      // 2. Expiry check (`expiresAt <= now` -> EXPIRED + 401 TOKEN_EXPIRED)
      if (
        presented.state === 'EXPIRED' ||
        presented.expiresAt.getTime() <= ctx.now.getTime()
      ) {
        const updatedTokens = family.tokens.map((t) =>
          t.id === presented.id
            ? Object.freeze({ ...t, state: 'EXPIRED' as const })
            : t,
        );
        const hasOtherActive = updatedTokens.some(
          (t) => t.state === 'ACTIVE' && t.expiresAt.getTime() > ctx.now.getTime(),
        );

        const expiredFamily: RefreshTokenFamilySnapshot = {
          ...family,
          status: hasOtherActive ? family.status : 'EXPIRED',
          tokens: Object.freeze(updatedTokens),
        };

        return createTransitionResult({
          state: expiredFamily,
          events: [],
          effects: [],
          rejection: DomainError.tokenExpired('Refresh token has expired'),
        });
      }

      // 3. Account status check (`user.status === 'ACTIVE'` required per `10 §2.3.1`)
      if (command.userStatus !== 'ACTIVE') {
        throw DomainError.forbidden(
          `Cannot rotate refresh token for user in status ${command.userStatus}`,
        );
      }

      // 4. Legitimate single-use rotation (`ACTIVE -> ROTATED` + new `ACTIVE` token)
      const ttlMs = command.ttlMs ?? REFRESH_TTL_MS;
      const nextExpiresAt = new Date(ctx.now.getTime() + ttlMs);

      const newToken: RefreshTokenRecord = Object.freeze({
        id: command.nextTokenId,
        familyId: family.familyId,
        userId: family.userId,
        tokenHash: command.nextTokenHash,
        deviceId: family.deviceId,
        state: 'ACTIVE',
        issuedAt: ctx.now,
        expiresAt: nextExpiresAt,
        revokedAt: null,
        replacedById: null,
        revokeReason: null,
      });

      const rotatedTokens = [
        ...family.tokens.map((t) =>
          t.id === presented.id
            ? Object.freeze({
                ...t,
                state: 'ROTATED' as const,
                revokedAt: ctx.now,
                replacedById: command.nextTokenId,
                revokeReason: 'ROTATED' as const,
              })
            : t,
        ),
        newToken,
      ];

      const nextFamily: RefreshTokenFamilySnapshot = {
        ...family,
        status: 'ACTIVE',
        tokens: Object.freeze(rotatedTokens),
      };

      const rotatedEvent = createDomainEvent(
        'RefreshTokenRotated',
        {
          familyId: family.familyId,
          previousTokenId: presented.id,
          nextTokenId: command.nextTokenId,
          userId: family.userId,
          expiresAt: nextExpiresAt.toISOString(),
        },
        {
          now: ctx.now,
          aggregateType: 'RefreshTokenFamily',
          aggregateId: family.familyId,
          actorId: family.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextFamily,
        events: [rotatedEvent],
        effects: [
          {
            kind: 'ISSUE_ACCESS_JWT',
            userId: family.userId,
            familyId: family.familyId,
            ttlSec: TTLS.JWT_ACCESS_SEC,
          },
        ],
      });
    }

    case 'REVOKE': {
      if (family.status === 'REUSE_COMPROMISED') {
        return createTransitionResult({
          state: family,
          events: [],
          effects: [],
        });
      }

      const revokedTokens = family.tokens.map((t) =>
        t.state === 'ACTIVE'
          ? Object.freeze({
              ...t,
              state: 'REVOKED' as const,
              revokedAt: ctx.now,
              revokeReason: command.reason,
            })
          : t,
      );

      const nextFamily: RefreshTokenFamilySnapshot = {
        ...family,
        status: 'REVOKED',
        tokens: Object.freeze(revokedTokens),
      };

      const events: DomainEvent[] = [];
      const effects: AuthSessionSideEffect[] = [
        {
          kind: 'INVALIDATE_SESSION_CACHE',
          familyId: family.familyId,
          userId: family.userId,
        },
        {
          kind: 'DISCONNECT_FAMILY_SOCKETS',
          familyId: family.familyId,
          userId: family.userId,
        },
      ];

      if (command.reason === 'LOGOUT') {
        events.push(
          createDomainEvent(
            'SessionRevoked',
            {
              familyId: family.familyId,
              userId: family.userId,
              reason: 'LOGOUT',
            },
            {
              now: ctx.now,
              aggregateType: 'RefreshTokenFamily',
              aggregateId: family.familyId,
              actorId: ctx.actorId ?? family.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
        effects.unshift({
          kind: 'REVOKE_TOKEN_FAMILY',
          familyId: family.familyId,
          userId: family.userId,
          reason: 'LOGOUT',
        });
      } else {
        events.push(
          createDomainEvent(
            'AllSessionsRevoked',
            {
              userId: family.userId,
              familyId: family.familyId,
              reason: command.reason,
            },
            {
              now: ctx.now,
              aggregateType: 'RefreshTokenFamily',
              aggregateId: family.familyId,
              ...(ctx.actorId !== undefined ? { actorId: ctx.actorId } : {}),
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
        effects.unshift({
          kind: 'REVOKE_ALL_USER_SESSIONS',
          userId: family.userId,
          reason: command.reason,
        });
      }

      return createTransitionResult({
        state: nextFamily,
        events,
        effects,
      });
    }

    case 'EXPIRE': {
      const updatedTokens = family.tokens.map((t) =>
        t.state === 'ACTIVE' && t.expiresAt.getTime() <= ctx.now.getTime()
          ? Object.freeze({ ...t, state: 'EXPIRED' as const })
          : t,
      );

      const hasRemainingActive = updatedTokens.some((t) => t.state === 'ACTIVE');
      const nextStatus: RefreshTokenState =
        family.status === 'ACTIVE' && !hasRemainingActive ? 'EXPIRED' : family.status;

      return createTransitionResult({
        state: {
          ...family,
          status: nextStatus,
          tokens: Object.freeze(updatedTokens),
        },
        events: [],
        effects: [],
      });
    }
  }
}
