import { UserRoleSchema, type ErrorCode, type UserRole } from '@sellox/contracts';
import { z } from 'zod';

// ============================================================================
// Admin Console RBAC Guard & Elevation Policy (`P3-ADM-01`, `04 §2.14`, `09 §12.2`)
//
// SECURITY INVARIANTS:
// 1. Anonymous / unauthenticated callers are rejected with `401 UNAUTHORIZED`
//    and redirected to `/login`.
// 2. Standard `USER` accounts are strictly rejected with `403 FORBIDDEN` and
//    zero admin data is rendered.
// 3. Only `ADMIN` (never `MODERATOR`) may overturn a Tier 4 permanent ban,
//    suspend another `MODERATOR`, edit `/geography` service boundaries, or
//    publish `/schemas` category schema mutations.
// ============================================================================

export const ADMIN_SESSION_COOKIE_NAME = 'sellox_admin_session';

export const AdminActorSessionSchema = z.object({
  userId: z.string().uuid(),
  displayName: z.string().trim().min(1).max(80),
  role: UserRoleSchema,
  accessToken: z.string().trim().min(10),
});
export type AdminActorSession = z.infer<typeof AdminActorSessionSchema>;

export interface AdminActorIdentity {
  readonly userId?: string | null;
  readonly displayName?: string | null;
  readonly role?: UserRole | string | null;
}

export interface EvaluateAdminAccessOptions {
  readonly requireAdminOnly?: boolean;
  readonly loginPath?: string;
}

export type AdminAccessDecision =
  | {
      readonly allowed: true;
      readonly statusCode: 200;
      readonly actorRole: 'MODERATOR' | 'ADMIN';
      readonly actorId: string;
      readonly redirectTo: null;
    }
  | {
      readonly allowed: false;
      readonly statusCode: 401 | 403;
      readonly code: Extract<ErrorCode, 'UNAUTHORIZED' | 'FORBIDDEN'>;
      readonly actorRole: UserRole | null;
      readonly redirectTo: string | null;
      readonly reason: string;
    };

export class AdminRbacError extends Error {
  public readonly statusCode: 401 | 403;
  public readonly code: Extract<ErrorCode, 'UNAUTHORIZED' | 'FORBIDDEN'>;
  public readonly redirectTo: string | null;

  public constructor(params: {
    statusCode: 401 | 403;
    code: Extract<ErrorCode, 'UNAUTHORIZED' | 'FORBIDDEN'>;
    message: string;
    redirectTo?: string | null;
  }) {
    super(params.message);
    this.name = 'AdminRbacError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.redirectTo = params.redirectTo ?? null;
  }
}

/**
 * Evaluates RBAC access for any Admin Console route or action.
 * - Unauthenticated / invalid actor -> `401 UNAUTHORIZED` (`redirectTo: '/login'`)
 * - `role === 'USER'` -> `403 FORBIDDEN` (`redirectTo: null`, renders 403 gate)
 * - `requireAdminOnly && role !== 'ADMIN'` -> `403 FORBIDDEN`
 * - `MODERATOR` | `ADMIN` -> `200` allowed
 */
export function evaluateAdminAccess(
  actor: AdminActorIdentity | null | undefined,
  options: EvaluateAdminAccessOptions = {},
): AdminAccessDecision {
  const loginPath = options.loginPath ?? '/login';

  if (!actor || !actor.userId || actor.userId.trim().length === 0 || !actor.role) {
    return {
      allowed: false,
      statusCode: 401,
      code: 'UNAUTHORIZED',
      actorRole: null,
      redirectTo: loginPath,
      reason: 'Authentication required. Please sign in with a Moderator or Admin account.',
    };
  }

  const parsedRole = UserRoleSchema.safeParse(actor.role);
  if (!parsedRole.success) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'FORBIDDEN',
      actorRole: null,
      redirectTo: null,
      reason: 'Unrecognized role claim on session token.',
    };
  }

  const role = parsedRole.data;
  if (role === 'USER') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'FORBIDDEN',
      actorRole: 'USER',
      redirectTo: null,
      reason: '403 FORBIDDEN — Standard USER accounts cannot access the Sell-Ox Admin Console.',
    };
  }

  if (options.requireAdminOnly && role !== 'ADMIN') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'FORBIDDEN',
      actorRole: role,
      redirectTo: null,
      reason: '403 FORBIDDEN — Strict ADMIN elevation is required for this governance operation.',
    };
  }

  return {
    allowed: true,
    statusCode: 200,
    actorRole: role,
    actorId: actor.userId,
    redirectTo: null,
  };
}

export function assertModeratorOrAdmin(
  actor: AdminActorIdentity | null | undefined,
): { readonly actorId: string; readonly actorRole: 'MODERATOR' | 'ADMIN' } {
  const decision = evaluateAdminAccess(actor, { requireAdminOnly: false });
  if (!decision.allowed) {
    throw new AdminRbacError({
      statusCode: decision.statusCode,
      code: decision.code,
      message: decision.reason,
      redirectTo: decision.redirectTo,
    });
  }
  return {
    actorId: decision.actorId,
    actorRole: decision.actorRole,
  };
}

export function assertAdminOnly(
  actor: AdminActorIdentity | null | undefined,
): { readonly actorId: string; readonly actorRole: 'ADMIN' } {
  const decision = evaluateAdminAccess(actor, { requireAdminOnly: true });
  if (!decision.allowed) {
    throw new AdminRbacError({
      statusCode: decision.statusCode,
      code: decision.code,
      message: decision.reason,
      redirectTo: decision.redirectTo,
    });
  }
  return {
    actorId: decision.actorId,
    actorRole: 'ADMIN',
  };
}

/**
 * Tier 4 permanent suspension overturns (`durationDays === null` / `isTier4PermanentBan === true`)
 * strictly require `UserRole.ADMIN` (`09 §12.4 #3`, `09 §12.7 #1`).
 */
export function canOverturnTier4Suspension(
  actor: AdminActorIdentity | null | undefined,
  isTier4PermanentBan: boolean,
): boolean {
  const access = evaluateAdminAccess(actor, {
    requireAdminOnly: isTier4PermanentBan,
  });
  return access.allowed;
}

/**
 * Geography service boundary edits (`/geography`) and live category schema rollout (`/schemas`)
 * require `UserRole.ADMIN`.
 */
export function canEditPlatformGovernance(
  actor: AdminActorIdentity | null | undefined,
): boolean {
  return evaluateAdminAccess(actor, { requireAdminOnly: true }).allowed;
}

/**
 * Parses a serialized cookie/env session JSON payload safely with Zod.
 * Never trusts malformed payloads; returns `null` if invalid.
 */
export function parseAdminSessionCookie(
  rawValue: string | undefined | null,
): AdminActorSession | null {
  if (!rawValue || rawValue.trim().length === 0) {
    return null;
  }
  try {
    const decoded = rawValue.startsWith('{')
      ? rawValue
      : Buffer.from(rawValue, 'base64url').toString('utf8');
    const parsedJson: unknown = JSON.parse(decoded);
    const result = AdminActorSessionSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * Resolves an `AdminActorSession` from cookie value or optional environment preview defaults
 * so Server Components can render deterministically in SSR, staging, and local dev (`port 4300`).
 */
export function resolveServerAdminActor(
  cookieValue?: string | null,
  env: Readonly<Record<string, string | undefined>> = process.env,
): AdminActorSession | null {
  const fromCookie = parseAdminSessionCookie(cookieValue);
  if (fromCookie) {
    return fromCookie;
  }

  const envUserId = env['SELLOX_ADMIN_ACTOR_ID'];
  const envRole = env['SELLOX_ADMIN_ACTOR_ROLE'];
  const envToken = env['SELLOX_ADMIN_ACCESS_TOKEN'];
  if (envUserId && envRole && envToken) {
    const candidate = AdminActorSessionSchema.safeParse({
      userId: envUserId,
      displayName: env['SELLOX_ADMIN_DISPLAY_NAME'] ?? 'Trust & Safety Ops',
      role: envRole,
      accessToken: envToken,
    });
    if (candidate.success) {
      return candidate.data;
    }
  }

  return null;
}
