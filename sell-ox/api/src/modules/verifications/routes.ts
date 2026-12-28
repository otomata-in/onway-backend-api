import { TTLS } from '@sellox/config';
import {
  EmailVerificationRequestBodySchema,
  EmailVerificationRequestResponseSchema,
  EmailVerificationVerifyBodySchema,
  VerificationRecordDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { constantTimeTokenEquals } from '../../plugins/auth.js';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  createOtpProvider,
  generateOtpCode,
  hashOtpCode,
  isOtpBypassMatch,
  maskEmail,
  maskPhoneE164,
} from '../auth/otpProvider.js';
import { dispatchNotification } from '../notifications/dispatcher.js';
import { dealerVerificationRoutes } from './dealer.js';
import { sendEmailOtp } from './emailProvider.js';

export interface VerificationsRoutesOptions {
  readonly onEmailOtpDispatch?: (record: {
    readonly challengeId: string;
    readonly userId: string;
    readonly email: string;
    readonly code: string;
    readonly expiresAt: string;
  }) => void;
  readonly now?: () => Date;
}

const VERIFICATION_EMAIL_PURPOSE = 'VERIFY_EMAIL';
const VERIFICATION_PHONE_PURPOSE = 'VERIFY_PHONE';
const EMAIL_VERIFY_TRUST_SCORE_BONUS = 5;

const PhoneVerificationRequestBodySchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{9,14}$/, 'Phone number must be in E.164 format (e.g. +919876543210)'),
});

const PhoneVerificationRequestResponseSchema = z.object({
  challengeId: z.string().uuid(),
  expiresAt: z.string().datetime(),
  resendAfterSec: z.number().int().nonnegative(),
  maskedPhone: z.string().min(3),
});

const PhoneVerificationVerifyBodySchema = z.object({
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

function isPrismaUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 'P2002'
  );
}

/**
 * Trust & Verification Routes (`P1-API-08`, `DEC-001 REC-03`, `04 §2.9`):
 * - `GET /v1/me/verifications`
 * - `POST /v1/verification/email/request`
 * - `POST /v1/verification/email/verify`
 * - `POST /v1/verification/phone/request`
 * - `POST /v1/verification/phone/verify`
 * - `POST /v1/verification/dealer/submit` (via `dealerVerificationRoutes`)
 * - `GET /v1/verification/dealer/status` (via `dealerVerificationRoutes`)
 */
const verificationsRoutes: FastifyPluginAsync<VerificationsRoutesOptions> = async (
  app: FastifyInstance,
  opts: VerificationsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const getNow = opts.now ?? (() => new Date());

  await app.register(dealerVerificationRoutes, {
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/verifications',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'List verification badges and pending challenges for the current user',
      response: {
        200: apiSuccessSchema(z.array(VerificationRecordDtoSchema)),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const records = await app.prisma.verification.findMany({
        where: { userId: req.authUser.userId },
        orderBy: { createdAt: 'desc' },
      });

      const data = records.map((v) => ({
        id: v.id,
        type: v.type,
        status: v.status,
        maskedTarget: v.maskedTarget,
        verifiedAt: v.verifiedAt ? v.verifiedAt.toISOString() : null,
        rejectedReason: v.rejectedReason,
        expiresAt: v.expiresAt ? v.expiresAt.toISOString() : null,
      }));

      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/verification/email/request',
    config: {
      rateLimit: 'RATE_AUTH_OTP',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Request a 6-digit email OTP challenge (`DEC-001 REC-03`)',
      body: EmailVerificationRequestBodySchema,
      response: {
        200: apiSuccessSchema(EmailVerificationRequestResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = getNow();
      const userId = req.authUser.userId;
      const normalizedEmail = req.body.email.trim().toLowerCase();
      const masked = maskEmail(normalizedEmail);
      const code = generateOtpCode();
      const codeHash = hashOtpCode(app.config.JWT_REFRESH_PEPPER, normalizedEmail, code);
      const expiresAt = new Date(now.getTime() + TTLS.OTP_TTL_SEC * 1000);

      // Supersede prior unconsumed VERIFY_EMAIL challenges for this user
      await app.prisma.otpChallenge.updateMany({
        where: {
          userId,
          purpose: VERIFICATION_EMAIL_PURPOSE,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      const challenge = await app.prisma.otpChallenge.create({
        data: {
          userId,
          phoneE164: normalizedEmail, // Reuses OtpChallenge target column for email verification
          codeHash,
          purpose: VERIFICATION_EMAIL_PURPOSE,
          maxAttempts: TTLS.OTP_MAX_ATTEMPTS,
          requestIp: req.ip,
          expiresAt,
        },
      });

      const existingPending = await app.prisma.verification.findFirst({
        where: {
          userId,
          type: 'EMAIL',
          status: 'PENDING',
        },
      });

      if (existingPending) {
        await app.prisma.verification.update({
          where: { id: existingPending.id },
          data: {
            maskedTarget: masked,
            expiresAt,
          },
        });
      } else {
        await app.prisma.verification.create({
          data: {
            userId,
            type: 'EMAIL',
            status: 'PENDING',
            maskedTarget: masked,
            expiresAt,
          },
        });
      }

      await sendEmailOtp({
        to: normalizedEmail,
        code,
        config: app.config,
        logger: req.log,
      });

      req.log.info(
        {
          challengeId: challenge.id,
          userId,
          maskedEmail: masked,
          expiresAt: expiresAt.toISOString(),
        },
        'email_otp_challenge_dispatched',
      );

      opts.onEmailOtpDispatch?.({
        challengeId: challenge.id,
        userId,
        email: normalizedEmail,
        code,
        expiresAt: expiresAt.toISOString(),
      });

      return {
        data: {
          challengeId: challenge.id,
          expiresAt: expiresAt.toISOString(),
          resendAfterSec: 60,
          maskedEmail: masked,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/verification/email/verify',
    config: {
      rateLimit: 'RATE_AUTH_VERIFY',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Verify a 6-digit email OTP challenge and mark EMAIL verified (`DEC-001 REC-03`)',
      body: EmailVerificationVerifyBodySchema,
      response: {
        200: apiSuccessSchema(VerificationRecordDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = getNow();
      const userId = req.authUser.userId;
      const { challengeId, code } = req.body;

      const challenge = await app.prisma.otpChallenge.findUnique({
        where: { id: challengeId },
      });

      if (
        !challenge ||
        challenge.purpose !== VERIFICATION_EMAIL_PURPOSE ||
        challenge.userId !== userId
      ) {
        throw new ApiHttpError('OTP_INVALID', 'Invalid email verification challenge');
      }

      if (challenge.consumedAt !== null || challenge.expiresAt.getTime() <= now.getTime()) {
        throw new ApiHttpError('OTP_EXPIRED', 'Email verification code has expired');
      }

      if (challenge.attempts >= challenge.maxAttempts) {
        throw new ApiHttpError(
          'OTP_TOO_MANY_ATTEMPTS',
          'Too many invalid verification attempts. Request a new code.',
        );
      }

      const expectedHash = hashOtpCode(
        app.config.JWT_REFRESH_PEPPER,
        challenge.phoneE164,
        code,
      );
      const isValid =
        constantTimeTokenEquals(expectedHash, challenge.codeHash) ||
        isOtpBypassMatch(app.config, code);

      if (!isValid) {
        await app.prisma.otpChallenge.updateMany({
          where: {
            id: challenge.id,
            consumedAt: null,
            attempts: { lt: challenge.maxAttempts },
          },
          data: { attempts: { increment: 1 } },
        });
        const nextAttempts = challenge.attempts + 1;
        const remainingAttempts = Math.max(0, challenge.maxAttempts - nextAttempts);
        if (remainingAttempts <= 0) {
          throw new ApiHttpError(
            'OTP_TOO_MANY_ATTEMPTS',
            'Too many invalid verification attempts. Request a new code.',
          );
        }
        throw new ApiHttpError('OTP_INVALID', 'Incorrect email verification code', {
          headers: {
            'X-Otp-Remaining-Attempts': remainingAttempts,
          },
          details: [
            {
              field: 'code',
              issue: `remaining_attempts:${remainingAttempts}`,
              message: `Incorrect email verification code. ${remainingAttempts} attempt(s) remaining.`,
            },
          ],
        });
      }

      const normalizedEmail = challenge.phoneE164;
      const masked = maskEmail(normalizedEmail);

      let verification: {
        id: string;
        maskedTarget: string | null;
        verifiedAt: Date | null;
      };

      try {
        verification = await app.prisma.$transaction(async (tx) => {
          // Atomic CAS consume to prevent concurrent replay
          const claimed = await tx.otpChallenge.updateMany({
            where: {
              id: challenge.id,
              userId,
              purpose: VERIFICATION_EMAIL_PURPOSE,
              consumedAt: null,
              expiresAt: { gt: now },
              attempts: { lt: challenge.maxAttempts },
            },
            data: { consumedAt: now },
          });

          if (claimed.count === 0) {
            throw new ApiHttpError(
              'OTP_EXPIRED',
              'Email verification code has expired or was already used',
            );
          }

          const currentUser = await tx.user.findUnique({
            where: { id: userId },
            select: { emailVerified: true, trustScore: true },
          });

          const nextTrustScore = currentUser
            ? currentUser.emailVerified
              ? currentUser.trustScore
              : Math.min(100, currentUser.trustScore + EMAIL_VERIFY_TRUST_SCORE_BONUS)
            : 55;

          await tx.user.update({
            where: { id: userId },
            data: {
              email: normalizedEmail,
              emailVerified: true,
              trustScore: nextTrustScore,
            },
          });

          const existing = await tx.verification.findFirst({
            where: { userId, type: 'EMAIL' },
            orderBy: { createdAt: 'desc' },
          });

          if (existing) {
            return tx.verification.update({
              where: { id: existing.id },
              data: {
                status: 'VERIFIED',
                maskedTarget: masked,
                verifiedAt: now,
                rejectedReason: null,
                expiresAt: null,
                version: { increment: 1 },
              },
            });
          }

          return tx.verification.create({
            data: {
              userId,
              type: 'EMAIL',
              status: 'VERIFIED',
              maskedTarget: masked,
              verifiedAt: now,
            },
          });
        });
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          throw new ApiHttpError(
            'CONFLICT',
            'This email address is already linked to another account',
          );
        }
        throw err;
      }

      await dispatchNotification(
        {
          prisma: app.prisma,
          broadcaster: app.realtimeBroadcaster ?? null,
          queues: app.queues ?? null,
          logger: app.log,
        },
        {
          userId,
          type: 'SYSTEM',
          titleEn: 'Email Verified',
          titleMl: 'ഇമെയിൽ പരിശോധിച്ചു',
          bodyEn: `Your email (${masked}) is now verified. You earned +5 trust score.`,
          bodyMl: `നിങ്ങളുടെ ഇമെയിൽ (${masked}) സ്ഥിരീകരിച്ചു. നിങ്ങൾക്ക് +5 ട്രസ്റ്റ് സ്കോർ ലഭിച്ചു.`,
          deepLink: 'sellox://me/verification',
          entityType: 'VERIFICATION',
          entityId: verification.id,
          dedupKey: `email_verified:${verification.id}`,
        },
      );

      return {
        data: {
          id: verification.id,
          type: 'EMAIL' as const,
          status: 'VERIFIED' as const,
          maskedTarget: verification.maskedTarget,
          verifiedAt: verification.verifiedAt
            ? verification.verifiedAt.toISOString()
            : now.toISOString(),
          rejectedReason: null,
          expiresAt: null,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/verification/phone/request',
    config: {
      rateLimit: 'RATE_AUTH_OTP',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Request a 6-digit SMS OTP to verify and link a phone number to the current user',
      body: PhoneVerificationRequestBodySchema,
      response: {
        200: apiSuccessSchema(PhoneVerificationRequestResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = getNow();
      const userId = req.authUser.userId;
      const phoneE164 = req.body.phone.trim();
      const maskedPhone = maskPhoneE164(phoneE164);

      const existingOwner = await app.prisma.user.findUnique({
        where: { phoneE164 },
        select: { id: true },
      });

      if (existingOwner && existingOwner.id !== userId) {
        throw new ApiHttpError(
          'CONFLICT',
          'This phone number is already linked to another account',
        );
      }

      const code = generateOtpCode();
      const codeHash = hashOtpCode(app.config.JWT_REFRESH_PEPPER, phoneE164, code);
      const expiresAt = new Date(now.getTime() + TTLS.OTP_TTL_SEC * 1000);

      // Supersede prior unconsumed VERIFY_PHONE challenges for this user
      await app.prisma.otpChallenge.updateMany({
        where: {
          userId,
          purpose: VERIFICATION_PHONE_PURPOSE,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      const challenge = await app.prisma.otpChallenge.create({
        data: {
          userId,
          phoneE164,
          codeHash,
          purpose: VERIFICATION_PHONE_PURPOSE,
          maxAttempts: TTLS.OTP_MAX_ATTEMPTS,
          requestIp: req.ip,
          expiresAt,
        },
      });

      const existingPending = await app.prisma.verification.findFirst({
        where: {
          userId,
          type: 'PHONE',
          status: 'PENDING',
        },
      });

      if (existingPending) {
        await app.prisma.verification.update({
          where: { id: existingPending.id },
          data: {
            maskedTarget: maskedPhone,
            expiresAt,
          },
        });
      } else {
        await app.prisma.verification.create({
          data: {
            userId,
            type: 'PHONE',
            status: 'PENDING',
            maskedTarget: maskedPhone,
            expiresAt,
          },
        });
      }

      const otpProvider = createOtpProvider(app.config, { logger: req.log });
      await otpProvider.sendOtp({
        challengeId: challenge.id,
        phoneE164,
        code,
        purpose: 'PHONE_CHANGE',
        expiresAt,
      });

      return {
        data: {
          challengeId: challenge.id,
          expiresAt: expiresAt.toISOString(),
          resendAfterSec: 60,
          maskedPhone,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/verification/phone/verify',
    config: {
      rateLimit: 'RATE_AUTH_VERIFY',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Verify a 6-digit phone OTP and link the phone number to the current user',
      body: PhoneVerificationVerifyBodySchema,
      response: {
        200: apiSuccessSchema(VerificationRecordDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = getNow();
      const userId = req.authUser.userId;
      const { challengeId, otp } = req.body;

      const challenge = await app.prisma.otpChallenge.findUnique({
        where: { id: challengeId },
      });

      if (
        !challenge ||
        challenge.purpose !== VERIFICATION_PHONE_PURPOSE ||
        challenge.userId !== userId
      ) {
        throw new ApiHttpError('OTP_INVALID', 'Invalid phone verification challenge');
      }

      if (challenge.consumedAt !== null || challenge.expiresAt.getTime() <= now.getTime()) {
        throw new ApiHttpError('OTP_EXPIRED', 'Phone verification code has expired');
      }

      if (challenge.attempts >= challenge.maxAttempts) {
        throw new ApiHttpError(
          'OTP_TOO_MANY_ATTEMPTS',
          'Too many invalid verification attempts. Request a new code.',
        );
      }

      const otpProvider = createOtpProvider(app.config, { logger: req.log });
      let isValid = false;
      if (isOtpBypassMatch(app.config, otp)) {
        isValid = true;
      } else if (otpProvider.checkOtp) {
        isValid = await otpProvider.checkOtp(challenge.phoneE164, otp);
      } else {
        const expectedHash = hashOtpCode(
          app.config.JWT_REFRESH_PEPPER,
          challenge.phoneE164,
          otp,
        );
        isValid = constantTimeTokenEquals(expectedHash, challenge.codeHash);
      }

      if (!isValid) {
        await app.prisma.otpChallenge.updateMany({
          where: {
            id: challenge.id,
            consumedAt: null,
            attempts: { lt: challenge.maxAttempts },
          },
          data: { attempts: { increment: 1 } },
        });
        const nextAttempts = challenge.attempts + 1;
        const remainingAttempts = Math.max(0, challenge.maxAttempts - nextAttempts);
        if (remainingAttempts <= 0) {
          throw new ApiHttpError(
            'OTP_TOO_MANY_ATTEMPTS',
            'Too many invalid verification attempts. Request a new code.',
          );
        }
        throw new ApiHttpError('OTP_INVALID', 'Incorrect phone verification code', {
          headers: {
            'X-Otp-Remaining-Attempts': remainingAttempts,
          },
          details: [
            {
              field: 'otp',
              issue: `remaining_attempts:${remainingAttempts}`,
              message: `Incorrect phone verification code. ${remainingAttempts} attempt(s) remaining.`,
            },
          ],
        });
      }

      const phoneE164 = challenge.phoneE164;
      const maskedPhone = maskPhoneE164(phoneE164);

      let verification: {
        id: string;
        maskedTarget: string | null;
        verifiedAt: Date | null;
      };

      try {
        verification = await app.prisma.$transaction(async (tx) => {
          // Atomic CAS consume to prevent concurrent replay
          const claimed = await tx.otpChallenge.updateMany({
            where: {
              id: challenge.id,
              userId,
              purpose: VERIFICATION_PHONE_PURPOSE,
              consumedAt: null,
              expiresAt: { gt: now },
              attempts: { lt: challenge.maxAttempts },
            },
            data: { consumedAt: now },
          });

          if (claimed.count === 0) {
            throw new ApiHttpError(
              'OTP_EXPIRED',
              'Phone verification code has expired or was already used',
            );
          }

          await tx.user.update({
            where: { id: userId },
            data: {
              phoneE164,
              phoneVerified: true,
            },
          });

          const existing = await tx.verification.findFirst({
            where: { userId, type: 'PHONE' },
            orderBy: { createdAt: 'desc' },
          });

          if (existing) {
            return tx.verification.update({
              where: { id: existing.id },
              data: {
                status: 'VERIFIED',
                maskedTarget: maskedPhone,
                verifiedAt: now,
                rejectedReason: null,
                expiresAt: null,
                version: { increment: 1 },
              },
            });
          }

          return tx.verification.create({
            data: {
              userId,
              type: 'PHONE',
              status: 'VERIFIED',
              maskedTarget: maskedPhone,
              verifiedAt: now,
            },
          });
        });
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          throw new ApiHttpError(
            'CONFLICT',
            'This phone number is already linked to another account',
          );
        }
        throw err;
      }

      await dispatchNotification(
        {
          prisma: app.prisma,
          broadcaster: app.realtimeBroadcaster ?? null,
          queues: app.queues ?? null,
          logger: app.log,
        },
        {
          userId,
          type: 'SYSTEM',
          titleEn: 'Phone Number Verified',
          titleMl: 'ഫോൺ നമ്പർ പരിശോധിച്ചു',
          bodyEn: `Your phone number (${maskedPhone}) is now verified and linked to your account.`,
          bodyMl: `നിങ്ങളുടെ ഫോൺ നമ്പർ (${maskedPhone}) സ്ഥിരീകരിച്ച് അക്കൗണ്ടുമായി ബന്ധിപ്പിച്ചു.`,
          deepLink: 'sellox://me/verification',
          entityType: 'VERIFICATION',
          entityId: verification.id,
          dedupKey: `phone_verified:${verification.id}`,
        },
      );

      return {
        data: {
          id: verification.id,
          type: 'PHONE' as const,
          status: 'VERIFIED' as const,
          maskedTarget: verification.maskedTarget,
          verifiedAt: verification.verifiedAt
            ? verification.verifiedAt.toISOString()
            : now.toISOString(),
          rejectedReason: null,
          expiresAt: null,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default verificationsRoutes;
