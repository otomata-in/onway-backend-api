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
  generateOtpCode,
  hashOtpCode,
  isOtpBypassMatch,
  maskEmail,
} from '../auth/otpProvider.js';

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

/**
 * Trust & Verification Routes (`P1-API-08`, `DEC-001 REC-03`, `04 §2.9`):
 * - `GET /v1/me/verifications`
 * - `POST /v1/verification/email/request`
 * - `POST /v1/verification/email/verify`
 */
const verificationsRoutes: FastifyPluginAsync<VerificationsRoutesOptions> = async (
  app: FastifyInstance,
  opts: VerificationsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const getNow = opts.now ?? (() => new Date());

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
      const normalizedEmail = req.body.email.trim().toLowerCase();
      const masked = maskEmail(normalizedEmail);
      const code = generateOtpCode();
      const codeHash = hashOtpCode(app.config.JWT_REFRESH_PEPPER, normalizedEmail, code);
      const expiresAt = new Date(now.getTime() + TTLS.OTP_TTL_SEC * 1000);

      const challenge = await app.prisma.otpChallenge.create({
        data: {
          userId: req.authUser.userId,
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
          userId: req.authUser.userId,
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
            userId: req.authUser.userId,
            type: 'EMAIL',
            status: 'PENDING',
            maskedTarget: masked,
            expiresAt,
          },
        });
      }

      req.log.info(
        {
          challengeId: challenge.id,
          userId: req.authUser.userId,
          maskedEmail: masked,
          expiresAt: expiresAt.toISOString(),
        },
        'email_otp_challenge_dispatched',
      );

      opts.onEmailOtpDispatch?.({
        challengeId: challenge.id,
        userId: req.authUser.userId,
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
        const nextAttempts = challenge.attempts + 1;
        await app.prisma.otpChallenge.update({
          where: { id: challenge.id },
          data: { attempts: nextAttempts },
        });
        if (nextAttempts >= challenge.maxAttempts) {
          throw new ApiHttpError(
            'OTP_TOO_MANY_ATTEMPTS',
            'Too many invalid verification attempts. Request a new code.',
          );
        }
        throw new ApiHttpError('OTP_INVALID', 'Incorrect email verification code');
      }

      const normalizedEmail = challenge.phoneE164;
      const masked = maskEmail(normalizedEmail);

      const verification = await app.prisma.$transaction(async (tx) => {
        await tx.otpChallenge.update({
          where: { id: challenge.id },
          data: { consumedAt: now },
        });

        await tx.user.update({
          where: { id: userId },
          data: {
            email: normalizedEmail,
            emailVerified: true,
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

      return {
        data: {
          id: verification.id,
          type: 'EMAIL' as const,
          status: 'VERIFIED' as const,
          maskedTarget: verification.maskedTarget,
          verifiedAt: verification.verifiedAt ? verification.verifiedAt.toISOString() : now.toISOString(),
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
