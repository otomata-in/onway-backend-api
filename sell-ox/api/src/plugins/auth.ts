import crypto from 'node:crypto';
import { TTLS } from '@sellox/config';
import {
  type Language,
  LanguageSchema,
  type UserRole,
  UserRoleSchema,
} from '@sellox/contracts/core';
import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import fp from 'fastify-plugin';
import { SignJWT, errors as joseErrors, jwtVerify } from 'jose';
import { z } from 'zod';
import { ApiHttpError } from './error-handler.js';

export interface AuthUser {
  readonly userId: string;
  readonly role: UserRole;
  readonly sessionId: string;
  readonly lang?: Language;
}

export interface SignAccessTokenInput {
  readonly userId: string;
  readonly role: UserRole;
  readonly sessionId: string;
  readonly lang?: Language;
}

export interface SignAccessTokenOptions {
  readonly secret: string;
  readonly expiresInSec?: number;
  readonly nowEpochSec?: number;
  readonly kid?: string;
}

const AccessTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  role: UserRoleSchema,
  sid: z.string().min(1),
  lang: LanguageSchema.optional(),
});

const kAuthError = Symbol('sellox.authError');

interface RequestWithAuthMeta extends FastifyRequest {
  [kAuthError]?: ApiHttpError;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthUser | null;
    internalActorUserId: string | null;
  }

  interface FastifyInstance {
    authenticate: preHandlerAsyncHookHandler;
    optionalAuth: preHandlerAsyncHookHandler;
    requireRole: (...roles: readonly UserRole[]) => preHandlerAsyncHookHandler;
    internalServiceAuth: preHandlerAsyncHookHandler;
    signAccessToken: (
      input: SignAccessTokenInput,
      options?: Omit<SignAccessTokenOptions, 'secret'> & { readonly secret?: string },
    ) => Promise<string>;
  }
}

export async function signAccessToken(
  input: SignAccessTokenInput,
  options: SignAccessTokenOptions,
): Promise<string> {
  const secretBytes = new TextEncoder().encode(options.secret);
  const iat = options.nowEpochSec ?? Math.floor(Date.now() / 1000);
  const ttlSec = options.expiresInSec ?? TTLS.JWT_ACCESS_SEC;

  const jwt = new SignJWT({
    role: input.role,
    sid: input.sessionId,
    ...(input.lang !== undefined ? { lang: input.lang } : {}),
  })
    .setProtectedHeader({
      alg: 'HS256',
      typ: 'JWT',
      ...(options.kid !== undefined ? { kid: options.kid } : {}),
    })
    .setSubject(input.userId)
    .setIssuedAt(iat)
    .setExpirationTime(iat + ttlSec);

  return jwt.sign(secretBytes);
}

export interface VerifyAccessTokenOptions {
  readonly activeSecret: string;
  readonly previousSecret?: string;
  readonly currentDate?: Date;
}

export async function verifyAccessToken(
  token: string,
  options: VerifyAccessTokenOptions,
): Promise<AuthUser> {
  const activeKey = new TextEncoder().encode(options.activeSecret);
  const verifyOpts = {
    algorithms: ['HS256'],
    ...(options.currentDate !== undefined ? { currentDate: options.currentDate } : {}),
  };

  let payload: unknown;

  try {
    const verified = await jwtVerify(token, activeKey, verifyOpts);
    payload = verified.payload;
  } catch (activeErr) {
    if (activeErr instanceof joseErrors.JWTExpired) {
      throw new ApiHttpError('TOKEN_EXPIRED', 'Access token has expired', { cause: activeErr });
    }

    const canTryPrevious =
      options.previousSecret !== undefined &&
      options.previousSecret.length > 0 &&
      activeErr instanceof joseErrors.JWSSignatureVerificationFailed;

    if (!canTryPrevious) {
      throw new ApiHttpError('UNAUTHORIZED', 'Invalid access token', { cause: activeErr });
    }

    const previousKey = new TextEncoder().encode(options.previousSecret);
    try {
      const verifiedPrev = await jwtVerify(token, previousKey, verifyOpts);
      payload = verifiedPrev.payload;
    } catch (prevErr) {
      if (prevErr instanceof joseErrors.JWTExpired) {
        throw new ApiHttpError('TOKEN_EXPIRED', 'Access token has expired', { cause: prevErr });
      }
      throw new ApiHttpError('UNAUTHORIZED', 'Invalid access token', { cause: prevErr });
    }
  }

  const parsedClaims = AccessTokenClaimsSchema.safeParse(payload);
  if (!parsedClaims.success) {
    throw new ApiHttpError('UNAUTHORIZED', 'Malformed access token claims');
  }

  return {
    userId: parsedClaims.data.sub,
    role: parsedClaims.data.role,
    sessionId: parsedClaims.data.sid,
    ...(parsedClaims.data.lang !== undefined ? { lang: parsedClaims.data.lang } : {}),
  };
}

/**
 * Constant-time string comparison using fixed-width 32-byte SHA-256 digests + byte-length check
 * via `crypto.timingSafeEqual` so neither content nor secret length leaks via timing side-channels.
 */
export function constantTimeTokenEquals(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedDigest = crypto.createHash('sha256').update(providedBuf).digest();
  const expectedDigest = crypto.createHash('sha256').update(expectedBuf).digest();

  const digestsMatch = crypto.timingSafeEqual(providedDigest, expectedDigest);
  const lengthsMatch = providedBuf.byteLength === expectedBuf.byteLength;
  return digestsMatch && lengthsMatch;
}

function extractBearerToken(headerValue: string | string[] | undefined): {
  readonly present: boolean;
  readonly token: string | null;
} {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { present: false, token: null };
  }
  const match = /^Bearer\s+(\S+)$/i.exec(raw.trim());
  if (!match || !match[1]) {
    return { present: true, token: null };
  }
  return { present: true, token: match[1] };
}

export interface AuthPluginOptions {
  readonly jwtAccessSecret: string;
  readonly jwtAccessSecretPrevious?: string;
  readonly mcpInternalServiceToken: string;
  readonly currentDate?: () => Date;
}

const authPlugin = fp<AuthPluginOptions>(
  async (app: FastifyInstance, opts: AuthPluginOptions): Promise<void> => {
    const internalTokens = opts.mcpInternalServiceToken
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    app.decorateRequest('authUser', null);
    app.decorateRequest('internalActorUserId', null);

    // Passively resolve Bearer JWT during `onRequest` so downstream `preValidation` hooks
    // (such as `rate-limit`) know whether the caller is authenticated (`120` RPM) or anonymous (`60` RPM).
    app.addHook('onRequest', async (req) => {
      req.authUser = null;
      req.internalActorUserId = null;

      const bearer = extractBearerToken(req.headers.authorization);
      if (!bearer.present) {
        return;
      }

      const reqMeta = req as RequestWithAuthMeta;
      if (!bearer.token) {
        reqMeta[kAuthError] = new ApiHttpError(
          'UNAUTHORIZED',
          'Authorization header must use Bearer <token> scheme',
        );
        return;
      }

      // Personal Access Tokens (`sx_pat_*`) are authenticated separately by PAT endpoints / MCP
      if (bearer.token.startsWith('sx_pat_')) {
        reqMeta[kAuthError] = new ApiHttpError(
          'UNAUTHORIZED',
          'Personal Access Tokens cannot be used as user session JWTs on this endpoint',
        );
        return;
      }

      try {
        req.authUser = await verifyAccessToken(bearer.token, {
          activeSecret: opts.jwtAccessSecret,
          ...(opts.jwtAccessSecretPrevious !== undefined
            ? { previousSecret: opts.jwtAccessSecretPrevious }
            : {}),
          ...(opts.currentDate !== undefined ? { currentDate: opts.currentDate() } : {}),
        });
      } catch (err) {
        reqMeta[kAuthError] =
          err instanceof ApiHttpError
            ? err
            : new ApiHttpError('UNAUTHORIZED', 'Invalid access token', { cause: err });
      }
    });

    const authenticate: preHandlerAsyncHookHandler = async (
      req: FastifyRequest,
      _reply: FastifyReply,
    ): Promise<void> => {
      if (req.authUser !== null) {
        return;
      }
      const cachedErr = (req as RequestWithAuthMeta)[kAuthError];
      if (cachedErr) {
        throw cachedErr;
      }
      throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
    };

    const optionalAuth: preHandlerAsyncHookHandler = async (
      req: FastifyRequest,
      _reply: FastifyReply,
    ): Promise<void> => {
      if (req.authUser !== null) {
        return;
      }
      const bearer = extractBearerToken(req.headers.authorization);
      if (!bearer.present) {
        return;
      }
      const cachedErr = (req as RequestWithAuthMeta)[kAuthError];
      if (cachedErr) {
        throw cachedErr;
      }
      throw new ApiHttpError('UNAUTHORIZED', 'Invalid Authorization header');
    };

    const requireRole = (...allowedRoles: readonly UserRole[]): preHandlerAsyncHookHandler => {
      return async function (this: FastifyInstance, req: FastifyRequest, reply: FastifyReply): Promise<void> {
        await authenticate.call(this, req, reply);
        if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
          throw new ApiHttpError('FORBIDDEN', 'Insufficient role permissions');
        }
      };
    };

    const internalServiceAuth: preHandlerAsyncHookHandler = async (
      req: FastifyRequest,
      _reply: FastifyReply,
    ): Promise<void> => {
      const rawHeader = req.headers['x-internal-service-token'];
      const headerToken = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
      const bearerFallback = extractBearerToken(req.headers.authorization).token;
      const providedToken =
        typeof headerToken === 'string' && headerToken.trim().length > 0
          ? headerToken.trim()
          : bearerFallback;

      if (!providedToken || internalTokens.length === 0) {
        throw new ApiHttpError('UNAUTHORIZED', 'Missing internal service authentication token');
      }

      let matched = false;
      for (const expected of internalTokens) {
        if (constantTimeTokenEquals(providedToken, expected)) {
          matched = true;
        }
      }

      if (!matched) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid internal service authentication token');
      }

      const rawActor = req.headers['x-act-as-user-id'];
      const actorHeader = Array.isArray(rawActor) ? rawActor[0] : rawActor;
      if (typeof actorHeader === 'string' && actorHeader.trim().length > 0) {
        req.internalActorUserId = actorHeader.trim();
      }
    };

    app.decorate('authenticate', authenticate);
    app.decorate('optionalAuth', optionalAuth);
    app.decorate('requireRole', requireRole);
    app.decorate('internalServiceAuth', internalServiceAuth);
    app.decorate('signAccessToken', async (input, tokenOpts) => {
      return signAccessToken(input, {
        secret: tokenOpts?.secret ?? opts.jwtAccessSecret,
        ...(tokenOpts?.expiresInSec !== undefined ? { expiresInSec: tokenOpts.expiresInSec } : {}),
        ...(tokenOpts?.nowEpochSec !== undefined ? { nowEpochSec: tokenOpts.nowEpochSec } : {}),
        ...(tokenOpts?.kid !== undefined ? { kid: tokenOpts.kid } : {}),
      });
    });
  },
  {
    name: 'sellox-auth',
  },
);

export default authPlugin;
