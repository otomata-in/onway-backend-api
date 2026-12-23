import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  DomainError,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  getHttpStatusForErrorCode,
  isDomainError,
} from '../errors/DomainError.js';
import { createDomainEvent, DOMAIN_EVENT_TYPES } from '../events/DomainEvent.js';
import {
  assertOtpRequestRateAllowed,
  deriveOtpChallengeState,
  deriveRefreshTokenState,
  fromContractOtpStatus,
  issueOtpChallenge,
  issueRefreshTokenFamily,
  toContractOtpStatus,
  transitionOtpChallenge,
  transitionRefreshTokenFamily,
  type OtpChallengeSnapshot,
} from '../machines/authSessionMachine.js';
import {
  assertActiveUser,
  assertAdmin,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  resolveActor,
} from '../machines/types.js';
import {
  canInitiateChat,
  canPublishListing,
  createUserAccount,
  effectiveListingQuota,
  getVerificationTier,
  isPermanentBan,
  isTemporarySuspensionExpired,
  transitionUser,
} from '../machines/userMachine.js';

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

describe('DomainError & canonical ErrorCode 1:1 HTTP status mapping', () => {
  it('maps all 20 canonical ErrorCodes 1:1 to ERROR_HTTP_STATUS', () => {
    expect(ERROR_CODES).toHaveLength(20);
    for (const code of ERROR_CODES) {
      const err = new DomainError(code, `Test ${code}`);
      expect(err.code).toBe(code);
      expect(err.httpStatus).toBe(ERROR_HTTP_STATUS[code]);
      expect(getHttpStatusForErrorCode(code)).toBe(ERROR_HTTP_STATUS[code]);
      expect(err.messageKey).toBe(`errors.${code.toLowerCase()}`);
      expect(isDomainError(err)).toBe(true);
    }
    expect(isDomainError(new Error('plain'))).toBe(false);
  });

  it('supports structured details, cause, custom messageKey, and API envelope serialization', () => {
    const rootCause = new Error('underlying');
    const err = new DomainError('VALIDATION_ERROR', 'Invalid field', {
      messageKey: 'errors.custom_validation',
      cause: rootCause,
      details: [
        { field: 'priceInr', issue: 'must_be_zero', message: 'Giveaway price must be 0' },
        { message: 'General detail without field' },
      ],
    });

    expect(err.httpStatus).toBe(400);
    expect(err.cause).toBe(rootCause);
    expect(Object.isFrozen(err.details)).toBe(true);

    const body = err.toApiErrorBody('req-123', 'വില പൂജ്യമായിരിക്കണം');
    expect(body).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid field',
      localizedMessage: 'വില പൂജ്യമായിരിക്കണം',
      details: [
        { field: 'priceInr', issue: 'must_be_zero', message: 'Giveaway price must be 0' },
        { message: 'General detail without field' },
      ],
      requestId: 'req-123',
    });

    const simpleBody = DomainError.notFound().toApiErrorBody('req-456');
    expect(simpleBody).toEqual({
      code: 'NOT_FOUND',
      message: 'Resource not found',
      requestId: 'req-456',
    });
  });

  it('rejects unknown ErrorCodes at runtime and exercises all static factories', () => {
    expect(() => new DomainError('NOT_A_CODE' as never, 'bad')).toThrow(TypeError);

    expect(DomainError.validation('v', [{ message: 'm' }], 'errors.v').code).toBe('VALIDATION_ERROR');
    expect(DomainError.validation('v2').details).toBeUndefined();
    expect(DomainError.unauthorized().httpStatus).toBe(401);
    expect(DomainError.tokenExpired().httpStatus).toBe(401);
    expect(DomainError.forbidden().httpStatus).toBe(403);
    expect(DomainError.insufficientScope().httpStatus).toBe(403);
    expect(DomainError.notFound().httpStatus).toBe(404);
    expect(DomainError.conflict().httpStatus).toBe(409);
    expect(DomainError.listingNotEditable().httpStatus).toBe(409);
    expect(DomainError.invalidTransition('bad state').httpStatus).toBe(409);
    expect(DomainError.offerNotAllowed().httpStatus).toBe(409);
    expect(DomainError.approvalRequired().httpStatus).toBe(202);
    expect(DomainError.payloadTooLarge().httpStatus).toBe(413);
    expect(DomainError.unsupportedMediaType().httpStatus).toBe(415);
    expect(DomainError.rateLimited().httpStatus).toBe(429);
    expect(DomainError.quotaExceeded().httpStatus).toBe(429);
    expect(DomainError.otpInvalid().httpStatus).toBe(400);
    expect(DomainError.otpExpired().httpStatus).toBe(400);
    expect(DomainError.otpTooManyAttempts().httpStatus).toBe(429);
    expect(DomainError.upstreamUnavailable().httpStatus).toBe(503);
    expect(DomainError.internal().httpStatus).toBe(500);
  });
});

describe('DomainEvent & MachineContext helpers', () => {
  const now = new Date('2026-12-22T10:00:00.000Z');

  it('creates deeply frozen DomainEvents strictly from injected now Date', () => {
    expect(DOMAIN_EVENT_TYPES.length).toBeGreaterThan(50);

    const evt = createDomainEvent(
      'UserAccountCreated',
      {
        userId: 'u-1',
        provider: 'PHONE',
        phoneVerified: true,
        emailVerified: false,
        role: 'USER',
        quotaTier: 'FREE',
      },
      {
        now,
        aggregateType: 'User',
        aggregateId: 'u-1',
        actorId: 'u-1',
        requestId: 'req-1',
      },
    );

    expect(evt.occurredAt).toBe('2026-12-22T10:00:00.000Z');
    expect(Object.isFrozen(evt)).toBe(true);
    expect(Object.isFrozen(evt.payload)).toBe(true);

    expect(() =>
      createDomainEvent(
        'ListingExpired',
        { listingId: 'l-1' },
        { now: new Date('invalid'), aggregateType: 'Listing', aggregateId: 'l-1' },
      ),
    ).toThrow(TypeError);
  });

  it('resolves actors and enforces active/moderator/admin guards', () => {
    expect(() => assertValidClock(new Date('not-a-date'))).toThrow(DomainError);

    expect(resolveActor({ now }).kind).toBe('SYSTEM_WORKER');
    expect(resolveActor({ now, actorId: 'u-1' }).kind).toBe('USER');
    expect(resolveActor({ now, actorId: 'm-1', actorRole: 'MODERATOR' }).kind).toBe('MODERATOR');
    expect(resolveActor({ now, actorId: 'a-1', actorRole: 'ADMIN' }).kind).toBe('ADMIN');
    expect(
      resolveActor({
        now,
        actor: { kind: 'MCP_CLIENT', userId: 'u-2', userStatus: 'ACTIVE' },
      }).kind,
    ).toBe('MCP_CLIENT');

    expect(() => assertActiveUser({ now })).toThrow(/Active user account required/);
    expect(() =>
      assertActiveUser({ kind: 'USER', userId: 'u-1', userStatus: 'SUSPENDED' }),
    ).toThrow(/Active user account required/);

    expect(assertActiveUser({ now, actorId: 'u-1' }).userId).toBe('u-1');
    expect(() => assertModeratorOrAdmin({ now, actorId: 'u-1', actorRole: 'USER' })).toThrow(
      /Moderator or Admin/,
    );
    expect(
      assertModeratorOrAdmin({ kind: 'MODERATOR', userId: 'm-1', userStatus: 'ACTIVE' }).role,
    ).toBe('MODERATOR');
    expect(
      assertModeratorOrAdmin({ kind: 'ADMIN', userId: 'a-1', userStatus: 'ACTIVE' }).role,
    ).toBe('ADMIN');

    expect(() => assertAdmin({ now, actorId: 'm-1', actorRole: 'MODERATOR' })).toThrow(
      /Admin role required/,
    );
    expect(assertAdmin({ kind: 'ADMIN', userId: 'a-1', userStatus: 'ACTIVE' }).role).toBe('ADMIN');

    const res = createTransitionResult({ state: { ok: true } });
    expect(res.state).toEqual({ ok: true });
    expect(res.nextState).toBe(res.state);
    expect(res.effects).toEqual([]);
    expect(res.sideEffects).toBe(res.effects);
  });
});

describe('userMachine — statuses, bans, DPDP erasure & verification gates', () => {
  const createdAt = new Date('2026-12-22T08:00:00.000Z');
  const twoHoursLater = new Date('2026-12-22T10:00:00.000Z');
  const tenDaysLater = new Date('2027-01-01T10:00:00.000Z');

  it('creates ACTIVE users for PHONE and GOOGLE signups and blocks banned identities', () => {
    expect(() =>
      createUserAccount(
        { id: 'u-ban', provider: 'PHONE', displayName: 'Banned', isBannedIdentity: true },
        { now: createdAt },
      ),
    ).toThrow(/identity ban/);

    expect(() =>
      createUserAccount(
        { id: 'u-empty', provider: 'PHONE', displayName: '   ' },
        { now: createdAt },
      ),
    ).toThrow(/Display name/);

    const googleSignup = createUserAccount(
      {
        id: 'u-google',
        provider: 'GOOGLE',
        displayName: 'Anjali Nair',
        email: 'anjali@example.com',
      },
      { now: createdAt, requestId: 'req-g1' },
    ).state;

    expect(googleSignup.status).toBe('ACTIVE');
    expect(googleSignup.phoneVerified).toBe(false);
    expect(googleSignup.emailVerified).toBe(true);
    expect(googleSignup.trustScore).toBe(55);
    expect(getVerificationTier(googleSignup)).toBe('UNVERIFIED_PHONE');
    expect(effectiveListingQuota(googleSignup)).toBe(0);
    expect(canPublishListing(googleSignup).allowed).toBe(false);
    expect(canInitiateChat(googleSignup).allowed).toBe(false);
  });

  it('progresses verification tiers and enforces new-account & tier quotas', () => {
    let user = createUserAccount(
      {
        id: 'u-1',
        provider: 'GOOGLE',
        displayName: 'Rahul Menon',
        email: 'rahul@example.com',
        emailVerified: false,
      },
      { now: createdAt },
    ).state;

    // Cannot verify GOVT_ID before PHONE
    expect(() =>
      transitionUser(
        user,
        { type: 'RECORD_VERIFICATION', verificationType: 'GOVT_ID' },
        { now: twoHoursLater, actorId: 'u-1' },
      ),
    ).toThrow(/Phone verification must complete/);

    // Verify PHONE
    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'PHONE' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(getVerificationTier(user)).toBe('PHONE_VERIFIED');
    expect(effectiveListingQuota(user)).toBe(20);
    expect(effectiveListingQuota(user, { now: twoHoursLater, enforceFirst24hCap: true })).toBe(3);
    expect(effectiveListingQuota(user, { now: tenDaysLater, enforceFirst24hCap: true })).toBe(20);

    // First-24h publish velocity cap (max 3) & active cap (max 20)
    expect(
      canPublishListing(user, { now: twoHoursLater, activeListingsCount: 2, publishesInLast24h: 2 })
        .allowed,
    ).toBe(true);
    expect(
      canPublishListing(user, { now: twoHoursLater, activeListingsCount: 2, publishesInLast24h: 3 }),
    ).toMatchObject({ allowed: false, reasonCode: 'QUOTA_EXCEEDED' });
    expect(canPublishListing(user, { activeListingsCount: 20 })).toMatchObject({
      allowed: false,
      reasonCode: 'QUOTA_EXCEEDED',
    });

    // First-7d new chat velocity cap (max 20/day)
    expect(
      canInitiateChat(user, { now: twoHoursLater, newChatsStartedToday: 19 }).allowed,
    ).toBe(true);
    expect(
      canInitiateChat(user, { now: twoHoursLater, newChatsStartedToday: 20 }),
    ).toMatchObject({ allowed: false, reasonCode: 'QUOTA_EXCEEDED' });
    expect(
      canInitiateChat(user, { now: tenDaysLater, newChatsStartedToday: 50 }).allowed,
    ).toBe(true);

    // Cannot verify DEALER_GST before GOVT_ID
    expect(() =>
      transitionUser(
        user,
        { type: 'RECORD_VERIFICATION', verificationType: 'DEALER_GST' },
        { now: twoHoursLater, actorId: 'u-1' },
      ),
    ).toThrow(/Government ID verification must complete/);

    // Verify EMAIL (+5 trustScore, idempotent on repeat)
    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'EMAIL' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(getVerificationTier(user)).toBe('EMAIL_VERIFIED');
    expect(user.trustScore).toBe(55);

    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'EMAIL' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(user.trustScore).toBe(55);

    // Verify GOVT_ID (+20 trustScore, idempotent on repeat)
    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'GOVT_ID' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(getVerificationTier(user)).toBe('ID_VERIFIED');
    expect(user.trustScore).toBe(75);

    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'GOVT_ID' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(user.trustScore).toBe(75);

    // Verify DEALER_GST -> unlocks PRO 200 quota
    user = transitionUser(
      user,
      { type: 'RECORD_VERIFICATION', verificationType: 'DEALER_GST' },
      { now: twoHoursLater, actorId: 'u-1' },
    ).state;
    expect(getVerificationTier(user)).toBe('DEALER_VERIFIED');
    expect(effectiveListingQuota(user)).toBe(200);

    // Explicit quota tier transition
    user = transitionUser(
      user,
      { type: 'SET_QUOTA_TIER', quotaTier: 'PRO' },
      { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN' },
    ).state;
    expect(user.quotaTier).toBe('PRO');
  });

  it('enforces temporary vs Tier-4 permanent suspension and role hierarchy rules', () => {
    const baseUser = createUserAccount(
      { id: 'u-target', provider: 'PHONE', displayName: 'Faisal', phoneE164: '+919876543210' },
      { now: createdAt },
    ).state;

    // Self-suspend rejected
    expect(() =>
      transitionUser(
        baseUser,
        { type: 'SUSPEND', durationDays: 7, reason: 'Self test' },
        { now: twoHoursLater, actorId: 'u-target', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/own account/);

    // Short reason & invalid durationDays rejected
    expect(() =>
      transitionUser(
        baseUser,
        { type: 'SUSPEND', durationDays: 7, reason: 'no' },
        { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/at least 3 characters/);

    expect(() =>
      transitionUser(
        baseUser,
        { type: 'SUSPEND', durationDays: 0, reason: 'Repeated scam links' },
        { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/between 1 and 365/);

    // Moderator cannot suspend another moderator
    const modTarget = { ...baseUser, id: 'mod-2', role: 'MODERATOR' as const };
    expect(() =>
      transitionUser(
        modTarget,
        { type: 'SUSPEND', durationDays: 7, reason: 'Policy violation' },
        { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/Only an ADMIN/);

    // Tier-3 temporary suspension (7 days)
    const tempRes = transitionUser(
      baseUser,
      { type: 'SUSPEND', durationDays: 7, reason: 'Duplicate relist spam' },
      { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR', requestId: 'req-s1' },
    );
    const tempSuspended = tempRes.state;
    expect(tempSuspended.status).toBe('SUSPENDED');
    expect(isPermanentBan(tempSuspended)).toBe(false);
    expect(canPublishListing(tempSuspended).allowed).toBe(false);
    expect(canInitiateChat(tempSuspended).allowed).toBe(false);
    expect(isTemporarySuspensionExpired(tempSuspended, twoHoursLater)).toBe(false);
    expect(isTemporarySuspensionExpired(tempSuspended, tenDaysLater)).toBe(true);

    // Verification & quota updates blocked while SUSPENDED
    expect(() =>
      transitionUser(
        tempSuspended,
        { type: 'RECORD_VERIFICATION', verificationType: 'EMAIL' },
        { now: twoHoursLater, actorId: 'u-target' },
      ),
    ).toThrow(/status is SUSPENDED/);
    expect(() =>
      transitionUser(
        tempSuspended,
        { type: 'SET_QUOTA_TIER', quotaTier: 'PRO' },
        { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN' },
      ),
    ).toThrow(/status is SUSPENDED/);

    // Expiry worker cannot unsuspend early, succeeds after expiry
    expect(() =>
      transitionUser(tempSuspended, { type: 'UNSUSPEND' }, { now: twoHoursLater }),
    ).toThrow(/not expired yet/);

    const workerUnsuspended = transitionUser(
      tempSuspended,
      { type: 'UNSUSPEND' },
      { now: tenDaysLater, requestId: 'req-u1' },
    );
    expect(workerUnsuspended.state.status).toBe('ACTIVE');
    expect(workerUnsuspended.events[0]?.type).toBe('UserUnsuspended');

    // Moderator can manually unsuspend temporary suspension early
    const modUnsuspended = transitionUser(
      tempSuspended,
      { type: 'UNSUSPEND', reason: 'Appeal accepted' },
      { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
    );
    expect(modUnsuspended.state.status).toBe('ACTIVE');

    // Cannot unsuspend already ACTIVE user
    expect(() =>
      transitionUser(
        modUnsuspended.state,
        { type: 'UNSUSPEND' },
        { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/Cannot unsuspend/);

    // Upgrade temporary suspension to Tier-4 permanent ban (`suspendedUntil: null`)
    const permBanned = transitionUser(
      tempSuspended,
      { type: 'SUSPEND', durationDays: null, reason: 'Confirmed UPI QR advance fraud' },
      { now: twoHoursLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
    ).state;
    expect(isPermanentBan(permBanned)).toBe(true);
    expect(permBanned.suspendedUntil).toBeNull();

    // Duplicate permanent ban rejected
    expect(() =>
      transitionUser(
        permBanned,
        { type: 'SUSPEND', durationDays: null, reason: 'Again' },
        { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN' },
      ),
    ).toThrow(/already permanently banned/);

    // Neither SYSTEM_WORKER nor MODERATOR can lift Tier-4 permanent ban; only ADMIN can
    expect(() =>
      transitionUser(permBanned, { type: 'UNSUSPEND' }, { now: tenDaysLater }),
    ).toThrow(/Permanent Tier-4 bans/);
    expect(() =>
      transitionUser(
        permBanned,
        { type: 'UNSUSPEND' },
        { now: tenDaysLater, actorId: 'mod-1', actorRole: 'MODERATOR' },
      ),
    ).toThrow(/Admin role required/);

    const adminOverturned = transitionUser(
      permBanned,
      { type: 'UNSUSPEND', reason: 'False positive overturned' },
      { now: tenDaysLater, actorId: 'admin-1', actorRole: 'ADMIN' },
    );
    expect(adminOverturned.state.status).toBe('ACTIVE');
  });

  it('executes DPDP account erasure scrubbing all PII while guarding active deals & fraud holds', () => {
    const user = createUserAccount(
      {
        id: 'u-del',
        provider: 'PHONE',
        displayName: 'Lakshmi Devi',
        phoneE164: '+919447001122',
        email: 'lakshmi@example.com',
        avatarUrl: 'https://cdn.onwaymarket.in/avatars/u-del.webp',
      },
      { now: createdAt },
    ).state;

    // Wrong confirmText
    expect(() =>
      transitionUser(
        user,
        { type: 'DELETE_ACCOUNT', confirmText: 'yes' },
        { now: twoHoursLater, actorId: 'u-del' },
      ),
    ).toThrow(/confirmText/);

    // Wrong user
    expect(() =>
      transitionUser(
        user,
        { type: 'DELETE_ACCOUNT', confirmText: 'DELETE' },
        { now: twoHoursLater, actorId: 'other-user' },
      ),
    ).toThrow(/Only account owner or ADMIN/);

    // Active RESERVED deal blocks deletion with 409 CONFLICT
    expect(() =>
      transitionUser(
        user,
        { type: 'DELETE_ACCOUNT', confirmText: 'DELETE', hasActiveReservedDeal: true },
        { now: twoHoursLater, actorId: 'u-del' },
      ),
    ).toThrow(/RESERVED deal/);

    // Tier-4 permanent ban blocks self-erasure, but allows ADMIN-approved erasure
    const permBanned = transitionUser(
      user,
      { type: 'SUSPEND', durationDays: null, reason: 'Tier 4 fraud' },
      { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN' },
    ).state;

    expect(() =>
      transitionUser(
        permBanned,
        { type: 'DELETE_ACCOUNT', confirmText: 'DELETE' },
        { now: twoHoursLater, actorId: 'u-del' },
      ),
    ).toThrow(/permanent Tier-4 hold/);

    const adminDeleted = transitionUser(
      permBanned,
      { type: 'DELETE_ACCOUNT', confirmText: 'DELETE' },
      { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN', requestId: 'req-del' },
    );
    expect(adminDeleted.state.status).toBe('DELETED');
    expect(adminDeleted.state.phoneE164).toBeNull();
    expect(adminDeleted.state.email).toBeNull();
    expect(adminDeleted.state.displayName).toBe('Deleted User');
    expect(adminDeleted.state.avatarUrl).toBeNull();
    expect(adminDeleted.state.deletedAt).toEqual(twoHoursLater);
    expect(
      adminDeleted.effects.some((e) => e.kind === 'RETAIN_BANNED_IDENTITY_HASH'),
    ).toBe(true);

    // Normal self-deletion without ban retention
    const selfDeleted = transitionUser(
      user,
      { type: 'DELETE_ACCOUNT', confirmText: 'DELETE' },
      { now: twoHoursLater, actorId: 'u-del' },
    );
    expect(selfDeleted.state.status).toBe('DELETED');
    expect(
      selfDeleted.effects.some((e) => e.kind === 'RETAIN_BANNED_IDENTITY_HASH'),
    ).toBe(false);

    // Terminal DELETED state rejects repeat delete or suspend
    expect(() =>
      transitionUser(
        selfDeleted.state,
        { type: 'DELETE_ACCOUNT', confirmText: 'DELETE' },
        { now: twoHoursLater, actorId: 'u-del' },
      ),
    ).toThrow(/already deleted/);
    expect(() =>
      transitionUser(
        selfDeleted.state,
        { type: 'SUSPEND', durationDays: 7, reason: 'Late suspend' },
        { now: twoHoursLater, actorId: 'admin-1', actorRole: 'ADMIN' },
      ),
    ).toThrow(/DELETED/);
  });
});

describe('authSessionMachine — OtpChallenge & RefreshTokenFamily theft detection', () => {
  const t0 = new Date('2026-12-22T10:00:00.000Z');
  const phone = '+919895123456';
  const validOtpHash = sha256Hex('otp:654321');
  const wrongOtpHash = sha256Hex('otp:000000');

  it('enforces 3 OTP requests / 15m per phone, 10 / 15m per IP, and supersedes prior active OTPs', () => {
    expect(() =>
      issueOtpChallenge({ id: 'c-bad', phoneE164: '9895123456', codeHash: validOtpHash }, { now: t0 }),
    ).toThrow(/E.164/);

    expect(() =>
      issueOtpChallenge({ id: 'c-short', phoneE164: phone, codeHash: 'short' }, { now: t0 }),
    ).toThrow(/codeHash/);

    const first = issueOtpChallenge(
      { id: 'c-1', phoneE164: phone, codeHash: validOtpHash },
      { now: t0, actorId: 'u-1', requestId: 'req-otp1' },
    );
    expect(first.state.challenge.status).toBe('OTP_ACTIVE');
    expect(first.state.supersededChallenges).toHaveLength(0);

    const t1 = new Date(t0.getTime() + 60_000);
    const second = issueOtpChallenge(
      {
        id: 'c-2',
        phoneE164: phone,
        codeHash: validOtpHash,
        priorChallenges: [first.state.challenge],
      },
      { now: t1 },
    );
    expect(second.state.supersededChallenges).toHaveLength(1);
    expect(second.state.supersededChallenges[0]?.status).toBe('OTP_SUPERSEDED');

    const t2 = new Date(t0.getTime() + 120_000);
    const third = issueOtpChallenge(
      {
        id: 'c-3',
        phoneE164: phone,
        codeHash: validOtpHash,
        priorChallenges: [...second.state.supersededChallenges, second.state.challenge],
      },
      { now: t2 },
    );
    expect(third.state.challenge.id).toBe('c-3');

    // 4th request within 15 minutes fails with 429 OTP_TOO_MANY_ATTEMPTS
    const t3 = new Date(t0.getTime() + 180_000);
    expect(() =>
      issueOtpChallenge(
        {
          id: 'c-4',
          phoneE164: phone,
          codeHash: validOtpHash,
          phoneRequestTimestamps: [t0, t1, t2],
        },
        { now: t3 },
      ),
    ).toThrowError(DomainError);

    // After 15m window rolls over, new OTP succeeds
    const tAfter16m = new Date(t0.getTime() + 16 * 60_000);
    const fourthAfterWindow = issueOtpChallenge(
      {
        id: 'c-4-ok',
        phoneE164: phone,
        codeHash: validOtpHash,
        phoneRequestTimestamps: [t0],
      },
      { now: tAfter16m },
    );
    expect(fourthAfterWindow.state.challenge.status).toBe('OTP_ACTIVE');

    // Per-IP 10 / 15m rate guard
    const tenIpHits = Array.from({ length: 10 }, (_, idx) => new Date(t0.getTime() - idx * 10_000));
    expect(() =>
      assertOtpRequestRateAllowed(
        { phoneRequestTimestamps: [], ipRequestTimestamps: tenIpHits },
        { now: t0 },
      ),
    ).toThrow(/IP address/);
  });

  it('transitions OTP_ACTIVE -> OTP_CONSUMED, OTP_LOCKED at 5 mismatches, OTP_EXPIRED at 5m, and OTP_SUPERSEDED', () => {
    // Status conversion & derivation helpers
    for (const st of [
      'OTP_ACTIVE',
      'OTP_CONSUMED',
      'OTP_LOCKED',
      'OTP_EXPIRED',
      'OTP_SUPERSEDED',
    ] as const) {
      expect(fromContractOtpStatus(toContractOtpStatus(st))).toBe(st);
    }

    const challenge = issueOtpChallenge(
      { id: 'otp-1', phoneE164: phone, codeHash: validOtpHash },
      { now: t0 },
    ).state.challenge;

    expect(deriveOtpChallengeState(challenge, t0)).toBe('OTP_ACTIVE');

    // Attempts 1..4 mismatch -> stays OTP_ACTIVE with rejection OTP_INVALID
    let current: OtpChallengeSnapshot = challenge;
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = transitionOtpChallenge(
        current,
        { type: 'VERIFY', presentedCodeHash: wrongOtpHash },
        { now: new Date(t0.getTime() + attempt * 5_000) },
      );
      expect(res.state.status).toBe('OTP_ACTIVE');
      expect(res.state.attempts).toBe(attempt);
      expect(res.rejection?.code).toBe('OTP_INVALID');
      current = res.state;
    }

    // 5th mismatch -> locks challenge (`OTP_LOCKED`) with OTP_TOO_MANY_ATTEMPTS
    const fifth = transitionOtpChallenge(
      current,
      { type: 'VERIFY', presentedCodeHash: 'mismatch-length' },
      { now: new Date(t0.getTime() + 30_000) },
    );
    expect(fifth.state.status).toBe('OTP_LOCKED');
    expect(fifth.state.attempts).toBe(5);
    expect(fifth.rejection?.code).toBe('OTP_TOO_MANY_ATTEMPTS');
    expect(deriveOtpChallengeState(fifth.state, t0)).toBe('OTP_LOCKED');

    // Locked challenge rejects any further VERIFY, SUPERSEDE, or EXPIRE
    expect(() =>
      transitionOtpChallenge(
        fifth.state,
        { type: 'VERIFY', presentedCodeHash: validOtpHash },
        { now: new Date(t0.getTime() + 35_000) },
      ),
    ).toThrow(/locked/);
    expect(() =>
      transitionOtpChallenge(fifth.state, { type: 'SUPERSEDE' }, { now: t0 }),
    ).toThrow(/Cannot supersede/);
    expect(() =>
      transitionOtpChallenge(fifth.state, { type: 'EXPIRE' }, { now: t0 }),
    ).toThrow(/Cannot expire/);

    // Valid match before 5m -> OTP_CONSUMED
    const fresh = issueOtpChallenge(
      { id: 'otp-2', phoneE164: phone, codeHash: validOtpHash },
      { now: t0 },
    ).state.challenge;
    const verified = transitionOtpChallenge(
      fresh,
      { type: 'VERIFY', presentedCodeHash: validOtpHash },
      { now: new Date(t0.getTime() + 45_000), actorId: 'u-1', requestId: 'req-v' },
    );
    expect(verified.state.status).toBe('OTP_CONSUMED');
    expect(verified.rejection).toBeUndefined();
    expect(verified.events[0]?.type).toBe('OtpVerified');
    expect(deriveOtpChallengeState(verified.state, t0)).toBe('OTP_CONSUMED');

    expect(() =>
      transitionOtpChallenge(
        verified.state,
        { type: 'VERIFY', presentedCodeHash: validOtpHash },
        { now: new Date(t0.getTime() + 50_000) },
      ),
    ).toThrow(/already OTP_CONSUMED/);

    // 5-minute TTL expiry -> OTP_EXPIRED
    const expiring = issueOtpChallenge(
      { id: 'otp-3', phoneE164: phone, codeHash: validOtpHash },
      { now: t0 },
    ).state.challenge;
    expect(() =>
      transitionOtpChallenge(expiring, { type: 'EXPIRE' }, { now: new Date(t0.getTime() + 10_000) }),
    ).toThrow(/not reached expiresAt/);

    const at5Min = new Date(t0.getTime() + 300_000);
    expect(deriveOtpChallengeState(expiring, at5Min)).toBe('OTP_EXPIRED');

    const expiredOnVerify = transitionOtpChallenge(
      expiring,
      { type: 'VERIFY', presentedCodeHash: validOtpHash },
      { now: at5Min },
    );
    expect(expiredOnVerify.state.status).toBe('OTP_EXPIRED');
    expect(expiredOnVerify.rejection?.code).toBe('OTP_EXPIRED');

    expect(() =>
      transitionOtpChallenge(
        expiredOnVerify.state,
        { type: 'VERIFY', presentedCodeHash: validOtpHash },
        { now: at5Min },
      ),
    ).toThrow(/expired/);

    // Explicit EXPIRE & SUPERSEDE transitions
    const explicitExpire = transitionOtpChallenge(expiring, { type: 'EXPIRE' }, { now: at5Min });
    expect(explicitExpire.state.status).toBe('OTP_EXPIRED');

    const superseded = transitionOtpChallenge(expiring, { type: 'SUPERSEDE' }, { now: t0 });
    expect(superseded.state.status).toBe('OTP_SUPERSEDED');
    expect(deriveOtpChallengeState(superseded.state, t0)).toBe('OTP_SUPERSEDED');
  });

  it('rotates RefreshTokenFamily and revokes ENTIRE familyId as REUSE_COMPROMISED on rotated token replay', () => {
    const hash1 = sha256Hex('sx_rt_token_1');
    const hash2 = sha256Hex('sx_rt_token_2');
    const hash3 = sha256Hex('sx_rt_token_3');

    // Validation & non-ACTIVE user guards on issuance
    expect(() =>
      issueRefreshTokenFamily(
        {
          familyId: 'fam-1',
          tokenId: 'rt-1',
          tokenHash: hash1,
          userId: 'u-1',
          userStatus: 'SUSPENDED',
        },
        { now: t0 },
      ),
    ).toThrow(/SUSPENDED/);

    expect(() =>
      issueRefreshTokenFamily(
        { familyId: '', tokenId: 'rt-1', tokenHash: hash1, userId: 'u-1', userStatus: 'ACTIVE' },
        { now: t0 },
      ),
    ).toThrow(/familyId/);

    expect(() =>
      issueRefreshTokenFamily(
        { familyId: 'fam-1', tokenId: 'rt-1', tokenHash: 'short', userId: 'u-1', userStatus: 'ACTIVE' },
        { now: t0 },
      ),
    ).toThrow(/SHA-256/);

    const issued = issueRefreshTokenFamily(
      {
        familyId: 'fam-1',
        tokenId: 'rt-1',
        tokenHash: hash1,
        userId: 'u-1',
        userStatus: 'ACTIVE',
        deviceId: 'dev-android-1',
      },
      { now: t0, requestId: 'req-login' },
    );
    expect(issued.state.status).toBe('ACTIVE');
    expect(issued.state.tokens).toHaveLength(1);
    expect(deriveRefreshTokenState(issued.state.tokens[0]!, t0)).toBe('ACTIVE');

    // Rotate rt-1 -> rt-2
    const tRotate1 = new Date(t0.getTime() + 600_000);
    const rotated1 = transitionRefreshTokenFamily(
      issued.state,
      {
        type: 'ROTATE',
        presentedTokenHash: hash1,
        nextTokenId: 'rt-2',
        nextTokenHash: hash2,
        userStatus: 'ACTIVE',
      },
      { now: tRotate1, requestId: 'req-rot1' },
    );
    expect(rotated1.rejection).toBeUndefined();
    expect(rotated1.state.status).toBe('ACTIVE');
    expect(rotated1.state.tokens).toHaveLength(2);
    expect(rotated1.state.tokens[0]?.state).toBe('ROTATED');
    expect(rotated1.state.tokens[0]?.replacedById).toBe('rt-2');
    expect(rotated1.state.tokens[1]?.state).toBe('ACTIVE');
    expect(deriveRefreshTokenState(rotated1.state.tokens[0]!, tRotate1)).toBe('ROTATED');

    // Rotate rt-2 -> rt-3
    const tRotate2 = new Date(t0.getTime() + 1_200_000);
    const rotated2 = transitionRefreshTokenFamily(
      rotated1.state,
      {
        type: 'ROTATE',
        presentedTokenHash: hash2,
        nextTokenId: 'rt-3',
        nextTokenHash: hash3,
        userStatus: 'ACTIVE',
      },
      { now: tRotate2 },
    );
    expect(rotated2.state.tokens).toHaveLength(3);
    expect(rotated2.state.tokens[2]?.state).toBe('ACTIVE');

    // Validation & unknown token guards on ROTATE
    expect(() =>
      transitionRefreshTokenFamily(
        rotated2.state,
        {
          type: 'ROTATE',
          presentedTokenHash: hash3,
          nextTokenId: '',
          nextTokenHash: 'bad',
          userStatus: 'ACTIVE',
        },
        { now: tRotate2 },
      ),
    ).toThrow(/nextTokenId/);

    expect(() =>
      transitionRefreshTokenFamily(
        rotated2.state,
        {
          type: 'ROTATE',
          presentedTokenHash: sha256Hex('unknown'),
          nextTokenId: 'rt-4',
          nextTokenHash: sha256Hex('next'),
          userStatus: 'ACTIVE',
        },
        { now: tRotate2 },
      ),
    ).toThrow(/unknown refresh token/);

    expect(() =>
      transitionRefreshTokenFamily(
        rotated2.state,
        {
          type: 'ROTATE',
          presentedTokenHash: hash3,
          nextTokenId: 'rt-3',
          nextTokenHash: sha256Hex('dup-id'),
          userStatus: 'ACTIVE',
        },
        { now: tRotate2 },
      ),
    ).toThrow(/already exists/);

    expect(() =>
      transitionRefreshTokenFamily(
        rotated2.state,
        {
          type: 'ROTATE',
          presentedTokenHash: hash3,
          nextTokenId: 'rt-4',
          nextTokenHash: sha256Hex('next'),
          userStatus: 'SUSPENDED',
        },
        { now: tRotate2 },
      ),
    ).toThrow(/SUSPENDED/);

    // ATTACKER REPLAYS ALREADY-ROTATED `rt-1`!
    // Must compromise ENTIRE `familyId` (including currently ACTIVE `rt-3`)!
    const tReplay = new Date(t0.getTime() + 1_800_000);
    const compromised = transitionRefreshTokenFamily(
      rotated2.state,
      {
        type: 'ROTATE',
        presentedTokenHash: hash1,
        nextTokenId: 'rt-attacker',
        nextTokenHash: sha256Hex('attacker-next'),
        userStatus: 'ACTIVE',
      },
      { now: tReplay, requestId: 'req-theft' },
    );

    expect(compromised.state.status).toBe('REUSE_COMPROMISED');
    expect(compromised.rejection?.code).toBe('UNAUTHORIZED');
    expect(compromised.rejection?.httpStatus).toBe(401);
    expect(compromised.events[0]?.type).toBe('TokenReuseDetected');
    expect(compromised.state.tokens.every((t) => t.state === 'REUSE_COMPROMISED')).toBe(true);
    expect(compromised.state.tokens.every((t) => t.revokeReason === 'REUSE_DETECTED')).toBe(true);
    expect(deriveRefreshTokenState(compromised.state.tokens[2]!, tReplay)).toBe(
      'REUSE_COMPROMISED',
    );
    expect(compromised.effects.map((e) => e.kind)).toEqual([
      'REVOKE_TOKEN_FAMILY',
      'INVALIDATE_SESSION_CACHE',
      'DISCONNECT_FAMILY_SOCKETS',
      'SEND_SAFETY_ALERT',
    ]);

    // Subsequent REVOKE on already REUSE_COMPROMISED family preserves REUSE_COMPROMISED state
    const revokeAfterCompromise = transitionRefreshTokenFamily(
      compromised.state,
      { type: 'REVOKE', reason: 'LOGOUT' },
      { now: tReplay },
    );
    expect(revokeAfterCompromise.state.status).toBe('REUSE_COMPROMISED');
  });

  it('handles refresh token logout revocation, logout-all, and 30-day TTL expiry', () => {
    const hashA = sha256Hex('sx_rt_a');
    const famA = issueRefreshTokenFamily(
      { familyId: 'fam-a', tokenId: 'rt-a', tokenHash: hashA, userId: 'u-2', userStatus: 'ACTIVE' },
      { now: t0 },
    ).state;

    // Single-device logout
    const loggedOut = transitionRefreshTokenFamily(
      famA,
      { type: 'REVOKE', reason: 'LOGOUT' },
      { now: new Date(t0.getTime() + 10_000), actorId: 'u-2', requestId: 'req-lo' },
    );
    expect(loggedOut.state.status).toBe('REVOKED');
    expect(loggedOut.events[0]?.type).toBe('SessionRevoked');
    expect(deriveRefreshTokenState(loggedOut.state.tokens[0]!, t0)).toBe('REVOKED');

    // All-devices logout
    const loggedOutAll = transitionRefreshTokenFamily(
      famA,
      { type: 'REVOKE', reason: 'LOGOUT_ALL' },
      { now: new Date(t0.getTime() + 10_000), actorId: 'u-2', requestId: 'req-loa' },
    );
    expect(loggedOutAll.state.status).toBe('REVOKED');
    expect(loggedOutAll.events[0]?.type).toBe('AllSessionsRevoked');

    // Expiry after 30 days on ROTATE and EXPIRE sweep
    const after31Days = new Date(t0.getTime() + 31 * 86_400_000);
    expect(deriveRefreshTokenState(famA.tokens[0]!, after31Days)).toBe('EXPIRED');

    const rotateExpired = transitionRefreshTokenFamily(
      famA,
      {
        type: 'ROTATE',
        presentedTokenHash: hashA,
        nextTokenId: 'rt-b',
        nextTokenHash: sha256Hex('sx_rt_b'),
        userStatus: 'ACTIVE',
      },
      { now: after31Days },
    );
    expect(rotateExpired.state.status).toBe('EXPIRED');
    expect(rotateExpired.rejection?.code).toBe('TOKEN_EXPIRED');

    const sweptExpired = transitionRefreshTokenFamily(
      famA,
      { type: 'EXPIRE' },
      { now: after31Days },
    );
    expect(sweptExpired.state.status).toBe('EXPIRED');
    expect(sweptExpired.state.tokens[0]?.state).toBe('EXPIRED');

    // Sweep before expiry keeps ACTIVE
    const sweptBeforeExpiry = transitionRefreshTokenFamily(famA, { type: 'EXPIRE' }, { now: t0 });
    expect(sweptBeforeExpiry.state.status).toBe('ACTIVE');
  });
});
