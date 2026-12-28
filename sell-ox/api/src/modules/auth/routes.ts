import { TTLS } from '@sellox/config';
import {
  AuthSessionResponseSchema,
  GoogleAuthBodySchema,
  LogoutBodySchema,
  LogoutResponseSchema,
  OtpRequestBodySchema,
  OtpRequestResponseSchema,
  OtpVerifyBodySchema,
  RefreshBodySchema,
  RefreshResponseSchema,
} from '@sellox/contracts';
import { apiSuccessSchema } from '@sellox/contracts/core';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  type GoogleTokenVerifier,
  JwksGoogleTokenVerifier,
} from './googleVerifier.js';
import {
  type DispatchedOtpRecord,
  type OtpProviderAdapter,
  createOtpProvider,
  hashOtpCode,
} from './otpProvider.js';
import {
  type AppReviewAccountConfig,
  AuthService,
  resolveAppReviewAccount,
} from './service.js';

export interface AuthRoutesOptions {
  readonly otpProvider?: OtpProviderAdapter;
  readonly onConsoleOtpDispatch?: (record: DispatchedOtpRecord) => void;
  readonly googleVerifier?: GoogleTokenVerifier;
  readonly appReviewAccount?: AppReviewAccountConfig;
  readonly now?: () => Date;
}

const OptionalLogoutBodySchema = LogoutBodySchema.optional().transform(
  (val) => val ?? { allDevices: false },
);

const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (
  app: FastifyInstance,
  opts: AuthRoutesOptions,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  const otpProvider =
    opts.otpProvider ??
    createOtpProvider(app.config, {
      logger: app.log,
      ...(opts.onConsoleOtpDispatch !== undefined
        ? { onConsoleDispatch: opts.onConsoleOtpDispatch }
        : {}),
    });

  const googleVerifier =
    opts.googleVerifier ??
    new JwksGoogleTokenVerifier({
      clientIds: app.config.GOOGLE_OAUTH_CLIENT_IDS,
    });

  const appReviewAccount =
    opts.appReviewAccount ?? resolveAppReviewAccount(app.config);

  const service = new AuthService({
    config: app.config,
    prisma: app.prisma,
    redis: app.redis,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    otpProvider,
    googleVerifier,
    signAccessToken: (input) => app.signAccessToken(input),
    logger: app.log,
    ...(appReviewAccount !== undefined ? { appReviewAccount } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/auth/otp/request',
    config: {
      rateLimit: {
        bucket: 'RATE_AUTH_OTP',
        anonLimit: 10,
        authLimit: 10,
      },
    },
    schema: {
      tags: ['Auth'],
      summary: 'Request a 6-digit phone OTP challenge',
      body: OtpRequestBodySchema,
      response: {
        200: apiSuccessSchema(OtpRequestResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');

      // Per-phone Redis sliding-window rate check (`3 req / 15m`) paired with DB `authSessionMachine` guard
      const phoneKeyDigest = hashOtpCode(
        app.config.JWT_REFRESH_PEPPER,
        req.body.phone,
        'rate_guard',
      );
      const phoneRate = await app.consumeRateLimit({
        bucket: 'RATE_AUTH_OTP_PHONE',
        identifier: `phone:${phoneKeyDigest}`,
        limit: TTLS.OTP_MAX_REQ_15M,
        windowSec: TTLS.OTP_WINDOW_SEC,
      });

      if (!phoneRate.allowed) {
        throw new ApiHttpError(
          'OTP_TOO_MANY_ATTEMPTS',
          `Maximum ${TTLS.OTP_MAX_REQ_15M} OTP requests per 15 minutes exceeded for this phone number`,
          {
            headers: {
              'Retry-After': phoneRate.resetSec,
            },
          },
        );
      }

      const rawUa = req.headers['user-agent'];
      const userAgent = Array.isArray(rawUa) ? rawUa[0] : rawUa;

      const data = await service.requestOtp(req.body, {
        requestId: req.requestId,
        ipAddress: req.ip || '127.0.0.1',
        ...(typeof userAgent === 'string' && userAgent.length > 0
          ? { userAgent }
          : {}),
        locale: req.locale,
      });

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
    url: '/v1/auth/otp/verify',
    config: {
      rateLimit: 'RATE_AUTH_VERIFY',
    },
    schema: {
      tags: ['Auth'],
      summary: 'Verify a 6-digit phone OTP and issue access + rotating refresh tokens',
      body: OtpVerifyBodySchema,
      response: {
        200: apiSuccessSchema(AuthSessionResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const rawUa = req.headers['user-agent'];
      const userAgent = Array.isArray(rawUa) ? rawUa[0] : rawUa;

      const data = await service.verifyOtp(req.body, {
        requestId: req.requestId,
        ipAddress: req.ip || '127.0.0.1',
        ...(typeof userAgent === 'string' && userAgent.length > 0
          ? { userAgent }
          : {}),
        locale: req.locale,
      });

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
    url: '/v1/auth/google',
    config: {
      rateLimit: 'RATE_AUTH_VERIFY',
    },
    schema: {
      tags: ['Auth'],
      summary: 'Authenticate with a Google OAuth ID token',
      body: GoogleAuthBodySchema,
      response: {
        200: apiSuccessSchema(AuthSessionResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const rawUa = req.headers['user-agent'];
      const userAgent = Array.isArray(rawUa) ? rawUa[0] : rawUa;

      const data = await service.authenticateGoogle(req.body, {
        requestId: req.requestId,
        ipAddress: req.ip || '127.0.0.1',
        ...(typeof userAgent === 'string' && userAgent.length > 0
          ? { userAgent }
          : {}),
        locale: req.locale,
      });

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
    url: '/v1/auth/refresh',
    config: {
      rateLimit: 'RATE_AUTH_VERIFY',
    },
    schema: {
      tags: ['Auth'],
      summary: 'Rotate refresh token and issue a fresh 15-minute access JWT',
      body: RefreshBodySchema,
      response: {
        200: apiSuccessSchema(RefreshResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const rawUa = req.headers['user-agent'];
      const userAgent = Array.isArray(rawUa) ? rawUa[0] : rawUa;

      const data = await service.refreshSession(req.body, {
        requestId: req.requestId,
        ipAddress: req.ip || '127.0.0.1',
        ...(typeof userAgent === 'string' && userAgent.length > 0
          ? { userAgent }
          : {}),
        locale: req.locale,
      });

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
    url: '/v1/auth/logout',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Auth'],
      summary: 'Revoke current refresh token family (or all user sessions) and detach push device',
      body: OptionalLogoutBodySchema,
      response: {
        200: apiSuccessSchema(LogoutResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await service.logout(req.authUser, req.body, {});
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default authRoutes;
