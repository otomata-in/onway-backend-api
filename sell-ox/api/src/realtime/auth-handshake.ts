import {
  type RtAckResponse,
  RtAuthRefreshPayloadSchema,
  type UserRole,
  rtUserRoom,
} from '@sellox/contracts';
import type { Socket } from 'socket.io';
import { ApiHttpError } from '../plugins/error-handler.js';
import { verifyAccessToken } from '../plugins/auth.js';
import type { RedisLike } from '../plugins/redis.js';

export const PRESENCE_TTL_SEC = 90;

export interface RtSocketData {
  userId?: string;
  role?: UserRole;
  sessionId?: string;
  tokenExp?: number;
}

export interface RtAuthDeps {
  readonly jwtAccessSecret: string;
  readonly jwtAccessSecretPrevious?: string | undefined;
  readonly redis?: RedisLike | undefined;
  readonly checkUserActive?:
    | ((userId: string) => Promise<boolean>)
    | undefined;
  readonly currentDate?: (() => Date) | undefined;
}

export function presenceRedisKey(userId: string): string {
  return `presence:${userId}`;
}

export function extractHandshakeToken(socket: Socket): string | null {
  const auth = socket.handshake.auth as Record<string, unknown> | undefined;
  const rawToken = auth?.token;
  if (typeof rawToken === 'string' && rawToken.trim().length > 0) {
    return rawToken.trim();
  }
  return null;
}

function mapVerifyErrorCode(err: unknown): 'TOKEN_EXPIRED' | 'UNAUTHORIZED' {
  if (err instanceof ApiHttpError && err.code === 'TOKEN_EXPIRED') {
    return 'TOKEN_EXPIRED';
  }
  return 'UNAUTHORIZED';
}

/**
 * Socket.IO `/rt` handshake authentication middleware (`00 §9`, `04 §4.2`).
 * - Verifies 15-min JWT access token from `handshake.auth.token`
 * - Rejects missing/invalid tokens with `UNAUTHORIZED`, expired with `TOKEN_EXPIRED`
 * - Verifies user account is active (when `checkUserActive` supplied), else `FORBIDDEN`
 * - Auto-joins canonical `user:{userId}` room and sets Redis presence TTL (`90s`)
 */
export function createRtAuthMiddleware(deps: RtAuthDeps) {
  return async (
    socket: Socket,
    next: (err?: Error) => void,
  ): Promise<void> => {
    const token = extractHandshakeToken(socket);
    if (!token) {
      next(new Error('UNAUTHORIZED'));
      return;
    }

    let user: Awaited<ReturnType<typeof verifyAccessToken>>;
    try {
      user = await verifyAccessToken(token, {
        activeSecret: deps.jwtAccessSecret,
        ...(deps.jwtAccessSecretPrevious !== undefined
          ? { previousSecret: deps.jwtAccessSecretPrevious }
          : {}),
        ...(deps.currentDate !== undefined
          ? { currentDate: deps.currentDate() }
          : {}),
      });
    } catch (err) {
      next(new Error(mapVerifyErrorCode(err)));
      return;
    }

    if (deps.checkUserActive) {
      let isActive = false;
      try {
        isActive = await deps.checkUserActive(user.userId);
      } catch {
        next(new Error('FORBIDDEN'));
        return;
      }
      if (!isActive) {
        next(new Error('FORBIDDEN'));
        return;
      }
    }

    const data = socket.data as RtSocketData;
    data.userId = user.userId;
    data.role = user.role;
    data.sessionId = user.sessionId;
    data.tokenExp = Math.floor((deps.currentDate?.() ?? new Date()).getTime() / 1000) + 900;

    await socket.join(rtUserRoom(user.userId));

    if (deps.redis) {
      try {
        await deps.redis.set(
          presenceRedisKey(user.userId),
          '1',
          'EX',
          PRESENCE_TTL_SEC,
        );
      } catch {
        // Presence write failure must not block socket handshake
      }
    }

    next();
  };
}

/**
 * Handles mid-session `auth:refresh` JWT renewal (`04 §4.2`, `04 §4.4`) so
 * the socket remains connected when the client rotates its 15-min access token.
 */
export async function handleAuthRefresh(
  socket: Socket,
  rawPayload: unknown,
  deps: RtAuthDeps,
): Promise<RtAckResponse> {
  const parsed = RtAuthRefreshPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'auth:refresh requires a non-empty token string',
    };
  }

  const data = socket.data as RtSocketData;
  if (!data.userId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Socket is not authenticated',
    };
  }

  try {
    const verified = await verifyAccessToken(parsed.data.token, {
      activeSecret: deps.jwtAccessSecret,
      ...(deps.jwtAccessSecretPrevious !== undefined
        ? { previousSecret: deps.jwtAccessSecretPrevious }
        : {}),
      ...(deps.currentDate !== undefined
        ? { currentDate: deps.currentDate() }
        : {}),
    });

    if (verified.userId !== data.userId) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Refreshed token subject does not match authenticated socket user',
      };
    }

    data.role = verified.role;
    data.sessionId = verified.sessionId;
    data.tokenExp = Math.floor((deps.currentDate?.() ?? new Date()).getTime() / 1000) + 900;
    return { ok: true };
  } catch (err) {
    const code = mapVerifyErrorCode(err);
    return {
      ok: false,
      code,
      message:
        code === 'TOKEN_EXPIRED'
          ? 'Refreshed access token is already expired'
          : 'Invalid access token',
    };
  }
}

