import { NextResponse, type NextRequest } from 'next/server';
import {
  AuthSessionResponseSchema,
  RefreshResponseSchema,
  apiSuccessSchema,
  type ErrorCode,
} from '@sellox/contracts';
import { DEFAULT_ADMIN_API_BASE_URL } from './apiClient';
import { evaluateAdminAccess } from './authGuard';
import { decodeActorFromBearerToken } from './operatorSession';

// Server half of the console sign-in. The 30-day refresh token lives only in an httpOnly cookie that
// this origin sets; page scripts see the 15-minute access token and nothing else.

const REFRESH_COOKIE = 'sellox_admin_refresh';
const REFRESH_COOKIE_MAX_AGE_SEC = 30 * 24 * 60 * 60;
const API_TIMEOUT_MS = 15_000;

const SessionEnvelopeSchema = apiSuccessSchema(AuthSessionResponseSchema);
const RefreshEnvelopeSchema = apiSuccessSchema(RefreshResponseSchema);

function errorResponse(status: number, code: ErrorCode, message: string): NextResponse {
  return NextResponse.json(
    { error: { code, message, details: [], requestId: crypto.randomUUID() } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

const unavailable = (): NextResponse =>
  errorResponse(502, 'INTERNAL_ERROR', 'The Sell-Ox API did not respond. Try again.');

/** Other sites cannot send JSON here without a CORS preflight, which these routes never approve. */
function isJsonRequest(req: NextRequest): boolean {
  return (req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json');
}

function setRefreshCookie(req: NextRequest, res: NextResponse, value: string): void {
  const proto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol;
  res.cookies.set(REFRESH_COOKIE, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: proto.startsWith('https'),
    path: '/api/session',
    maxAge: value ? REFRESH_COOKIE_MAX_AGE_SEC : 0,
  });
}

function callApi(
  req: NextRequest,
  path: string,
  body: unknown,
  accessToken?: string,
): Promise<Response> {
  const base = (process.env['SELLOX_API_BASE_URL'] ?? DEFAULT_ADMIN_API_BASE_URL).replace(/\/+$/, '');
  const userAgent = req.headers.get('user-agent');
  // nginx sets this to the visitor's address. Without it all sign-ins would share one rate limit.
  const visitor = req.headers.get('x-forwarded-for');
  return fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      Accept: 'application/json',
      ...(visitor ? { 'X-Forwarded-For': visitor } : {}),
      ...(userAgent ? { 'User-Agent': userAgent } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store',
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
}

/** Moderators, admins, and people on the dealer calling team. The API checks again on every call. */
async function hasAccess(req: NextRequest, accessToken: string): Promise<boolean> {
  if (evaluateAdminAccess(decodeActorFromBearerToken(accessToken)).allowed) {
    return true;
  }
  const res = await callApi(req, '/v1/admin/dealers/me', undefined, accessToken);
  if (res.status !== 403 && !res.ok) {
    throw new Error(`Access check answered ${res.status}`);
  }
  return res.ok;
}

async function revoke(req: NextRequest, accessToken: string, refreshToken: string): Promise<void> {
  await callApi(req, '/v1/auth/logout', { refreshToken, allDevices: false }, accessToken).catch(
    () => undefined,
  );
}

function tokenResponse(req: NextRequest, accessToken: string, refreshToken: string): NextResponse {
  const res = NextResponse.json(
    { data: { accessToken } },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  setRefreshCookie(req, res, refreshToken);
  return res;
}

/** Checks the OTP and starts a session, for people with access only. */
export async function signIn(req: NextRequest): Promise<NextResponse> {
  if (!isJsonRequest(req)) {
    return errorResponse(415, 'VALIDATION_ERROR', 'Send JSON');
  }
  const body = (await req.json().catch(() => null)) as {
    challengeId?: unknown;
    otp?: unknown;
  } | null;
  try {
    const upstream = await callApi(req, '/v1/auth/otp/verify', {
      challengeId: body?.challengeId,
      otp: body?.otp,
      deviceName: 'Admin console',
    });
    const payload: unknown = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      return payload
        ? NextResponse.json(payload, {
            status: upstream.status,
            headers: { 'Cache-Control': 'no-store' },
          })
        : unavailable();
    }
    const { accessToken, refreshToken } = SessionEnvelopeSchema.parse(payload).data;
    if (!(await hasAccess(req, accessToken))) {
      await revoke(req, accessToken, refreshToken);
      return errorResponse(
        403,
        'FORBIDDEN',
        'This number does not have access. Ask an admin to add it.',
      );
    }
    return tokenResponse(req, accessToken, refreshToken);
  } catch {
    return unavailable();
  }
}

/** Trades the cookie for a new access token. 401 means the session is over; 502 means try again. */
export async function refresh(req: NextRequest): Promise<NextResponse> {
  if (!isJsonRequest(req)) {
    return errorResponse(415, 'VALIDATION_ERROR', 'Send JSON');
  }
  const ended = (): NextResponse => {
    const res = errorResponse(401, 'UNAUTHORIZED', 'Your session has ended. Sign in again.');
    setRefreshCookie(req, res, '');
    return res;
  };
  const current = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!current) {
    return ended();
  }
  try {
    const upstream = await callApi(req, '/v1/auth/refresh', { refreshToken: current });
    if (upstream.status === 429 || upstream.status >= 500) {
      return unavailable();
    }
    if (!upstream.ok) {
      return ended();
    }
    const { accessToken, refreshToken } = RefreshEnvelopeSchema.parse(await upstream.json()).data;
    // If the check itself fails, keep the new token: the old one is already used up.
    if (!(await hasAccess(req, accessToken).catch(() => true))) {
      await revoke(req, accessToken, refreshToken);
      return ended();
    }
    return tokenResponse(req, accessToken, refreshToken);
  } catch {
    return unavailable();
  }
}

export async function signOut(req: NextRequest): Promise<NextResponse> {
  const accessToken = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (accessToken && refreshToken) {
    await revoke(req, accessToken, refreshToken);
  }
  const res = NextResponse.json(
    { data: { signedOut: true } },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  setRefreshCookie(req, res, '');
  return res;
}
