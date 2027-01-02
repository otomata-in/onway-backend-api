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

// ============================================================================
// Browser half of the sign-in: the short-lived access token, shared by all tabs
// ============================================================================

const SESSION_CHANGED_EVENT = 'sellox-admin-session';
const REFRESH_LOCK = 'sellox-admin-refresh';
/** Renew a little early, so a request does not expire on its way to the API. */
const RENEW_BEFORE_EXPIRY_MS = 30_000;

export function readOperatorToken(): string | null {
  return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)?.trim() || null;
}

export function writeOperatorToken(token: string | null): void {
  if (token) {
    window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  }
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

/** Also fires when another tab signs in, renews or signs out. */
export function subscribeOperatorToken(onChange: () => void): () => void {
  window.addEventListener(SESSION_CHANGED_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SESSION_CHANGED_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function isTokenFresh(token: string, nowMs: number = Date.now()): boolean {
  const segment = token.split('.')[1];
  const decoded = segment ? decodeBase64UrlToUtf8(segment) : null;
  try {
    const exp = (JSON.parse(decoded ?? '{}') as { exp?: unknown }).exp;
    return typeof exp === 'number' && exp * 1000 - nowMs > RENEW_BEFORE_EXPIRY_MS;
  } catch {
    return false;
  }
}

/**
 * Replaces `stale` with a new access token, or returns null when the session is over.
 * Refresh tokens work once: using one twice signs the operator out everywhere. The lock makes
 * tabs take turns, and a tab that waited uses the token the other one just fetched.
 */
export async function renewOperatorToken(stale: string | null): Promise<string | null> {
  const run = async (): Promise<string | null> => {
    const current = readOperatorToken();
    if (current && current !== stale && isTokenFresh(current)) {
      return current;
    }
    const res = await fetch('/api/session/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (res.status === 401) {
      writeOperatorToken(null);
      return null;
    }
    if (!res.ok) {
      throw new Error('Could not renew your session because the API did not respond. Try again.');
    }
    const { data } = (await res.json()) as { data: { accessToken: string } };
    writeOperatorToken(data.accessToken);
    return data.accessToken;
  };
  return navigator.locks ? await navigator.locks.request(REFRESH_LOCK, run) : run();
}

export async function getOperatorToken(): Promise<string | null> {
  const token = readOperatorToken();
  return token && isTokenFresh(token) ? token : renewOperatorToken(token);
}

export async function signOutOperator(): Promise<void> {
  const token = await getOperatorToken().catch(() => null);
  const res = await fetch('/api/session', {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Could not sign out. Try again.');
  }
  writeOperatorToken(null);
}

/** Only paths on this site, so a crafted link cannot send a signed-in operator elsewhere. */
export function safeNextPath(next: string | null): string {
  return next && /^(\/[\w-]+)+$/.test(next) && !next.startsWith('/login') ? next : '/';
}

/** Accepts a plain 10-digit Indian mobile number as well as the full international form. */
export function normalizeOperatorPhone(input: string): string | null {
  const compact = input.replace(/[\s()-]/g, '');
  if (/^[6-9]\d{9}$/.test(compact)) {
    return `+91${compact}`;
  }
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}
