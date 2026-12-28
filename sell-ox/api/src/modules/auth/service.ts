import crypto from 'node:crypto';
import { type ApiEnv, TTLS } from '@sellox/config';
import type {
  AuthSessionResponse,
  AuthSessionUser,
  GoogleAuthBody,
  LogoutBody,
  LogoutResponse,
  OtpPurpose as ContractOtpPurpose,
  OtpRequestBody,
  OtpRequestResponse,
  OtpVerifyBody,
  RefreshBody,
  RefreshResponse,
} from '@sellox/contracts';
import type { Language, VerificationType } from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import type { FastifyBaseLogger } from 'fastify';
import {
  type OtpChallengeSnapshot,
  type OtpPurpose as DomainOtpPurpose,
  type RefreshRevokeReason,
  type RefreshTokenFamilySnapshot,
  type RefreshTokenRecord,
  createUserAccount,
  deriveOtpChallengeState,
  deriveRefreshTokenState,
  issueOtpChallenge,
  issueRefreshTokenFamily,
  transitionOtpChallenge,
  transitionRefreshTokenFamily,
} from '@sellox/domain';
import type { AuthUser, SignAccessTokenInput } from '../../plugins/auth.js';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { RedisLike } from '../../plugins/redis.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';
import {
  type ReferralNotificationDeps,
  applyReferralCodeTx,
  generateUniqueReferralCodeTx,
  qualifyPendingReferralIfPhoneVerifiedTx,
} from '../referrals/service.js';
import type { GoogleTokenVerifier } from './googleVerifier.js';
import {
  type OtpProviderAdapter,
  generateOtpCode,
  hashOtpCode,
  isOtpBypassMatch,
  maskEmail,
  maskPhoneE164,
} from './otpProvider.js';

export const OTP_RESEND_COOLDOWN_SEC = 60;
const REFRESH_TOKEN_PREFIX = 'sx_rt_';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_REVOKE_REASONS = new Set<RefreshRevokeReason>([
  'ROTATED',
  'LOGOUT',
  'LOGOUT_ALL',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_DELETED',
  'REUSE_DETECTED',
]);

export function generateOpaqueRefreshToken(): string {
  return `${REFRESH_TOKEN_PREFIX}${crypto.randomBytes(32).toString('base64url')}`;
}

/**
 * Hashes an opaque refresh token using `SHA-256(JWT_REFRESH_PEPPER + ":" + token)` (`00 D-20`).
 */
export function hashRefreshToken(pepper: string, rawToken: string): string {
  return crypto
    .createHash('sha256')
    .update(`${pepper}:${rawToken}`, 'utf8')
    .digest('hex');
}

function toDomainOtpPurpose(purpose: ContractOtpPurpose): DomainOtpPurpose {
  return purpose === 'PHONE_CHANGE' ? 'VERIFY_PHONE' : 'LOGIN';
}

function normalizeRevokeReason(raw: string | null): RefreshRevokeReason | null {
  if (raw !== null && VALID_REVOKE_REASONS.has(raw as RefreshRevokeReason)) {
    return raw as RefreshRevokeReason;
  }
  return null;
}

interface RawLockedRefreshTokenRow {
  readonly id: string;
  readonly userId: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly replacedById: string | null;
  readonly deviceId: string | null;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly revokeReason: string | null;
  readonly createdAt: Date;
}

export interface AuthRequestContext {
  readonly requestId: string;
  readonly ipAddress: string;
  readonly userAgent?: string;
  readonly locale: Language;
  readonly now?: Date;
}

export interface AppReviewAccountConfig {
  readonly phoneE164: string;
  readonly staticOtp: string;
}

export function resolveAppReviewAccount(
  config: Pick<ApiEnv, 'APP_REVIEW_PHONE_E164' | 'APP_REVIEW_STATIC_OTP'>,
): AppReviewAccountConfig | undefined {
  if (
    typeof config.APP_REVIEW_PHONE_E164 === 'string' &&
    config.APP_REVIEW_PHONE_E164.length > 0 &&
    typeof config.APP_REVIEW_STATIC_OTP === 'string' &&
    config.APP_REVIEW_STATIC_OTP.length > 0
  ) {
    return {
      phoneE164: config.APP_REVIEW_PHONE_E164,
      staticOtp: config.APP_REVIEW_STATIC_OTP,
    };
  }
  return undefined;
}

export interface AuthServiceDeps {
  readonly config: ApiEnv;
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly otpProvider: OtpProviderAdapter;
  readonly googleVerifier: GoogleTokenVerifier;
  readonly signAccessToken: (input: SignAccessTokenInput) => Promise<string>;
  readonly appReviewAccount?: AppReviewAccountConfig | undefined;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  readonly queues?: QueueRegistry | null | undefined;
  readonly logger?:
    | (Pick<FastifyBaseLogger, 'info'> & Partial<Pick<FastifyBaseLogger, 'warn'>>)
    | undefined;
  readonly now?: () => Date;
}

export class AuthService {
  private readonly config: ApiEnv;
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly otpProvider: OtpProviderAdapter;
  private readonly googleVerifier: GoogleTokenVerifier;
  private readonly signAccessTokenFn: (input: SignAccessTokenInput) => Promise<string>;
  private readonly appReviewAccount: AppReviewAccountConfig | undefined;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger:
    | (Pick<FastifyBaseLogger, 'info'> & Partial<Pick<FastifyBaseLogger, 'warn'>>)
    | undefined;
  private readonly clock: () => Date;

  constructor(deps: AuthServiceDeps) {
    this.config = deps.config;
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.otpProvider = deps.otpProvider;
    this.googleVerifier = deps.googleVerifier;
    this.signAccessTokenFn = deps.signAccessToken;
    this.appReviewAccount =
      'appReviewAccount' in deps
        ? deps.appReviewAccount
        : resolveAppReviewAccount(deps.config);
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.clock = deps.now ?? (() => new Date());
  }

  private get referralNotificationDeps(): ReferralNotificationDeps {
    const warnLogger =
      this.logger && typeof this.logger.warn === 'function'
        ? (this.logger as { warn: (obj: unknown, msg?: string) => void })
        : undefined;
    return {
      ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
      ...(this.queues !== undefined ? { queues: this.queues } : {}),
      ...(warnLogger !== undefined ? { logger: warnLogger } : {}),
    };
  }

  private resolveNow(ctx?: { readonly now?: Date }): Date {
    return ctx?.now ?? this.clock();
  }

  private collectVerificationBadges(user: {
    readonly phoneVerified: boolean;
    readonly emailVerified: boolean;
    readonly govtIdVerified: boolean;
    readonly verifications?: readonly {
      readonly type: VerificationType;
      readonly status: string;
    }[];
  }): VerificationType[] {
    const badges = new Set<VerificationType>();
    if (user.phoneVerified) {
      badges.add('PHONE');
    }
    if (user.emailVerified) {
      badges.add('EMAIL');
    }
    if (user.govtIdVerified) {
      badges.add('GOVT_ID');
    }
    if (user.verifications) {
      for (const v of user.verifications) {
        if (v.status === 'VERIFIED') {
          badges.add(v.type);
        }
      }
    }
    return [...badges];
  }

  private buildSessionUserDto(user: {
    readonly id: string;
    readonly displayName: string;
    readonly avatarUrl: string | null;
    readonly phoneE164: string | null;
    readonly email: string | null;
    readonly language: Language;
    readonly role: AuthSessionUser['role'];
    readonly status: AuthSessionUser['status'];
    readonly phoneVerified: boolean;
    readonly emailVerified: boolean;
    readonly govtIdVerified: boolean;
    readonly verifications?: readonly {
      readonly type: VerificationType;
      readonly status: string;
    }[];
  }): AuthSessionUser {
    return {
      id: user.id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      phoneMasked: user.phoneE164 ? maskPhoneE164(user.phoneE164) : null,
      email: user.email,
      language: user.language,
      role: user.role,
      status: user.status,
      verifications: this.collectVerificationBadges(user),
    };
  }

  public async requestOtp(
    body: OtpRequestBody,
    ctx: AuthRequestContext,
  ): Promise<OtpRequestResponse> {
    const now = this.resolveNow(ctx);
    const windowStart = new Date(now.getTime() - TTLS.OTP_WINDOW_SEC * 1_000);
    const domainPurpose = toDomainOtpPurpose(body.purpose);

    const recentRows = await this.prisma.otpChallenge.findMany({
      where: {
        phoneE164: body.phone,
        createdAt: {
          gt: windowStart,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const priorChallenges: OtpChallengeSnapshot[] = recentRows.map((row) => {
      const mappedPurpose: DomainOtpPurpose =
        row.purpose === 'PHONE_CHANGE' || row.purpose === 'VERIFY_PHONE'
          ? 'VERIFY_PHONE'
          : 'LOGIN';
      return {
        id: row.id,
        phoneE164: row.phoneE164,
        purpose: mappedPurpose,
        codeHash: row.codeHash,
        status: deriveOtpChallengeState(
          {
            consumedAt: row.consumedAt,
            attempts: row.attempts,
            maxAttempts: row.maxAttempts,
            expiresAt: row.expiresAt,
          },
          now,
        ),
        attempts: row.attempts,
        maxAttempts: row.maxAttempts,
        createdAt: row.createdAt,
        expiresAt: row.expiresAt,
        consumedAt: row.consumedAt,
        supersededAt: null,
      };
    });

    const challengeId = crypto.randomUUID();
    const reviewAccount = this.appReviewAccount;
    const isAppReviewAccount =
      reviewAccount !== undefined && body.phone === reviewAccount.phoneE164;

    let plainOtp: string;
    if (isAppReviewAccount) {
      plainOtp = reviewAccount.staticOtp;
    } else {
      plainOtp = generateOtpCode();
      while (reviewAccount !== undefined && plainOtp === reviewAccount.staticOtp) {
        plainOtp = generateOtpCode();
      }
    }

    const codeHash = hashOtpCode(
      this.config.JWT_REFRESH_PEPPER,
      body.phone,
      plainOtp,
    );

    const issued = issueOtpChallenge(
      {
        id: challengeId,
        phoneE164: body.phone,
        purpose: domainPurpose,
        codeHash,
        priorChallenges,
        phoneRequestTimestamps: recentRows.map((r) => r.createdAt),
      },
      {
        now,
        requestId: ctx.requestId,
      },
    );

    const supersededIds = issued.state.supersededChallenges.map((c) => c.id);

    await this.prisma.$transaction(async (tx) => {
      if (supersededIds.length > 0) {
        await tx.otpChallenge.updateMany({
          where: {
            id: { in: supersededIds },
            consumedAt: null,
          },
          data: {
            expiresAt: now,
          },
        });
      }

      await tx.otpChallenge.create({
        data: {
          id: challengeId,
          phoneE164: body.phone,
          codeHash,
          purpose: body.purpose,
          attempts: 0,
          maxAttempts: issued.state.challenge.maxAttempts,
          requestIp: ctx.ipAddress,
          expiresAt: issued.state.challenge.expiresAt,
          createdAt: now,
        },
      });
    });

    const maskedPhone = maskPhoneE164(body.phone);

    if (isAppReviewAccount) {
      this.logger?.info(
        {
          event: 'app_review_otp_issued',
          challengeId,
          maskedPhone,
          purpose: body.purpose,
          requestId: ctx.requestId,
          expiresAt: issued.state.challenge.expiresAt.toISOString(),
        },
        'app_review_otp_issued',
      );
    } else {
      await this.otpProvider.sendOtp({
        challengeId,
        phoneE164: body.phone,
        code: plainOtp,
        purpose: body.purpose,
        expiresAt: issued.state.challenge.expiresAt,
      });
    }

    return {
      challengeId,
      expiresAt: issued.state.challenge.expiresAt.toISOString(),
      resendAfterSec: OTP_RESEND_COOLDOWN_SEC,
      maskedPhone,
    };
  }

  public async verifyOtp(
    body: OtpVerifyBody,
    ctx: AuthRequestContext,
  ): Promise<AuthSessionResponse> {
    const now = this.resolveNow(ctx);

    const challengeRow = await this.prisma.otpChallenge.findUnique({
      where: { id: body.challengeId },
    });

    if (!challengeRow) {
      throw new ApiHttpError('OTP_INVALID', 'Invalid OTP challenge');
    }

    const domainPurpose: DomainOtpPurpose =
      challengeRow.purpose === 'PHONE_CHANGE' || challengeRow.purpose === 'VERIFY_PHONE'
        ? 'VERIFY_PHONE'
        : 'LOGIN';

    const derivedState = deriveOtpChallengeState(
      {
        consumedAt: challengeRow.consumedAt,
        attempts: challengeRow.attempts,
        maxAttempts: challengeRow.maxAttempts,
        expiresAt: challengeRow.expiresAt,
      },
      now,
    );

    const snapshot: OtpChallengeSnapshot = {
      id: challengeRow.id,
      phoneE164: challengeRow.phoneE164,
      purpose: domainPurpose,
      codeHash: challengeRow.codeHash,
      status: derivedState,
      attempts: challengeRow.attempts,
      maxAttempts: challengeRow.maxAttempts,
      createdAt: challengeRow.createdAt,
      expiresAt: challengeRow.expiresAt,
      consumedAt: challengeRow.consumedAt,
      supersededAt: null,
    };

    let presentedCodeHash: string;
    if (isOtpBypassMatch(this.config, body.otp)) {
      presentedCodeHash = challengeRow.codeHash;
    } else if (
      this.otpProvider.checkOtp !== undefined &&
      challengeRow.phoneE164 !== this.appReviewAccount?.phoneE164
    ) {
      // Only ask the provider about a live challenge; dead ones are rejected below.
      const approved =
        derivedState === 'OTP_ACTIVE' &&
        (await this.otpProvider.checkOtp(challengeRow.phoneE164, body.otp));
      presentedCodeHash = approved ? challengeRow.codeHash : '';
    } else {
      presentedCodeHash = hashOtpCode(
        this.config.JWT_REFRESH_PEPPER,
        challengeRow.phoneE164,
        body.otp,
      );
    }

    const transition = transitionOtpChallenge(
      snapshot,
      {
        type: 'VERIFY',
        presentedCodeHash,
      },
      {
        now,
        requestId: ctx.requestId,
      },
    );

    if (transition.rejection) {
      // Persist atomic failed attempt increment BEFORE throwing so Postgres commits the counter!
      if (transition.state.attempts > challengeRow.attempts) {
        await this.prisma.otpChallenge.updateMany({
          where: {
            id: challengeRow.id,
            consumedAt: null,
          },
          data: {
            attempts: {
              increment: 1,
            },
          },
        });
      }
      throw transition.rejection;
    }

    const rawRefreshToken = generateOpaqueRefreshToken();
    const refreshTokenHash = hashRefreshToken(
      this.config.JWT_REFRESH_PEPPER,
      rawRefreshToken,
    );
    const familyId = crypto.randomUUID();
    const refreshTokenId = crypto.randomUUID();

    const sessionResult = await this.prisma.$transaction(async (tx) => {
      // Atomic CAS consumption so concurrent duplicate requests cannot both verify the same OTP
      const consumedCas = await tx.otpChallenge.updateMany({
        where: {
          id: challengeRow.id,
          consumedAt: null,
          attempts: challengeRow.attempts,
        },
        data: {
          attempts: transition.state.attempts,
          consumedAt: now,
        },
      });

      if (consumedCas.count === 0) {
        throw new ApiHttpError('OTP_INVALID', 'OTP challenge has already been consumed');
      }

      const existingIdentity = await tx.authIdentity.findUnique({
        where: {
          provider_providerSub: {
            provider: 'PHONE',
            providerSub: challengeRow.phoneE164,
          },
        },
      });

      let existingUser = existingIdentity
        ? await tx.user.findUnique({
            where: { id: existingIdentity.userId },
            include: { verifications: true },
          })
        : await tx.user.findUnique({
            where: { phoneE164: challengeRow.phoneE164 },
            include: { verifications: true },
          });

      let isNewUser = false;

      if (!existingUser) {
        isNewUser = true;
        const newUserId = crypto.randomUUID();
        const createdAccount = createUserAccount(
          {
            id: newUserId,
            provider: 'PHONE',
            displayName: 'Sell-Ox User',
            phoneE164: challengeRow.phoneE164,
            phoneVerified: true,
          },
          {
            now,
            requestId: ctx.requestId,
          },
        );

        const initialReferralCode = await generateUniqueReferralCodeTx(tx, 4);

        existingUser = await tx.user.create({
          data: {
            id: createdAccount.state.id,
            phoneE164: challengeRow.phoneE164,
            displayName: createdAccount.state.displayName,
            role: createdAccount.state.role,
            status: createdAccount.state.status,
            quotaTier: createdAccount.state.quotaTier,
            language: ctx.locale,
            phoneVerified: true,
            trustScore: createdAccount.state.trustScore,
            referralCode: initialReferralCode,
            lastActiveAt: now,
            authIdentities: {
              create: {
                provider: 'PHONE',
                providerSub: challengeRow.phoneE164,
                identifier: challengeRow.phoneE164,
                verifiedAt: now,
              },
            },
            verifications: {
              create: {
                type: 'PHONE',
                status: 'VERIFIED',
                maskedTarget: maskPhoneE164(challengeRow.phoneE164),
                verifiedAt: now,
              },
            },
          },
          include: { verifications: true },
        });
      } else {
        if (existingUser.status !== 'ACTIVE') {
          throw new ApiHttpError(
            'FORBIDDEN',
            `User account is ${existingUser.status.toLowerCase()}`,
          );
        }

        if (!existingIdentity) {
          await tx.authIdentity.create({
            data: {
              userId: existingUser.id,
              provider: 'PHONE',
              providerSub: challengeRow.phoneE164,
              identifier: challengeRow.phoneE164,
              verifiedAt: now,
            },
          });
        }

        const hasVerifiedPhoneBadge = existingUser.verifications.some(
          (v) => v.type === 'PHONE' && v.status === 'VERIFIED',
        );
        if (!hasVerifiedPhoneBadge) {
          await tx.verification.create({
            data: {
              userId: existingUser.id,
              type: 'PHONE',
              status: 'VERIFIED',
              maskedTarget: maskPhoneE164(challengeRow.phoneE164),
              verifiedAt: now,
            },
          });
        }

        existingUser = await tx.user.update({
          where: { id: existingUser.id },
          data: {
            phoneVerified: true,
            lastActiveAt: now,
          },
          include: { verifications: true },
        });

        if (
          existingUser.referredByUserId !== null &&
          existingUser.referredByUserId !== undefined &&
          typeof tx.referral?.findUnique === 'function'
        ) {
          try {
            await qualifyPendingReferralIfPhoneVerifiedTx(
              tx,
              existingUser.id,
              now,
              this.referralNotificationDeps,
            );
          } catch (referralErr) {
            this.logger?.info(
              {
                event: 'referral_qualification_skipped',
                userId: existingUser.id,
                reason:
                  referralErr instanceof Error
                    ? referralErr.message
                    : 'unknown_error',
              },
              'referral_qualification_skipped',
            );
          }
        }
      }

      if (
        body.referralCode &&
        body.referralCode.trim().length > 0 &&
        (existingUser.referredByUserId === null ||
          existingUser.referredByUserId === undefined) &&
        typeof tx.referral?.findUnique === 'function'
      ) {
        try {
          await applyReferralCodeTx({
            tx,
            inviteeUserId: existingUser.id,
            rawReferralCode: body.referralCode,
            now,
            enforceLateClaimWindow: !isNewUser,
            notifDeps: this.referralNotificationDeps,
          });
        } catch (referralErr) {
          this.logger?.info(
            {
              event: 'login_referral_code_ignored',
              userId: existingUser.id,
              reason:
                referralErr instanceof Error
                  ? referralErr.message
                  : 'invalid_referral_code',
            },
            'login_referral_code_ignored',
          );
        }
      }

      const issuedFamily = issueRefreshTokenFamily(
        {
          familyId,
          tokenId: refreshTokenId,
          tokenHash: refreshTokenHash,
          userId: existingUser.id,
          userStatus: existingUser.status,
        },
        {
          now,
          requestId: ctx.requestId,
          actorId: existingUser.id,
        },
      );

      const issuedToken = issuedFamily.state.tokens[0];
      if (!issuedToken) {
        throw new ApiHttpError('INTERNAL_ERROR', 'Failed to initialize refresh token family');
      }

      await tx.refreshToken.create({
        data: {
          id: issuedToken.id,
          userId: existingUser.id,
          familyId: issuedFamily.state.familyId,
          tokenHash: issuedToken.tokenHash,
          ipAddress: ctx.ipAddress,
          ...(ctx.userAgent !== undefined ? { userAgent: ctx.userAgent } : {}),
          expiresAt: issuedToken.expiresAt,
          createdAt: now,
        },
      });

      return {
        user: existingUser,
        isNewUser,
      };
    });

    const accessToken = await this.signAccessTokenFn({
      userId: sessionResult.user.id,
      role: sessionResult.user.role,
      sessionId: familyId,
      lang: sessionResult.user.language,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresInSec: TTLS.JWT_ACCESS_SEC,
      isNewUser: sessionResult.isNewUser,
      user: this.buildSessionUserDto(sessionResult.user),
    };
  }

  public async authenticateGoogle(
    body: GoogleAuthBody,
    ctx: AuthRequestContext,
  ): Promise<AuthSessionResponse> {
    const now = this.resolveNow(ctx);
    const verifiedGoogle = await this.googleVerifier.verifyIdToken(body.idToken);

    const rawRefreshToken = generateOpaqueRefreshToken();
    const refreshTokenHash = hashRefreshToken(
      this.config.JWT_REFRESH_PEPPER,
      rawRefreshToken,
    );
    const familyId = crypto.randomUUID();
    const refreshTokenId = crypto.randomUUID();

    const sessionResult = await this.prisma.$transaction(async (tx) => {
      const existingIdentity = await tx.authIdentity.findUnique({
        where: {
          provider_providerSub: {
            provider: 'GOOGLE',
            providerSub: verifiedGoogle.sub,
          },
        },
      });

      let user = existingIdentity
        ? await tx.user.findUnique({
            where: { id: existingIdentity.userId },
            include: { verifications: true },
          })
        : null;

      if (!user && verifiedGoogle.email && verifiedGoogle.emailVerified) {
        user = await tx.user.findUnique({
          where: { email: verifiedGoogle.email },
          include: { verifications: true },
        });
      }

      let isNewUser = false;

      if (!user) {
        isNewUser = true;
        const newUserId = crypto.randomUUID();
        const candidateName = (
          verifiedGoogle.name ||
          verifiedGoogle.email?.split('@')[0] ||
          'Sell-Ox User'
        )
          .trim()
          .slice(0, 60);
        const safeDisplayName = candidateName.length >= 2 ? candidateName : 'Sell-Ox User';

        const createdAccount = createUserAccount(
          {
            id: newUserId,
            provider: 'GOOGLE',
            displayName: safeDisplayName,
            email:
              verifiedGoogle.email && verifiedGoogle.emailVerified
                ? verifiedGoogle.email
                : null,
            avatarUrl: verifiedGoogle.picture,
            phoneVerified: false,
            emailVerified: Boolean(verifiedGoogle.email && verifiedGoogle.emailVerified),
          },
          {
            now,
            requestId: ctx.requestId,
          },
        );

        const initialReferralCode = await generateUniqueReferralCodeTx(tx, 4);

        user = await tx.user.create({
          data: {
            id: createdAccount.state.id,
            email: createdAccount.state.email,
            displayName: createdAccount.state.displayName,
            avatarUrl: createdAccount.state.avatarUrl,
            role: createdAccount.state.role,
            status: createdAccount.state.status,
            quotaTier: createdAccount.state.quotaTier,
            language: ctx.locale,
            phoneVerified: false,
            emailVerified: createdAccount.state.emailVerified,
            trustScore: createdAccount.state.trustScore,
            referralCode: initialReferralCode,
            lastActiveAt: now,
            authIdentities: {
              create: {
                provider: 'GOOGLE',
                providerSub: verifiedGoogle.sub,
                identifier: verifiedGoogle.email ?? verifiedGoogle.sub,
                verifiedAt: now,
              },
            },
            ...(verifiedGoogle.email && verifiedGoogle.emailVerified
              ? {
                  verifications: {
                    create: {
                      type: 'EMAIL',
                      status: 'VERIFIED',
                      maskedTarget: maskEmail(verifiedGoogle.email),
                      verifiedAt: now,
                    },
                  },
                }
              : {}),
          },
          include: { verifications: true },
        });
      } else {
        if (user.status !== 'ACTIVE') {
          throw new ApiHttpError(
            'FORBIDDEN',
            `User account is ${user.status.toLowerCase()}`,
          );
        }

        if (!existingIdentity) {
          await tx.authIdentity.create({
            data: {
              userId: user.id,
              provider: 'GOOGLE',
              providerSub: verifiedGoogle.sub,
              identifier: verifiedGoogle.email ?? verifiedGoogle.sub,
              verifiedAt: now,
            },
          });
        }

        const shouldMarkEmailVerified = Boolean(
          verifiedGoogle.email && verifiedGoogle.emailVerified,
        );

        if (shouldMarkEmailVerified && verifiedGoogle.email) {
          const hasEmailBadge = user.verifications.some(
            (v) => v.type === 'EMAIL' && v.status === 'VERIFIED',
          );
          if (!hasEmailBadge) {
            await tx.verification.create({
              data: {
                userId: user.id,
                type: 'EMAIL',
                status: 'VERIFIED',
                maskedTarget: maskEmail(verifiedGoogle.email),
                verifiedAt: now,
              },
            });
          }
        }

        user = await tx.user.update({
          where: { id: user.id },
          data: {
            ...(shouldMarkEmailVerified
              ? {
                  emailVerified: true,
                  ...(user.email === null && verifiedGoogle.email !== null
                    ? { email: verifiedGoogle.email }
                    : {}),
                }
              : {}),
            ...(user.avatarUrl === null && verifiedGoogle.picture !== null
              ? { avatarUrl: verifiedGoogle.picture }
              : {}),
            lastActiveAt: now,
          },
          include: { verifications: true },
        });
      }

      if (
        body.referralCode &&
        body.referralCode.trim().length > 0 &&
        (user.referredByUserId === null || user.referredByUserId === undefined) &&
        typeof tx.referral?.findUnique === 'function'
      ) {
        try {
          await applyReferralCodeTx({
            tx,
            inviteeUserId: user.id,
            rawReferralCode: body.referralCode,
            now,
            enforceLateClaimWindow: !isNewUser,
            notifDeps: this.referralNotificationDeps,
          });
        } catch (referralErr) {
          this.logger?.info(
            {
              event: 'google_referral_code_ignored',
              userId: user.id,
              reason:
                referralErr instanceof Error
                  ? referralErr.message
                  : 'invalid_referral_code',
            },
            'google_referral_code_ignored',
          );
        }
      }

      const issuedFamily = issueRefreshTokenFamily(
        {
          familyId,
          tokenId: refreshTokenId,
          tokenHash: refreshTokenHash,
          userId: user.id,
          userStatus: user.status,
        },
        {
          now,
          requestId: ctx.requestId,
          actorId: user.id,
        },
      );

      const issuedToken = issuedFamily.state.tokens[0];
      if (!issuedToken) {
        throw new ApiHttpError('INTERNAL_ERROR', 'Failed to initialize refresh token family');
      }

      await tx.refreshToken.create({
        data: {
          id: issuedToken.id,
          userId: user.id,
          familyId: issuedFamily.state.familyId,
          tokenHash: issuedToken.tokenHash,
          ipAddress: ctx.ipAddress,
          ...(ctx.userAgent !== undefined ? { userAgent: ctx.userAgent } : {}),
          expiresAt: issuedToken.expiresAt,
          createdAt: now,
        },
      });

      return {
        user,
        isNewUser,
      };
    });

    const accessToken = await this.signAccessTokenFn({
      userId: sessionResult.user.id,
      role: sessionResult.user.role,
      sessionId: familyId,
      lang: sessionResult.user.language,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresInSec: TTLS.JWT_ACCESS_SEC,
      isNewUser: sessionResult.isNewUser,
      user: this.buildSessionUserDto(sessionResult.user),
    };
  }

  public async refreshSession(
    body: RefreshBody,
    ctx: AuthRequestContext,
  ): Promise<RefreshResponse> {
    const now = this.resolveNow(ctx);
    const presentedHash = hashRefreshToken(
      this.config.JWT_REFRESH_PEPPER,
      body.refreshToken,
    );

    const nextRawRefreshToken = generateOpaqueRefreshToken();
    const nextTokenHash = hashRefreshToken(
      this.config.JWT_REFRESH_PEPPER,
      nextRawRefreshToken,
    );
    const nextTokenId = crypto.randomUUID();

    type RefreshTxOutcome =
      | { readonly kind: 'UNKNOWN_TOKEN' }
      | {
          readonly kind: 'REUSE_COMPROMISED';
          readonly familyId: string;
          readonly rejection: Error;
        }
      | { readonly kind: 'REJECTED'; readonly rejection: Error }
      | {
          readonly kind: 'ROTATED';
          readonly familyId: string;
          readonly userId: string;
          readonly role: AuthUser['role'];
          readonly language: Language;
        };

    const txOutcome: RefreshTxOutcome = await this.prisma.$transaction(
      async (tx): Promise<RefreshTxOutcome> => {
        const lockedTargetRows = await tx.$queryRaw<RawLockedRefreshTokenRow[]>`
          SELECT
            id,
            user_id AS "userId",
            family_id AS "familyId",
            token_hash AS "tokenHash",
            replaced_by_id AS "replacedById",
            device_id AS "deviceId",
            expires_at AS "expiresAt",
            revoked_at AS "revokedAt",
            revoke_reason AS "revokeReason",
            created_at AS "createdAt"
          FROM public.refresh_tokens
          WHERE token_hash = ${presentedHash}
          FOR UPDATE
        `;

        const targetRow = lockedTargetRows[0];
        if (!targetRow) {
          return { kind: 'UNKNOWN_TOKEN' };
        }

        const lockedFamilyRows = await tx.$queryRaw<RawLockedRefreshTokenRow[]>`
          SELECT
            id,
            user_id AS "userId",
            family_id AS "familyId",
            token_hash AS "tokenHash",
            replaced_by_id AS "replacedById",
            device_id AS "deviceId",
            expires_at AS "expiresAt",
            revoked_at AS "revokedAt",
            revoke_reason AS "revokeReason",
            created_at AS "createdAt"
          FROM public.refresh_tokens
          WHERE family_id = ${targetRow.familyId}::uuid
          ORDER BY created_at ASC
          FOR UPDATE
        `;

        const user = await tx.user.findUnique({
          where: { id: targetRow.userId },
        });
        if (!user) {
          return { kind: 'UNKNOWN_TOKEN' };
        }

        const familyRecords: RefreshTokenRecord[] = (
          lockedFamilyRows.length > 0 ? lockedFamilyRows : [targetRow]
        ).map((row) => {
          const revokeReason = normalizeRevokeReason(row.revokeReason);
          return {
            id: row.id,
            familyId: row.familyId,
            userId: row.userId,
            tokenHash: row.tokenHash,
            deviceId: row.deviceId,
            state: deriveRefreshTokenState(
              {
                revokedAt: row.revokedAt,
                replacedById: row.replacedById,
                revokeReason,
                expiresAt: row.expiresAt,
              },
              now,
            ),
            issuedAt: row.createdAt,
            expiresAt: row.expiresAt,
            revokedAt: row.revokedAt,
            replacedById: row.replacedById,
            revokeReason,
          };
        });

        const hasCompromised = familyRecords.some(
          (t) => t.state === 'REUSE_COMPROMISED',
        );
        const hasActive = familyRecords.some((t) => t.state === 'ACTIVE');
        const familyStatus = hasCompromised
          ? 'REUSE_COMPROMISED'
          : hasActive
            ? 'ACTIVE'
            : 'REVOKED';

        const familySnapshot: RefreshTokenFamilySnapshot = {
          familyId: targetRow.familyId,
          userId: targetRow.userId,
          deviceId: targetRow.deviceId,
          status: familyStatus,
          tokens: familyRecords,
        };

        const transition = transitionRefreshTokenFamily(
          familySnapshot,
          {
            type: 'ROTATE',
            presentedTokenHash: presentedHash,
            nextTokenId,
            nextTokenHash,
            userStatus: user.status,
          },
          {
            now,
            requestId: ctx.requestId,
            actorId: user.id,
          },
        );

        if (transition.state.status === 'REUSE_COMPROMISED') {
          // 1. Revoke all still-active tokens in the compromised familyId
          await tx.refreshToken.updateMany({
            where: {
              familyId: targetRow.familyId,
              revokedAt: null,
            },
            data: {
              revokedAt: now,
              revokeReason: 'REUSE_DETECTED',
            },
          });

          // 2. Mark already-rotated/revoked siblings with REUSE_DETECTED audit reason
          await tx.refreshToken.updateMany({
            where: {
              familyId: targetRow.familyId,
            },
            data: {
              revokeReason: 'REUSE_DETECTED',
            },
          });

          // 3. Emit bilingual SAFETY_ALERT notification (idempotent per familyId)
          const dedupKey = `reuse_alert:${targetRow.familyId}`;
          await dispatchNotification(
            {
              prisma: tx as unknown as PrismaClient,
              ...this.referralNotificationDeps,
            },
            {
              userId: user.id,
              type: 'SAFETY_ALERT',
              titleEn: 'Security alert: Session signed out',
              titleMl: 'സുരക്ഷാ മുന്നറിയിപ്പ്: സെഷൻ ലോഗ് ഔട്ട് ചെയ്തു',
              bodyEn:
                'Suspicious refresh token replay was detected on your account. That device session family has been revoked for your safety.',
              bodyMl:
                'നിങ്ങളുടെ അക്കൗണ്ടിൽ സംശയാസ്പദമായ ടോക്കൺ പുനരുപയോഗം കണ്ടെത്തിയതിനാൽ സുരക്ഷയ്ക്കായി ആ ഡിവൈസ് സെഷൻ റദ്ദാക്കിയിരിക്കുന്നു.',
              deepLink: 'sellox://me/settings',
              entityType: 'session',
              entityId: targetRow.familyId,
              data: {
                reason: 'REFRESH_TOKEN_REUSE_DETECTED',
                familyId: targetRow.familyId,
              },
              dedupKey,
              bypassQuietHours: true,
            },
          );

          // Return normally from $transaction so Postgres COMMITS the family-wide revocation & alert!
          return {
            kind: 'REUSE_COMPROMISED',
            familyId: targetRow.familyId,
            rejection:
              transition.rejection ??
              new ApiHttpError(
                'UNAUTHORIZED',
                'Refresh token reuse detected; entire session family has been revoked',
              ),
          };
        }

        if (transition.rejection) {
          return {
            kind: 'REJECTED',
            rejection: transition.rejection,
          };
        }

        const rotatedChild = transition.state.tokens.find(
          (t) => t.id === nextTokenId,
        );
        if (!rotatedChild) {
          throw new ApiHttpError('INTERNAL_ERROR', 'Failed to rotate refresh token');
        }

        await tx.refreshToken.create({
          data: {
            id: rotatedChild.id,
            userId: user.id,
            familyId: targetRow.familyId,
            tokenHash: rotatedChild.tokenHash,
            deviceId: targetRow.deviceId,
            ipAddress: ctx.ipAddress,
            ...(ctx.userAgent !== undefined ? { userAgent: ctx.userAgent } : {}),
            expiresAt: rotatedChild.expiresAt,
            createdAt: now,
          },
        });

        await tx.refreshToken.update({
          where: { id: targetRow.id },
          data: {
            revokedAt: now,
            replacedById: rotatedChild.id,
            revokeReason: 'ROTATED',
          },
        });

        return {
          kind: 'ROTATED',
          familyId: targetRow.familyId,
          userId: user.id,
          role: user.role,
          language: user.language,
        };
      },
    );

    if (txOutcome.kind === 'UNKNOWN_TOKEN') {
      throw new ApiHttpError('UNAUTHORIZED', 'Invalid refresh token');
    }

    if (txOutcome.kind === 'REUSE_COMPROMISED') {
      await this.redis.del(`sess:${txOutcome.familyId}`);
      throw txOutcome.rejection;
    }

    if (txOutcome.kind === 'REJECTED') {
      throw txOutcome.rejection;
    }

    const accessToken = await this.signAccessTokenFn({
      userId: txOutcome.userId,
      role: txOutcome.role,
      sessionId: txOutcome.familyId,
      lang: txOutcome.language,
    });

    return {
      accessToken,
      refreshToken: nextRawRefreshToken,
      expiresInSec: TTLS.JWT_ACCESS_SEC,
    };
  }

  public async logout(
    authUser: AuthUser,
    body: LogoutBody,
    ctx: Pick<AuthRequestContext, 'now'>,
  ): Promise<LogoutResponse> {
    const now = this.resolveNow(ctx);

    await this.prisma.$transaction(async (tx) => {
      if (body.allDevices) {
        await tx.refreshToken.updateMany({
          where: {
            userId: authUser.userId,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
            revokeReason: 'LOGOUT_ALL',
          },
        });
      } else {
        const familyIdsToRevoke = new Set<string>();
        if (UUID_REGEX.test(authUser.sessionId)) {
          familyIdsToRevoke.add(authUser.sessionId);
        }

        if (body.refreshToken && body.refreshToken.trim().length > 0) {
          const presentedHash = hashRefreshToken(
            this.config.JWT_REFRESH_PEPPER,
            body.refreshToken.trim(),
          );
          const matchingToken = await tx.refreshToken.findUnique({
            where: { tokenHash: presentedHash },
          });
          if (matchingToken && matchingToken.userId === authUser.userId) {
            familyIdsToRevoke.add(matchingToken.familyId);
          }
        }

        if (familyIdsToRevoke.size > 0) {
          await tx.refreshToken.updateMany({
            where: {
              userId: authUser.userId,
              familyId: { in: [...familyIdsToRevoke] },
              revokedAt: null,
            },
            data: {
              revokedAt: now,
              revokeReason: 'LOGOUT',
            },
          });
        }
      }

      if (body.deviceId && body.deviceId.trim().length > 0) {
        const trimmedDevice = body.deviceId.trim();
        await tx.device.updateMany({
          where: {
            userId: authUser.userId,
            revokedAt: null,
            OR: [
              { deviceKey: trimmedDevice },
              ...(UUID_REGEX.test(trimmedDevice) ? [{ id: trimmedDevice }] : []),
            ],
          },
          data: {
            pushEnabled: false,
            revokedAt: now,
          },
        });
      }
    });

    if (UUID_REGEX.test(authUser.sessionId)) {
      await this.redis.del(`sess:${authUser.sessionId}`);
    }

    return {
      loggedOut: true,
    };
  }
}
