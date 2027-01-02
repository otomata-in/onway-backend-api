import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeSignInError } from '../src/app/login/loginModel';
import { AdminApiHttpError, createAdminApiClient } from '../src/lib/apiClient';
import {
  getOperatorToken,
  isTokenFresh,
  normalizeOperatorPhone,
  readOperatorToken,
  renewOperatorToken,
  safeNextPath,
  signOutOperator,
  writeOperatorToken,
} from '../src/lib/operatorSession';
import { refresh, signIn, signOut } from '../src/lib/sessionServer';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const CHALLENGE = '22222222-2222-4222-8222-222222222222';

function jwt(role: string, expiresInSec = 900, mark = ''): string {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expiresInSec;
  return `${part({ alg: 'HS256' })}.${part({ sub: USER_ID, role, exp, mark })}.sig`;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const calledPaths = () => fetchMock.mock.calls.map(([url]) => url.replace(/^https?:\/\/[^/]+/, ''));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('session routes', () => {
  const request = (options: { cookie?: string; bearer?: string; body?: unknown; type?: string } = {}) =>
    new NextRequest('http://localhost:4300/api/session', {
      method: 'POST',
      headers: {
        'Content-Type': options.type ?? 'application/json',
        ...(options.cookie ? { Cookie: `sellox_admin_refresh=${options.cookie}` } : {}),
        ...(options.bearer ? { Authorization: `Bearer ${options.bearer}` } : {}),
      },
      body: JSON.stringify(options.body ?? {}),
    });

  const session = (role: string, refreshToken = 'refresh-token-number-one-000000000001') => {
    const accessToken = jwt(role);
    return {
      accessToken,
      response: json(200, {
        data: {
          accessToken,
          refreshToken,
          expiresInSec: 900,
          isNewUser: false,
          user: {
            id: USER_ID,
            displayName: 'Ops',
            phone: '+919876543210',
            email: null,
            avatarUrl: null,
            role,
            status: 'ACTIVE',
            language: 'en',
            trustScore: 50,
            verifications: [],
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        },
        meta: { requestId: 'r1' },
      }),
    };
  };

  it('signs staff in and keeps the refresh token out of the page', async () => {
    const { accessToken, response } = session('MODERATOR');
    fetchMock.mockResolvedValueOnce(response);

    const res = await signIn(request({ body: { challengeId: CHALLENGE, otp: '123456' } }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { accessToken } });
    const cookie = res.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('sellox_admin_refresh=refresh-token-number-one');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toContain('Path=/api/session');
  });

  it('turns an ordinary account away and ends the session it just created', async () => {
    const { accessToken, response } = session('USER');
    fetchMock
      .mockResolvedValueOnce(response)
      .mockResolvedValueOnce(json(403, {}))
      .mockResolvedValueOnce(json(200, {}));

    const res = await signIn(request({ body: { challengeId: CHALLENGE, otp: '123456' } }));

    expect(res.status).toBe(403);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(JSON.stringify(await res.json())).not.toContain(accessToken);
    expect(calledPaths()).toEqual([
      '/v1/auth/otp/verify',
      '/v1/admin/dealers/me',
      '/v1/auth/logout',
    ]);
  });

  it('lets a dealer team member in, and passes on the visitor address', async () => {
    const { accessToken, response } = session('USER');
    fetchMock.mockResolvedValueOnce(response).mockResolvedValueOnce(json(200, { data: {} }));
    const req = request({ body: { challengeId: CHALLENGE, otp: '123456' } });
    req.headers.set('x-forwarded-for', '203.0.113.9');

    const res = await signIn(req);

    expect(await res.json()).toEqual({ data: { accessToken } });
    const [verify, check] = fetchMock.mock.calls.map(([, init]) => init);
    expect(new Headers(verify?.headers).get('X-Forwarded-For')).toBe('203.0.113.9');
    expect(check?.method).toBe('GET');
    expect(check?.body).toBeUndefined();
  });

  it('does not sign anyone in when the access check cannot be made', async () => {
    fetchMock.mockResolvedValueOnce(session('USER').response).mockResolvedValueOnce(json(500, {}));
    const res = await signIn(request({ body: { challengeId: CHALLENGE, otp: '123456' } }));
    expect(res.status).toBe(502);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('on refresh, ends the session of a removed member but survives a failed check', async () => {
    const rotated = () =>
      json(200, {
        data: {
          accessToken: jwt('USER'),
          refreshToken: 'refresh-token-number-two-000000000002',
          expiresInSec: 900,
        },
        meta: { requestId: 'r1' },
      });
    fetchMock
      .mockResolvedValueOnce(rotated())
      .mockResolvedValueOnce(json(403, {}))
      .mockResolvedValueOnce(json(200, {}));
    const removed = await refresh(request({ cookie: 'old' }));
    expect(removed.status).toBe(401);
    expect(removed.headers.get('set-cookie')).toContain('Max-Age=0');

    fetchMock.mockResolvedValueOnce(rotated()).mockRejectedValueOnce(new TypeError('down'));
    const kept = await refresh(request({ cookie: 'old' }));
    expect(kept.status).toBe(200);
    expect(kept.headers.get('set-cookie')).toContain('refresh-token-number-two');
  });

  it('passes a wrong-code answer through and refuses non-JSON posts', async () => {
    const error = { error: { code: 'OTP_INVALID', message: 'Wrong', details: [], requestId: 'r' } };
    fetchMock.mockResolvedValueOnce(json(400, error));
    const wrong = await signIn(request({ body: { challengeId: CHALLENGE, otp: '000000' } }));
    expect(wrong.status).toBe(400);
    expect(await wrong.json()).toEqual(error);

    expect((await signIn(request({ type: 'text/plain' }))).status).toBe(415);
    expect((await refresh(request({ type: 'text/plain', cookie: 'x' }))).status).toBe(415);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rotates the cookie on refresh', async () => {
    const accessToken = jwt('ADMIN');
    fetchMock.mockResolvedValueOnce(
      json(200, {
        data: { accessToken, refreshToken: 'refresh-token-number-two-000000000002', expiresInSec: 900 },
        meta: { requestId: 'r1' },
      }),
    );
    const res = await refresh(request({ cookie: 'refresh-token-number-one-000000000001' }));
    expect(await res.json()).toEqual({ data: { accessToken } });
    expect(res.headers.get('set-cookie')).toContain('refresh-token-number-two');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toContain('refresh-token-number-one');
  });

  it('ends the session on a refused refresh but keeps it when the API is down', async () => {
    fetchMock.mockResolvedValueOnce(json(401, {}));
    const refused = await refresh(request({ cookie: 'old' }));
    expect(refused.status).toBe(401);
    expect(refused.headers.get('set-cookie')).toContain('Max-Age=0');

    for (const status of [429, 500]) {
      fetchMock.mockResolvedValueOnce(json(status, {}));
      const down = await refresh(request({ cookie: 'old' }));
      expect(down.status).toBe(502);
      expect(down.headers.get('set-cookie')).toBeNull();
    }
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await refresh(request({ cookie: 'old' }))).status).toBe(502);
  });

  it('revokes the session and clears the cookie on sign-out', async () => {
    fetchMock.mockResolvedValueOnce(json(200, {}));
    const res = await signOut(request({ cookie: 'current', bearer: jwt('ADMIN') }));
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(calledPaths()).toEqual(['/v1/auth/logout']);
    expect(fetchMock.mock.calls[0]?.[1]?.body).toContain('"refreshToken":"current"');
  });
});

describe('browser session', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const win = Object.assign(new EventTarget(), {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    });
    vi.stubGlobal('window', win);
    // One queue, like the browser's lock shared by all tabs.
    let tail: Promise<unknown> = Promise.resolve();
    vi.stubGlobal('navigator', {
      locks: {
        request: (_name: string, run: () => Promise<unknown>) => {
          const next = tail.then(run, run);
          tail = next.catch(() => undefined);
          return next;
        },
      },
    });
  });

  it('uses a fresh token as it is and renews an expiring one', async () => {
    const fresh = jwt('ADMIN');
    writeOperatorToken(fresh);
    expect(await getOperatorToken()).toBe(fresh);
    expect(fetchMock).not.toHaveBeenCalled();

    const renewed = jwt('ADMIN', 900, 'renewed');
    writeOperatorToken(jwt('ADMIN', 10));
    fetchMock.mockResolvedValueOnce(json(200, { data: { accessToken: renewed } }));
    expect(await getOperatorToken()).toBe(renewed);
    expect(readOperatorToken()).toBe(renewed);
    expect(isTokenFresh('not-a-token')).toBe(false);
  });

  it('renews once when many requests find the token expired together', async () => {
    writeOperatorToken(jwt('ADMIN', -5));
    const renewed = jwt('ADMIN', 900, 'renewed');
    fetchMock.mockImplementation(async () => json(200, { data: { accessToken: renewed } }));
    const tokens = await Promise.all([getOperatorToken(), getOperatorToken(), getOperatorToken()]);
    expect(tokens).toEqual([renewed, renewed, renewed]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('signs out when the session is over, but not when the API is down', async () => {
    const stale = jwt('ADMIN', -5);
    writeOperatorToken(stale);
    fetchMock.mockResolvedValueOnce(json(502, {}));
    await expect(getOperatorToken()).rejects.toThrow('Could not renew');
    expect(readOperatorToken()).toBe(stale);

    fetchMock.mockResolvedValueOnce(json(401, {}));
    expect(await getOperatorToken()).toBeNull();
    expect(readOperatorToken()).toBeNull();
  });

  it('retries a refused request once with the renewed token', async () => {
    const first = jwt('ADMIN', 900, 'first');
    const second = jwt('ADMIN', 900, 'second');
    writeOperatorToken(first);
    fetchMock.mockResolvedValueOnce(json(200, { data: { accessToken: second } }));
    const sent: (string | null)[] = [];
    const client = createAdminApiClient({
      accessToken: getOperatorToken,
      onUnauthorized: renewOperatorToken,
      fetchImpl: async (_url, init) => {
        sent.push(new Headers(init?.headers).get('Authorization'));
        return json(401, {
          error: { code: 'TOKEN_EXPIRED', message: 'Expired', details: [], requestId: 'r' },
        });
      },
    });
    await expect(client.getMetrics()).rejects.toMatchObject({ status: 401 });
    expect(sent).toEqual([`Bearer ${first}`, `Bearer ${second}`]);
  });

  it('forgets the token on sign-out, and keeps it if sign-out failed', async () => {
    writeOperatorToken(jwt('ADMIN'));
    fetchMock.mockResolvedValueOnce(json(500, {}));
    await expect(signOutOperator()).rejects.toThrow('Could not sign out');
    expect(readOperatorToken()).not.toBeNull();
    fetchMock.mockResolvedValueOnce(json(200, {}));
    await signOutOperator();
    expect(readOperatorToken()).toBeNull();
  });
});

describe('sign-in helpers', () => {
  it('only returns to pages on this site', () => {
    expect(safeNextPath('/imports/abc-123')).toBe('/imports/abc-123');
    for (const bad of [null, '', '//evil.test', '/\\evil.test', '/\t/evil.test', '/.//evil.test', 'https://evil.test', '/login']) {
      expect(safeNextPath(bad)).toBe('/');
    }
  });

  it('accepts Indian mobile numbers with or without the country code', () => {
    expect(normalizeOperatorPhone('98765 43210')).toBe('+919876543210');
    expect(normalizeOperatorPhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizeOperatorPhone('12345')).toBeNull();
  });

  it('explains failures in plain words', () => {
    const http = (code: 'OTP_INVALID' | 'FORBIDDEN', message: string) =>
      new AdminApiHttpError({ status: 400, code, message });
    expect(describeSignInError(http('OTP_INVALID', 'x'))).toContain('not right');
    expect(describeSignInError(http('FORBIDDEN', 'Not staff'))).toBe('Not staff');
    expect(describeSignInError(new TypeError('Failed to fetch'))).toContain('Could not reach');
  });
});
