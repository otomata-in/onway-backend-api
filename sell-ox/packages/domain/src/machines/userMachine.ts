import { ACTIVE_LISTING_LIMITS, NEW_ACCOUNT_LIMITS } from '@sellox/config';
import type {
  AuthProvider,
  ErrorCode,
  ModerationActionType,
  NotificationType,
  QuotaTier,
  UserRole,
  UserStatus,
  VerificationType,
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

const MS_PER_DAY = 86_400_000;
const DEFAULT_INITIAL_TRUST_SCORE = 50;
const EMAIL_VERIFIED_TRUST_BONUS = 5;
const GOVT_ID_VERIFIED_TRUST_BONUS = 20;
const DELETED_DISPLAY_NAME = 'Deleted User';

export type VerificationTier =
  | 'UNVERIFIED_PHONE'
  | 'PHONE_VERIFIED'
  | 'EMAIL_VERIFIED'
  | 'ID_VERIFIED'
  | 'DEALER_VERIFIED';

export interface UserSnapshot {
  readonly id: string;
  readonly status: UserStatus;
  readonly role: UserRole;
  readonly quotaTier: QuotaTier;
  readonly phoneE164: string | null;
  readonly email: string | null;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
  readonly govtIdVerified: boolean;
  readonly dealerVerified: boolean;
  readonly isDealer: boolean;
  readonly trustScore: number;
  /**
   * When `status === 'SUSPENDED'`:
   * - finite `Date` => Tier-3 temporary suspension (`10 §1.1`, `01 §12.3`)
   * - `null`        => Tier-4 permanent ban (`10 §1.1`)
   */
  readonly suspendedUntil: Date | null;
  readonly suspendedReason: string | null;
  readonly deletedAt: Date | null;
  readonly createdAt: Date;
  readonly version: number;
}

export type UserSideEffect =
  | { readonly kind: 'REVOKE_ALL_SESSIONS'; readonly userId: string; readonly reason: 'ACCOUNT_SUSPENDED' | 'ACCOUNT_DELETED' }
  | { readonly kind: 'REVOKE_ALL_API_TOKENS'; readonly userId: string }
  | { readonly kind: 'REMOVE_ACTIVE_LISTINGS'; readonly userId: string }
  | { readonly kind: 'REMOVE_NON_SOLD_LISTINGS'; readonly userId: string }
  | { readonly kind: 'BLOCK_OPEN_CONVERSATIONS'; readonly userId: string }
  | { readonly kind: 'REJECT_PENDING_AGENT_ACTIONS'; readonly userId: string }
  | { readonly kind: 'SCRUB_USER_IDENTITIES'; readonly userId: string }
  | { readonly kind: 'RETAIN_BANNED_IDENTITY_HASH'; readonly userId: string }
  | { readonly kind: 'ENQUEUE_MEDIA_PURGE'; readonly userId: string }
  | { readonly kind: 'DISCONNECT_USER_SOCKETS'; readonly userId: string }
  | {
      readonly kind: 'RECORD_MODERATION_ACTION';
      readonly targetUserId: string;
      readonly moderatorId: string;
      readonly actionType: Extract<ModerationActionType, 'SUSPEND_USER' | 'UNSUSPEND_USER'>;
      readonly reason: string;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<NotificationType, 'SAFETY_ALERT' | 'SYSTEM'>;
    };

export interface CreateUserAccountInput {
  readonly id: string;
  readonly provider: AuthProvider;
  readonly displayName: string;
  readonly phoneE164?: string | null;
  readonly email?: string | null;
  readonly avatarUrl?: string | null;
  readonly phoneVerified?: boolean;
  readonly emailVerified?: boolean;
  readonly role?: UserRole;
  readonly quotaTier?: QuotaTier;
  readonly isBannedIdentity?: boolean;
}

export type UserCommand =
  | {
      readonly type: 'SUSPEND';
      /** Finite positive integer days (Tier 3 temporary) or `null` (Tier 4 permanent ban). */
      readonly durationDays: number | null;
      readonly reason: string;
    }
  | {
      readonly type: 'UNSUSPEND';
      readonly reason?: string;
    }
  | {
      readonly type: 'DELETE_ACCOUNT';
      readonly confirmText: string;
      readonly hasActiveReservedDeal?: boolean;
      readonly hasUnresolvedFraudHold?: boolean;
      readonly retainBannedIdentityHash?: boolean;
    }
  | {
      readonly type: 'RECORD_VERIFICATION';
      readonly verificationType: VerificationType;
    }
  | {
      readonly type: 'SET_QUOTA_TIER';
      readonly quotaTier: QuotaTier;
    };

export interface PrivilegeCheckResult {
  readonly allowed: boolean;
  readonly reasonCode?: ErrorCode;
  readonly reason?: string;
}

export interface CanPublishListingOptions {
  readonly now?: Date;
  readonly activeListingsCount?: number;
  readonly publishesInLast24h?: number;
}

export interface CanInitiateChatOptions {
  readonly now?: Date;
  readonly newChatsStartedToday?: number;
}

export interface EffectiveQuotaOptions {
  readonly now?: Date;
  readonly enforceFirst24hCap?: boolean;
}

/**
 * Returns `true` when the user is under a Tier-4 permanent ban
 * (`status === 'SUSPENDED'` and `suspendedUntil === null` per `10 §1.1`).
 */
export function isPermanentBan(
  user: Pick<UserSnapshot, 'status' | 'suspendedUntil'>,
): boolean {
  return user.status === 'SUSPENDED' && user.suspendedUntil === null;
}

/**
 * Returns `true` when a Tier-3 temporary suspension has passed `suspendedUntil <= now`.
 */
export function isTemporarySuspensionExpired(
  user: Pick<UserSnapshot, 'status' | 'suspendedUntil'>,
  now: Date,
): boolean {
  assertValidClock(now);
  return (
    user.status === 'SUSPENDED' &&
    user.suspendedUntil !== null &&
    user.suspendedUntil.getTime() <= now.getTime()
  );
}

/**
 * Computes highest unlocked verification tier (`10 §1.4`).
 */
export function getVerificationTier(
  user: Pick<
    UserSnapshot,
    'phoneVerified' | 'emailVerified' | 'govtIdVerified' | 'dealerVerified' | 'isDealer'
  >,
): VerificationTier {
  if (!user.phoneVerified) {
    return 'UNVERIFIED_PHONE';
  }
  if (user.isDealer && user.dealerVerified && user.govtIdVerified) {
    return 'DEALER_VERIFIED';
  }
  if (user.govtIdVerified) {
    return 'ID_VERIFIED';
  }
  if (user.emailVerified) {
    return 'EMAIL_VERIFIED';
  }
  return 'PHONE_VERIFIED';
}

/**
 * Computes effective concurrent active-listing quota (`00 §14`, `10 §1.4`):
 * - `0` when account is not `ACTIVE` or phone is unverified
 * - `200` for `PRO` (or `DEALER_VERIFIED`) accounts
 * - `20` for `FREE` accounts
 * - Optionally clamps to `NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS` (`3`) when
 *   `enforceFirst24hCap` is enabled and account age is `< 24h`.
 */
export function effectiveListingQuota(
  user: Pick<
    UserSnapshot,
    | 'status'
    | 'phoneVerified'
    | 'quotaTier'
    | 'govtIdVerified'
    | 'dealerVerified'
    | 'isDealer'
    | 'createdAt'
  >,
  options?: EffectiveQuotaOptions,
): number {
  if (user.status !== 'ACTIVE' || !user.phoneVerified) {
    return 0;
  }

  const isDealerVerified = Boolean(user.isDealer && user.dealerVerified && user.govtIdVerified);
  const baseLimit =
    user.quotaTier === 'PRO' || isDealerVerified
      ? ACTIVE_LISTING_LIMITS.PRO
      : ACTIVE_LISTING_LIMITS.FREE;

  if (options?.enforceFirst24hCap && options.now !== undefined) {
    assertValidClock(options.now);
    const ageMs = options.now.getTime() - user.createdAt.getTime();
    if (ageMs < MS_PER_DAY) {
      return Math.min(baseLimit, NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS);
    }
  }

  return baseLimit;
}

/**
 * Pure privilege & velocity check for listing publication (`10 §1.4`, `00 §14`).
 */
export function canPublishListing(
  user: Pick<
    UserSnapshot,
    | 'status'
    | 'phoneVerified'
    | 'quotaTier'
    | 'govtIdVerified'
    | 'dealerVerified'
    | 'isDealer'
    | 'createdAt'
  >,
  options?: CanPublishListingOptions,
): PrivilegeCheckResult {
  if (user.status !== 'ACTIVE') {
    return {
      allowed: false,
      reasonCode: 'FORBIDDEN',
      reason: `Account in status ${user.status} cannot publish listings`,
    };
  }

  if (!user.phoneVerified) {
    return {
      allowed: false,
      reasonCode: 'FORBIDDEN',
      reason: 'Phone OTP verification is required before publishing listings',
    };
  }

  const maxActive = effectiveListingQuota(user);
  if (
    options?.activeListingsCount !== undefined &&
    options.activeListingsCount >= maxActive
  ) {
    return {
      allowed: false,
      reasonCode: 'QUOTA_EXCEEDED',
      reason: `Active listing quota (${maxActive}) reached`,
    };
  }

  if (options?.now !== undefined && options.publishesInLast24h !== undefined) {
    assertValidClock(options.now);
    const accountAgeMs = options.now.getTime() - user.createdAt.getTime();
    if (
      accountAgeMs < MS_PER_DAY &&
      options.publishesInLast24h >= NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS
    ) {
      return {
        allowed: false,
        reasonCode: 'QUOTA_EXCEEDED',
        reason: `New accounts (<24h) can publish at most ${NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS} listings in 24 hours`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Pure privilege & velocity check for starting new buyer conversations (`10 §1.4`, `00 §14`).
 */
export function canInitiateChat(
  user: Pick<UserSnapshot, 'status' | 'phoneVerified' | 'createdAt'>,
  options?: CanInitiateChatOptions,
): PrivilegeCheckResult {
  if (user.status !== 'ACTIVE') {
    return {
      allowed: false,
      reasonCode: 'FORBIDDEN',
      reason: `Account in status ${user.status} cannot start conversations`,
    };
  }

  if (!user.phoneVerified) {
    return {
      allowed: false,
      reasonCode: 'FORBIDDEN',
      reason: 'Phone OTP verification is required before starting chats',
    };
  }

  if (options?.now !== undefined && options.newChatsStartedToday !== undefined) {
    assertValidClock(options.now);
    const ageGateMs = NEW_ACCOUNT_LIMITS.NEW_CHAT_AGE_GATE_DAYS * MS_PER_DAY;
    const accountAgeMs = options.now.getTime() - user.createdAt.getTime();
    if (
      accountAgeMs < ageGateMs &&
      options.newChatsStartedToday >= NEW_ACCOUNT_LIMITS.FIRST_7D_NEW_CHATS_PER_DAY
    ) {
      return {
        allowed: false,
        reasonCode: 'QUOTA_EXCEEDED',
        reason: `Accounts younger than ${NEW_ACCOUNT_LIMITS.NEW_CHAT_AGE_GATE_DAYS} days can start at most ${NEW_ACCOUNT_LIMITS.FIRST_7D_NEW_CHATS_PER_DAY} new chats per day`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Pure factory creating an initial `ACTIVE` user account on sign-up (`10 §1.3`).
 */
export function createUserAccount(
  input: CreateUserAccountInput,
  ctx: MachineContext,
): TransitionResult<UserSnapshot, UserSideEffect> {
  assertValidClock(ctx.now);

  if (input.isBannedIdentity) {
    throw DomainError.forbidden('Sign-up blocked due to active identity ban');
  }

  const trimmedName = input.displayName.trim();
  if (trimmedName.length === 0) {
    throw DomainError.validation('Display name must not be empty', [
      { field: 'displayName', issue: 'required', message: 'Display name is required' },
    ]);
  }

  const phoneVerified = input.phoneVerified ?? input.provider === 'PHONE';
  const emailVerified = input.emailVerified ?? input.provider === 'GOOGLE';
  const role: UserRole = input.role ?? 'USER';
  const quotaTier: QuotaTier = input.quotaTier ?? 'FREE';
  const initialTrust = Math.min(
    100,
    DEFAULT_INITIAL_TRUST_SCORE + (emailVerified ? EMAIL_VERIFIED_TRUST_BONUS : 0),
  );

  const snapshot: UserSnapshot = {
    id: input.id,
    status: 'ACTIVE',
    role,
    quotaTier,
    phoneE164: input.phoneE164 ?? null,
    email: input.email ?? null,
    displayName: trimmedName,
    avatarUrl: input.avatarUrl ?? null,
    phoneVerified,
    emailVerified,
    govtIdVerified: false,
    dealerVerified: false,
    isDealer: false,
    trustScore: initialTrust,
    suspendedUntil: null,
    suspendedReason: null,
    deletedAt: null,
    createdAt: ctx.now,
    version: 1,
  };

  const event = createDomainEvent(
    'UserAccountCreated',
    {
      userId: snapshot.id,
      provider: input.provider,
      phoneVerified,
      emailVerified,
      role,
      quotaTier,
    },
    {
      now: ctx.now,
      aggregateType: 'User',
      aggregateId: snapshot.id,
      actorId: snapshot.id,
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
 * Pure state machine transitioning a `UserSnapshot` (`10 §1.2–1.3`).
 */
export function transitionUser(
  user: UserSnapshot,
  command: UserCommand,
  ctx: MachineContext,
): TransitionResult<UserSnapshot, UserSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'SUSPEND': {
      const moderator = assertModeratorOrAdmin(ctx);

      if (moderator.userId === user.id) {
        throw DomainError.forbidden('Moderators and admins cannot suspend their own account');
      }
      if ((user.role === 'MODERATOR' || user.role === 'ADMIN') && moderator.role !== 'ADMIN') {
        throw DomainError.forbidden('Only an ADMIN can suspend a MODERATOR or ADMIN account');
      }
      if (user.status === 'DELETED') {
        throw DomainError.invalidTransition('Cannot suspend a DELETED user account');
      }
      if (isPermanentBan(user) && command.durationDays === null) {
        throw DomainError.invalidTransition('User account is already permanently banned');
      }

      const trimmedReason = command.reason.trim();
      if (trimmedReason.length < 3) {
        throw DomainError.validation('Suspension reason must be at least 3 characters', [
          { field: 'reason', issue: 'too_short', message: 'Provide a clear suspension reason' },
        ]);
      }

      let suspendedUntil: Date | null = null;
      if (command.durationDays !== null) {
        if (
          !Number.isInteger(command.durationDays) ||
          command.durationDays < 1 ||
          command.durationDays > 365
        ) {
          throw DomainError.validation('durationDays must be an integer between 1 and 365 or null', [
            {
              field: 'durationDays',
              issue: 'out_of_range',
              message: 'Temporary suspension duration must be 1..365 days',
            },
          ]);
        }
        suspendedUntil = new Date(ctx.now.getTime() + command.durationDays * MS_PER_DAY);
      }

      const nextState: UserSnapshot = {
        ...user,
        status: 'SUSPENDED',
        suspendedUntil,
        suspendedReason: trimmedReason,
        version: user.version + 1,
      };

      const event: DomainEvent = createDomainEvent(
        'UserSuspended',
        {
          userId: user.id,
          moderatorId: moderator.userId,
          reason: trimmedReason,
          permanent: suspendedUntil === null,
          suspendedUntil: suspendedUntil ? suspendedUntil.toISOString() : null,
        },
        {
          now: ctx.now,
          aggregateType: 'User',
          aggregateId: user.id,
          actorId: moderator.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: UserSideEffect[] = [
        { kind: 'REVOKE_ALL_SESSIONS', userId: user.id, reason: 'ACCOUNT_SUSPENDED' },
        { kind: 'REVOKE_ALL_API_TOKENS', userId: user.id },
        { kind: 'REMOVE_ACTIVE_LISTINGS', userId: user.id },
        { kind: 'DISCONNECT_USER_SOCKETS', userId: user.id },
        {
          kind: 'RECORD_MODERATION_ACTION',
          targetUserId: user.id,
          moderatorId: moderator.userId,
          actionType: 'SUSPEND_USER',
          reason: trimmedReason,
        },
        {
          kind: 'ENQUEUE_NOTIFICATION',
          userId: user.id,
          notificationType: 'SAFETY_ALERT',
        },
      ];

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'UNSUSPEND': {
      if (user.status !== 'SUSPENDED') {
        throw DomainError.invalidTransition(`Cannot unsuspend account in status ${user.status}`);
      }

      const actor = resolveActor(ctx);
      let unsuspendReason: 'MODERATOR_UNSUSPEND' | 'ADMIN_OVERTURN' | 'EXPIRY_SWEEP';
      const effects: UserSideEffect[] = [];

      if (actor.kind === 'SYSTEM_WORKER') {
        if (user.suspendedUntil === null) {
          throw DomainError.forbidden('Permanent Tier-4 bans cannot be lifted by expiry worker');
        }
        if (user.suspendedUntil.getTime() > ctx.now.getTime()) {
          throw DomainError.invalidTransition('Temporary suspension has not expired yet');
        }
        unsuspendReason = 'EXPIRY_SWEEP';
      } else if (user.suspendedUntil === null) {
        const admin = assertAdmin(ctx);
        unsuspendReason = 'ADMIN_OVERTURN';
        effects.push({
          kind: 'RECORD_MODERATION_ACTION',
          targetUserId: user.id,
          moderatorId: admin.userId,
          actionType: 'UNSUSPEND_USER',
          reason: command.reason?.trim() || 'Admin overturned permanent ban',
        });
      } else {
        const moderator = assertModeratorOrAdmin(ctx);
        unsuspendReason = moderator.role === 'ADMIN' ? 'ADMIN_OVERTURN' : 'MODERATOR_UNSUSPEND';
        effects.push({
          kind: 'RECORD_MODERATION_ACTION',
          targetUserId: user.id,
          moderatorId: moderator.userId,
          actionType: 'UNSUSPEND_USER',
          reason: command.reason?.trim() || 'Suspension lifted',
        });
      }

      effects.push({
        kind: 'ENQUEUE_NOTIFICATION',
        userId: user.id,
        notificationType: 'SYSTEM',
      });

      const nextState: UserSnapshot = {
        ...user,
        status: 'ACTIVE',
        suspendedUntil: null,
        suspendedReason: null,
        version: user.version + 1,
      };

      const event = createDomainEvent(
        'UserUnsuspended',
        {
          userId: user.id,
          actorId: actor.userId ?? null,
          reason: unsuspendReason,
        },
        {
          now: ctx.now,
          aggregateType: 'User',
          aggregateId: user.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'DELETE_ACCOUNT': {
      if (user.status === 'DELETED') {
        throw DomainError.invalidTransition('User account is already deleted');
      }

      if (command.confirmText !== 'DELETE') {
        throw DomainError.validation('Account deletion requires confirmText === "DELETE"', [
          {
            field: 'confirmText',
            issue: 'confirmation_mismatch',
            message: 'Must pass exact confirmation string "DELETE"',
          },
        ]);
      }

      const actor = resolveActor(ctx);
      const isAdminActor =
        (actor.role === 'ADMIN' || actor.kind === 'ADMIN') &&
        actor.userId !== undefined &&
        (actor.userStatus ?? 'ACTIVE') === 'ACTIVE';
      const isSelfOwner = actor.userId !== undefined && actor.userId === user.id;

      if (!isSelfOwner && !isAdminActor) {
        throw DomainError.forbidden('Only account owner or ADMIN can erase account');
      }

      if (command.hasActiveReservedDeal) {
        throw DomainError.conflict(
          'Cannot delete account while an active RESERVED deal is open; complete or release the reservation first',
        );
      }

      if ((isPermanentBan(user) || command.hasUnresolvedFraudHold) && !isAdminActor) {
        throw DomainError.forbidden(
          'Account deletion is blocked due to an active fraud or permanent Tier-4 hold',
        );
      }

      const retainBanHash = Boolean(command.retainBannedIdentityHash || isPermanentBan(user));

      const nextState: UserSnapshot = {
        ...user,
        status: 'DELETED',
        phoneE164: null,
        email: null,
        displayName: DELETED_DISPLAY_NAME,
        avatarUrl: null,
        phoneVerified: false,
        emailVerified: false,
        govtIdVerified: false,
        dealerVerified: false,
        isDealer: false,
        suspendedUntil: null,
        suspendedReason: null,
        deletedAt: ctx.now,
        version: user.version + 1,
      };

      const effects: UserSideEffect[] = [
        ...(retainBanHash
          ? [{ kind: 'RETAIN_BANNED_IDENTITY_HASH' as const, userId: user.id }]
          : []),
        { kind: 'SCRUB_USER_IDENTITIES', userId: user.id },
        { kind: 'REVOKE_ALL_SESSIONS', userId: user.id, reason: 'ACCOUNT_DELETED' },
        { kind: 'REVOKE_ALL_API_TOKENS', userId: user.id },
        { kind: 'REJECT_PENDING_AGENT_ACTIONS', userId: user.id },
        { kind: 'REMOVE_NON_SOLD_LISTINGS', userId: user.id },
        { kind: 'BLOCK_OPEN_CONVERSATIONS', userId: user.id },
        { kind: 'DISCONNECT_USER_SOCKETS', userId: user.id },
        { kind: 'ENQUEUE_MEDIA_PURGE', userId: user.id },
      ];

      const event = createDomainEvent(
        'UserAccountDeleted',
        {
          userId: user.id,
          retainBannedIdentityHash: retainBanHash,
        },
        {
          now: ctx.now,
          aggregateType: 'User',
          aggregateId: user.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'RECORD_VERIFICATION': {
      if (user.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot record verification while user status is ${user.status}`,
        );
      }

      let phoneVerified = user.phoneVerified;
      let emailVerified = user.emailVerified;
      let govtIdVerified = user.govtIdVerified;
      let dealerVerified = user.dealerVerified;
      let isDealer = user.isDealer;
      let trustDelta = 0;

      switch (command.verificationType) {
        case 'PHONE':
          phoneVerified = true;
          break;
        case 'EMAIL':
          if (!user.emailVerified) {
            trustDelta = EMAIL_VERIFIED_TRUST_BONUS;
          }
          emailVerified = true;
          break;
        case 'GOVT_ID':
          if (!user.phoneVerified) {
            throw DomainError.invalidTransition(
              'Phone verification must complete before Government ID verification',
            );
          }
          if (!user.govtIdVerified) {
            trustDelta = GOVT_ID_VERIFIED_TRUST_BONUS;
          }
          govtIdVerified = true;
          break;
        case 'DEALER_GST':
          if (!user.govtIdVerified) {
            throw DomainError.invalidTransition(
              'Government ID verification must complete before Dealer GST verification',
            );
          }
          dealerVerified = true;
          isDealer = true;
          break;
      }

      const nextTrustScore = Math.min(100, Math.max(0, user.trustScore + trustDelta));
      const nextState: UserSnapshot = {
        ...user,
        phoneVerified,
        emailVerified,
        govtIdVerified,
        dealerVerified,
        isDealer,
        trustScore: nextTrustScore,
        version: user.version + 1,
      };

      const actor = resolveActor(ctx);
      const event = createDomainEvent(
        'VerificationVerified',
        {
          userId: user.id,
          verificationType: command.verificationType,
          trustScore: nextTrustScore,
        },
        {
          now: ctx.now,
          aggregateType: 'User',
          aggregateId: user.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [],
      });
    }

    case 'SET_QUOTA_TIER': {
      if (user.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot modify quota tier while user status is ${user.status}`,
        );
      }

      const nextState: UserSnapshot = {
        ...user,
        quotaTier: command.quotaTier,
        version: user.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }
  }
}
