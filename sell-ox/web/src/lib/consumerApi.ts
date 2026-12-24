import { ssrHeaders } from './ssrHeaders';
import type { ModeKey } from '@sellox/contracts';

// ============================================================================
// Shared Browser & SSR Consumer `/v1/*` Client + Session Vault (`@sellox/web`)
//
// DAG BOUNDARY INVARIANT (`tooling/eslint/boundaries.mjs` #10b):
// Only imports `@sellox/contracts` / `@sellox/config` / browser Web APIs.
// ============================================================================

export interface WebSessionUser {
  readonly id: string;
  readonly displayName: string;
  readonly phoneVerified: boolean;
  readonly emailVerified?: boolean;
  readonly role: 'USER' | 'MODERATOR' | 'ADMIN';
  readonly preferredLanguage?: string;
}

export interface WebAuthSession {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt?: string;
  readonly user: WebSessionUser;
}

export interface ModeVisualTheme {
  readonly key: ModeKey;
  readonly label: string;
  readonly accent: string;
  readonly softBg: string;
  readonly border: string;
}

export const MODE_THEMES: Readonly<Record<ModeKey, ModeVisualTheme>> = {
  all: { key: 'all', label: 'All Modes', accent: '#7459D9', softBg: '#F3EFFF', border: '#C4B5FD' },
  real_estate: { key: 'real_estate', label: 'Real Estate', accent: '#047857', softBg: '#ECFDF5', border: '#6EE7B7' },
  motors: { key: 'motors', label: 'Motors', accent: '#B91C1C', softBg: '#FEF2F2', border: '#FCA5A5' },
  gadgets: { key: 'gadgets', label: 'Gadgets', accent: '#4338CA', softBg: '#EEF2FF', border: '#A5B4FC' },
  appliances: { key: 'appliances', label: 'Appliances', accent: '#0369A1', softBg: '#F0F9FF', border: '#7DD3FC' },
  furniture: { key: 'furniture', label: 'Furniture', accent: '#B45309', softBg: '#FFFBEB', border: '#FCD34D' },
  fashion: { key: 'fashion', label: 'Fashion', accent: '#BE185D', softBg: '#FDF2F8', border: '#F9A8D4' },
  hobbies: { key: 'hobbies', label: 'Hobbies', accent: '#6D28D9', softBg: '#F5F3FF', border: '#C4B5FD' },
  pets: { key: 'pets', label: 'Pets', accent: '#0F766E', softBg: '#F0FDFA', border: '#5EEAD4' },
  commercial: { key: 'commercial', label: 'Commercial', accent: '#334155', softBg: '#F8FAFC', border: '#CBD5E1' },
  free: { key: 'free', label: 'Free / Giveaway', accent: '#15803D', softBg: '#F0FDF4', border: '#86EFAC' },
};

const AUTH_STORAGE_KEY = 'sellox_web_auth_v1';
const COMPARE_STORAGE_KEY = 'sellox_web_compare_ids_v1';
const AUTH_EVENT_NAME = 'sellox:web-auth-changed';
const COMPARE_EVENT_NAME = 'sellox:web-compare-changed';

export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Resolves the API base URL:
 * - In the browser: uses `NEXT_PUBLIC_API_BASE_URL` if set, otherwise `''` (same-origin relative `/v1/*` routed via nginx).
 * - On the server (SSR): uses `SELLOX_API_BASE_URL` or `API_INTERNAL_BASE_URL` or `http://127.0.0.1:4100`.
 */
export function resolveConsumerApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const pub = process.env['NEXT_PUBLIC_API_BASE_URL'];
    return pub ? pub.replace(/\/+$/, '') : '';
  }
  const internal =
    process.env['SELLOX_API_BASE_URL'] ??
    process.env['API_INTERNAL_BASE_URL'] ??
    process.env['NEXT_PUBLIC_API_BASE_URL'] ??
    'http://127.0.0.1:4100';
  return internal.replace(/\/+$/, '');
}

export function readWebSession(): WebAuthSession | null {
  if (!isBrowser()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<WebAuthSession>;
    if (
      typeof parsed?.accessToken === 'string' &&
      typeof parsed?.refreshToken === 'string' &&
      parsed?.user &&
      typeof parsed.user.id === 'string'
    ) {
      return parsed as WebAuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeWebSession(session: WebAuthSession | null): void {
  if (!isBrowser()) {
    return;
  }
  try {
    if (session === null) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    }
    window.dispatchEvent(new CustomEvent(AUTH_EVENT_NAME));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeWebSession(onChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(AUTH_EVENT_NAME, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(AUTH_EVENT_NAME, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function readCompareIds(): string[] {
  if (!isBrowser()) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((x): x is string => typeof x === 'string').slice(0, 4);
  } catch {
    return [];
  }
}

export function toggleCompareId(listingId: string): string[] {
  const current = readCompareIds();
  const next = current.includes(listingId)
    ? current.filter((id) => id !== listingId)
    : [...current, listingId].slice(-4);
  if (isBrowser()) {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(COMPARE_EVENT_NAME));
  }
  return next;
}

export function clearCompareIds(): void {
  if (isBrowser()) {
    window.localStorage.removeItem(COMPARE_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(COMPARE_EVENT_NAME));
  }
}

export function subscribeCompareIds(onChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(COMPARE_EVENT_NAME, onChange);
  return () => window.removeEventListener(COMPARE_EVENT_NAME, onChange);
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatInr(amountInr: number | null | undefined): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) {
    return '₹0';
  }
  if (amountInr === 0) {
    return 'Free';
  }
  return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
}

export function formatCompactInr(amountInr: number): string {
  if (amountInr === 0) {
    return 'Free';
  }
  if (amountInr >= 10_000_000) {
    return `₹${(amountInr / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (amountInr >= 100_000) {
    return `₹${(amountInr / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  if (amountInr >= 1_000) {
    return `₹${Math.round(amountInr / 1_000)}k`;
  }
  return `₹${amountInr}`;
}

export class ConsumerApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: readonly unknown[];

  public constructor(params: {
    readonly status: number;
    readonly code: string;
    readonly message: string;
    readonly details?: readonly unknown[];
  }) {
    super(params.message);
    this.name = 'ConsumerApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
  }
}

let inflightRefresh: Promise<WebAuthSession | null> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<WebAuthSession | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }
  const current = readWebSession();
  if (!current?.refreshToken) {
    return null;
  }
  inflightRefresh = (async () => {
    try {
      const base = resolveConsumerApiBaseUrl();
      const res = await fetch(`${base}/v1/auth/refresh`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) {
        writeWebSession(null);
        return null;
      }
      const json = (await res.json()) as {
        data?: {
          accessToken?: string;
          refreshToken?: string;
          expiresAt?: string;
          user?: WebSessionUser;
        };
      };
      if (!json.data?.accessToken || !json.data?.refreshToken) {
        writeWebSession(null);
        return null;
      }
      const updated: WebAuthSession = {
        accessToken: json.data.accessToken,
        refreshToken: json.data.refreshToken,
        ...(json.data.expiresAt ? { expiresAt: json.data.expiresAt } : {}),
        user: json.data.user ?? current.user,
      };
      writeWebSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();
  return inflightRefresh;
}

export interface ApiFetchOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly query?: Readonly<Record<string, string | number | boolean | undefined | null>>;
  readonly body?: unknown;
  readonly auth?: boolean;
  readonly idempotencyKey?: string;
  readonly acceptLanguage?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
}

/**
 * Calls a Sell-Ox `/v1/*` endpoint, unwrapping `{ data }` and automatically
 * refreshing expired JWT access tokens once on HTTP 401 in the browser.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const base = resolveConsumerApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  let fullUrl = `${base}${cleanPath}`;

  if (options.query) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== null && String(v) !== '') {
        sp.set(k, String(v));
      }
    }
    const qs = sp.toString();
    if (qs) {
      fullUrl += `${fullUrl.includes('?') ? '&' : '?'}${qs}`;
    }
  }

  const execute = async (tokenOverride?: string): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(method === 'GET' ? ssrHeaders() : {}),
      ...(options.headers ?? {}),
    };
    const session = readWebSession();
    const token = tokenOverride ?? (options.auth !== false ? session?.accessToken : undefined);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (options.acceptLanguage) {
      headers['Accept-Language'] = options.acceptLanguage;
    }
    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    } else if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      headers['Idempotency-Key'] = generateIdempotencyKey();
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
    try {
      return await fetch(fullUrl, {
        method,
        headers,
        signal: controller.signal,
        cache: 'no-store',
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let res = await execute();
  if (res.status === 401 && isBrowser() && options.auth !== false && readWebSession()?.refreshToken) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed?.accessToken) {
      res = await execute(refreshed.accessToken);
    }
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text.trim().length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new ConsumerApiError({
        status: res.status,
        code: 'INVALID_JSON',
        message: `Invalid JSON response (${res.status}) from ${method} ${cleanPath}`,
      });
    }
  }

  if (!res.ok) {
    const errObj =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? (parsed as { error?: { code?: string; message?: string; details?: unknown[] } }).error
        : undefined;
    throw new ConsumerApiError({
      status: res.status,
      code: errObj?.code ?? `HTTP_${res.status}`,
      message: errObj?.message ?? `Request failed (${res.status})`,
      details: errObj?.details ?? [],
    });
  }

  if (parsed && typeof parsed === 'object' && 'data' in parsed) {
    return (parsed as { data: T }).data;
  }
  return parsed as T;
}

