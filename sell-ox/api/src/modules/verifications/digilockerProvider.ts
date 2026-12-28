import crypto from 'node:crypto';
import type { ApiEnv } from '@sellox/config';
import { ApiHttpError } from '../../plugins/error-handler.js';

const DEFAULT_DIGILOCKER_BASE_URL = 'https://digilocker.meripehchaan.gov.in';
const DEFAULT_DIGILOCKER_REDIRECT_URI = 'https://api.onwaymarket.in/v1/verification/govt-id/callback';
const DIGILOCKER_STATE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes
const DIGILOCKER_HTTP_TIMEOUT_MS = 10_000;

export type DigiLockerConfigSlice = Pick<
  ApiEnv,
  | 'DIGILOCKER_CLIENT_ID'
  | 'DIGILOCKER_CLIENT_SECRET'
  | 'DIGILOCKER_REDIRECT_URI'
  | 'DIGILOCKER_BASE_URL'
  | 'JWT_ACCESS_SECRET'
>;

export interface CreateDigiLockerAuthSessionInput {
  readonly verificationId: string;
  readonly userId: string;
  readonly returnUrl: string;
  readonly config: DigiLockerConfigSlice;
  readonly now?: Date;
}

export interface DigiLockerAuthSession {
  readonly authorizeUrl: string;
  readonly codeVerifier: string;
  readonly state: string;
}

export interface VerifiedDigiLockerState {
  readonly verificationId: string;
  readonly userId: string;
  readonly issuedAtMs: number;
}

export interface ExchangeDigiLockerCodeInput {
  readonly code: string;
  readonly codeVerifier: string;
  readonly config: DigiLockerConfigSlice;
  readonly fetchFn?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface DigiLockerExchangedIdentity {
  readonly providerRef: string;
  readonly maskedTarget: string;
  readonly maskedName: string | null;
}

/**
 * Returns true when real DigiLocker OAuth2 credentials are configured.
 */
export function isDigiLockerConfigured(
  config: Pick<ApiEnv, 'DIGILOCKER_CLIENT_ID' | 'DIGILOCKER_CLIENT_SECRET'>,
): boolean {
  return Boolean(
    config.DIGILOCKER_CLIENT_ID &&
      config.DIGILOCKER_CLIENT_ID.trim().length > 0 &&
      config.DIGILOCKER_CLIENT_SECRET &&
      config.DIGILOCKER_CLIENT_SECRET.trim().length > 0,
  );
}

function getStateSigningSecret(
  config: Pick<ApiEnv, 'DIGILOCKER_CLIENT_SECRET' | 'JWT_ACCESS_SECRET'>,
): string {
  return config.DIGILOCKER_CLIENT_SECRET?.trim() || config.JWT_ACCESS_SECRET;
}

function computePkceCodeChallenge(codeVerifier: string): string {
  return crypto.createHash('sha256').update(codeVerifier, 'ascii').digest('base64url');
}

function signStatePayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`digilocker_state:${encodedPayload}`, 'utf8')
    .digest('base64url');
}

/**
 * Generates PKCE `codeVerifier` + SHA-256 `codeChallenge` and an HMAC-SHA256-signed `state`
 * parameter pointing to `${DIGILOCKER_BASE_URL}/public/oauth2/1/authorize`.
 */
export function createDigiLockerAuthSession(
  input: CreateDigiLockerAuthSessionInput,
): DigiLockerAuthSession {
  const clientId = input.config.DIGILOCKER_CLIENT_ID?.trim();
  if (!clientId) {
    throw new ApiHttpError(
      'UPSTREAM_UNAVAILABLE',
      'DigiLocker OAuth2 client is not configured',
    );
  }

  const baseUrl = (input.config.DIGILOCKER_BASE_URL || DEFAULT_DIGILOCKER_BASE_URL).replace(
    /\/+$/,
    '',
  );
  const redirectUri =
    input.config.DIGILOCKER_REDIRECT_URI?.trim() || DEFAULT_DIGILOCKER_REDIRECT_URI;

  // RFC 7636 PKCE verifier (43 chars base64url from 32 random bytes)
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = computePkceCodeChallenge(codeVerifier);

  const nowMs = (input.now ?? new Date()).getTime();
  const statePayload = {
    v: input.verificationId,
    u: input.userId,
    ts: nowMs,
    n: crypto.randomBytes(8).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(statePayload), 'utf8').toString('base64url');
  const signature = signStatePayload(encodedPayload, getStateSigningSecret(input.config));
  const state = `${encodedPayload}.${signature}`;

  const authorizeUrlObj = new URL(`${baseUrl}/public/oauth2/1/authorize`);
  authorizeUrlObj.searchParams.set('response_type', 'code');
  authorizeUrlObj.searchParams.set('client_id', clientId);
  authorizeUrlObj.searchParams.set('redirect_uri', redirectUri);
  authorizeUrlObj.searchParams.set('state', state);
  authorizeUrlObj.searchParams.set('code_challenge', codeChallenge);
  authorizeUrlObj.searchParams.set('code_challenge_method', 'S256');

  return {
    authorizeUrl: authorizeUrlObj.toString(),
    codeVerifier,
    state,
  };
}

/**
 * Verifies an HMAC-signed DigiLocker OAuth2 `state` token in constant time and enforces TTL.
 */
export function verifyDigiLockerState(
  state: string,
  config: Pick<ApiEnv, 'DIGILOCKER_CLIENT_SECRET' | 'JWT_ACCESS_SECRET'>,
  now: Date = new Date(),
): VerifiedDigiLockerState | null {
  if (!state || typeof state !== 'string') {
    return null;
  }
  const dotIdx = state.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== state.lastIndexOf('.')) {
    return null;
  }

  const encodedPayload = state.slice(0, dotIdx);
  const providedSig = state.slice(dotIdx + 1);
  if (encodedPayload.length === 0 || providedSig.length === 0) {
    return null;
  }

  const expectedSig = signStatePayload(encodedPayload, getStateSigningSecret(config));
  const actualBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.byteLength !== expectedBuf.byteLength) {
    return null;
  }
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Record<string, unknown>;
    if (
      typeof decoded['v'] !== 'string' ||
      typeof decoded['u'] !== 'string' ||
      typeof decoded['ts'] !== 'number'
    ) {
      return null;
    }
    const ageMs = now.getTime() - decoded['ts'];
    if (ageMs < -60_000 || ageMs > DIGILOCKER_STATE_MAX_AGE_MS) {
      return null;
    }
    return {
      verificationId: decoded['v'],
      userId: decoded['u'],
      issuedAtMs: decoded['ts'],
    };
  } catch {
    return null;
  }
}

function maskPersonName(rawName: string | undefined): string | null {
  if (!rawName || rawName.trim().length === 0) {
    return null;
  }
  const parts = rawName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length === 0) {
    return null;
  }
  return parts
    .map((part) => {
      const first = part[0] ?? '*';
      return `${first}***`;
    })
    .join(' ');
}

/**
 * Exchanges a DigiLocker OAuth2 authorization code for an access token and fetches
 * `/public/oauth2/1/user`. Returns ONLY an opaque SHA-256 token reference and masked
 * display string — NEVER stores or returns raw Aadhaar/PAN numbers.
 */
export async function exchangeDigiLockerCode(
  input: ExchangeDigiLockerCodeInput,
): Promise<DigiLockerExchangedIdentity> {
  const clientId = input.config.DIGILOCKER_CLIENT_ID?.trim();
  const clientSecret = input.config.DIGILOCKER_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new ApiHttpError(
      'UPSTREAM_UNAVAILABLE',
      'DigiLocker OAuth2 credentials are not configured',
    );
  }

  const baseUrl = (input.config.DIGILOCKER_BASE_URL || DEFAULT_DIGILOCKER_BASE_URL).replace(
    /\/+$/,
    '',
  );
  const redirectUri =
    input.config.DIGILOCKER_REDIRECT_URI?.trim() || DEFAULT_DIGILOCKER_REDIRECT_URI;
  const fetchFn = input.fetchFn ?? globalThis.fetch;
  const timeoutMs = input.timeoutMs ?? DIGILOCKER_HTTP_TIMEOUT_MS;

  // 1. Exchange authorization code for access_token
  const tokenController = new AbortController();
  const tokenTimer = setTimeout(() => tokenController.abort(), timeoutMs);
  tokenTimer.unref?.();

  let accessToken: string;
  let tokenDigilockerId: string | undefined;
  let tokenName: string | undefined;

  try {
    const tokenRes = await fetchFn(`${baseUrl}/public/oauth2/1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        code: input.code,
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code_verifier: input.codeVerifier,
      }).toString(),
      signal: tokenController.signal,
    });

    if (!tokenRes.ok) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `DigiLocker token exchange failed with HTTP ${tokenRes.status}`,
      );
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: unknown;
      digilockerid?: unknown;
      name?: unknown;
    };

    if (typeof tokenJson.access_token !== 'string' || tokenJson.access_token.trim().length === 0) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        'DigiLocker token response did not include an access_token',
      );
    }
    accessToken = tokenJson.access_token.trim();
    if (typeof tokenJson.digilockerid === 'string' && tokenJson.digilockerid.trim().length > 0) {
      tokenDigilockerId = tokenJson.digilockerid.trim();
    }
    if (typeof tokenJson.name === 'string' && tokenJson.name.trim().length > 0) {
      tokenName = tokenJson.name.trim();
    }
  } catch (err) {
    if (err instanceof ApiHttpError) {
      throw err;
    }
    throw new ApiHttpError('UPSTREAM_UNAVAILABLE', 'Failed to reach DigiLocker token endpoint', {
      cause: err,
    });
  } finally {
    clearTimeout(tokenTimer);
  }

  // 2. Fetch DigiLocker user profile (returns only masked name & hashed opaque reference)
  const userController = new AbortController();
  const userTimer = setTimeout(() => userController.abort(), timeoutMs);
  userTimer.unref?.();

  let digilockerSubject = tokenDigilockerId;
  let userName = tokenName;

  try {
    const userRes = await fetchFn(`${baseUrl}/public/oauth2/1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      signal: userController.signal,
    });

    if (userRes.ok) {
      const userJson = (await userRes.json()) as {
        digilockerid?: unknown;
        name?: unknown;
      };
      if (typeof userJson.digilockerid === 'string' && userJson.digilockerid.trim().length > 0) {
        digilockerSubject = userJson.digilockerid.trim();
      }
      if (typeof userJson.name === 'string' && userJson.name.trim().length > 0) {
        userName = userJson.name.trim();
      }
    }
  } catch {
    // If /user call fails transiently, fall back to token response fields if available
  } finally {
    clearTimeout(userTimer);
  }

  // Never store raw digilockerid or Aadhaar; derive a deterministic opaque HMAC/SHA-256 ref
  const opaqueHash = crypto
    .createHmac('sha256', clientSecret)
    .update(digilockerSubject ?? crypto.randomUUID(), 'utf8')
    .digest('hex')
    .slice(0, 24);
  const providerRef = `digilocker_${opaqueHash}`;
  const maskedName = maskPersonName(userName);
  const maskedTarget = maskedName
    ? `DIGILOCKER-${maskedName.slice(0, 24)}`
    : `DIGILOCKER-XXXX-${opaqueHash.slice(-4).toUpperCase()}`;

  return {
    providerRef,
    maskedTarget,
    maskedName,
  };
}

/**
 * Timing-safe HMAC-SHA256 verification for KYC webhook payloads (`X-Kyc-Signature`).
 */
export function verifyKycWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | string[] | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || secret.trim().length === 0) {
    return false;
  }
  const rawSig = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
  if (!rawSig || rawSig.trim().length === 0) {
    return false;
  }

  const normalized = rawSig.trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    return false;
  }

  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const expectedHex = crypto
    .createHmac('sha256', secret.trim())
    .update(bodyBuf)
    .digest('hex');

  const actualBuf = Buffer.from(normalized, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.byteLength !== expectedBuf.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Strictly validates KYC redirect return URLs to prevent open redirects.
 * Allows ONLY:
 * - `sellox://me/verification*`
 * - `https://onwaymarket.in/*`
 * - `https://www.onwaymarket.in/*`
 * - `http://localhost:*`
 */
export function isAllowedKycReturnUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return false;
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0 || trimmed.length > 512) {
    return false;
  }

  // Disallow control characters / whitespace / backslashes
  if (/[\s\\]/.test(trimmed)) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  // Reject embedded credentials
  if (parsed.username.length > 0 || parsed.password.length > 0) {
    return false;
  }

  if (parsed.protocol === 'sellox:') {
    // sellox://me/verification or sellox://me/verification/... or sellox://me/verification?...
    return (
      parsed.hostname.toLowerCase() === 'me' &&
      (parsed.pathname === '/verification' || parsed.pathname.startsWith('/verification/'))
    );
  }

  if (parsed.protocol === 'https:') {
    const host = parsed.hostname.toLowerCase();
    return (host === 'onwaymarket.in' || host === 'www.onwaymarket.in') && parsed.port === '';
  }

  if (parsed.protocol === 'http:') {
    return parsed.hostname.toLowerCase() === 'localhost';
  }

  return false;
}
