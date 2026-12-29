import type { AdminActorIdentity } from './authGuard';

export const ADMIN_TOKEN_STORAGE_KEY = 'sellox_admin_access_token';

function decodeBase64UrlToUtf8(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    }
    return Buffer.from(padded, 'base64').toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Best-effort client-side JWT payload reader for UI role/4-eyes hints.
 * Server-side `/v1/admin/*` routes always enforce cryptographic signature & RBAC.
 */
export function decodeActorFromBearerToken(
  token: string | null | undefined,
): AdminActorIdentity | null {
  if (!token) {
    return null;
  }
  const trimmed = token.trim().replace(/^Bearer\s+/i, '');
  const parts = trimmed.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }
  const decoded = decodeBase64UrlToUtf8(parts[1]);
  if (!decoded) {
    return null;
  }
  try {
    const payload = JSON.parse(decoded) as Record<string, unknown>;
    const userId =
      typeof payload['sub'] === 'string'
        ? payload['sub']
        : typeof payload['userId'] === 'string'
          ? payload['userId']
          : null;
    const role = typeof payload['role'] === 'string' ? payload['role'] : null;
    const displayName =
      typeof payload['displayName'] === 'string'
        ? payload['displayName']
        : typeof payload['name'] === 'string'
          ? payload['name']
          : typeof payload['email'] === 'string'
            ? payload['email']
            : null;
    if (!userId && !role) {
      return null;
    }
    return {
      userId,
      role,
      displayName: displayName ?? (role ? `Operator (${role})` : 'Operator'),
    };
  } catch {
    return null;
  }
}
