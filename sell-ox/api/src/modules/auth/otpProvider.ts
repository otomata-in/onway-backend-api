import crypto from 'node:crypto';
import type { ApiEnv } from '@sellox/config';
import type { OtpPurpose } from '@sellox/contracts';
import type { FastifyBaseLogger } from 'fastify';
import { constantTimeTokenEquals } from '../../plugins/auth.js';
import { ApiHttpError } from '../../plugins/error-handler.js';

export interface SendOtpInput {
  readonly challengeId: string;
  readonly phoneE164: string;
  readonly code: string;
  readonly purpose: OtpPurpose;
  readonly expiresAt: Date;
}

export interface DispatchedOtpRecord {
  readonly challengeId: string;
  readonly phoneE164: string;
  readonly maskedPhone: string;
  readonly code: string;
  readonly purpose: OtpPurpose;
  readonly expiresAt: string;
}

export interface OtpProviderAdapter {
  readonly name: 'console' | 'msg91' | 'twilio';
  sendOtp(input: SendOtpInput): Promise<void>;
}

/**
 * Generates a cryptographically uniform 6-digit numeric OTP (`100000..999999`).
 */
export function generateOtpCode(): string {
  return String(crypto.randomInt(100_000, 1_000_000));
}

/**
 * Computes `HMAC-SHA256(pepper, phoneE164 + ":" + code)` hex digest (`00 D-20`).
 */
export function hashOtpCode(pepper: string, phoneE164: string, code: string): string {
  return crypto
    .createHmac('sha256', pepper)
    .update(`${phoneE164}:${code}`, 'utf8')
    .digest('hex');
}

/**
 * Masks an E.164 phone number for public/UI display without leaking full PII
 * (e.g., `+919876543210` -> `+91******3210`).
 */
export function maskPhoneE164(phoneE164: string): string {
  const trimmed = phoneE164.trim();
  if (trimmed.length <= 7) {
    return '****';
  }
  const prefixLen = trimmed.startsWith('+91') ? 3 : Math.min(3, trimmed.length - 4);
  const prefix = trimmed.slice(0, prefixLen);
  const suffix = trimmed.slice(-4);
  const maskCount = Math.max(4, trimmed.length - prefixLen - 4);
  return `${prefix}${'*'.repeat(maskCount)}${suffix}`;
}

/**
 * Masks an email address for verification audit display (e.g., `a***@example.com`).
 */
export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) {
    return '***';
  }
  const firstChar = trimmed[0] ?? '*';
  const domain = trimmed.slice(atIdx);
  return `${firstChar}***${domain}`;
}

/**
 * Fail-closed test bypass gate (`12 §10`, `P0-API-03`):
 * Honors `OTP_BYPASS_TEST_CODE` ONLY when `NODE_ENV !== "production"` AND
 * `OTP_BYPASS_TEST_CODE` is explicitly configured as a 6-digit numeric string.
 */
export function isOtpBypassMatch(
  config: Pick<ApiEnv, 'NODE_ENV' | 'OTP_BYPASS_TEST_CODE'>,
  submittedOtp: string,
): boolean {
  if (config.NODE_ENV === 'production') {
    return false;
  }
  const bypassCode = config.OTP_BYPASS_TEST_CODE;
  if (typeof bypassCode !== 'string' || !/^\d{6}$/.test(bypassCode)) {
    return false;
  }
  return constantTimeTokenEquals(submittedOtp, bypassCode);
}

export interface ConsoleOtpProviderOptions {
  readonly logger?: Pick<FastifyBaseLogger, 'info'>;
  readonly onDispatch?: (record: DispatchedOtpRecord) => void;
}

/**
 * Development & test OTP provider that emits a structured, PII-redacted log entry
 * (never logging plaintext OTP codes or raw E.164 numbers to Pino logs).
 */
export class ConsoleOtpProvider implements OtpProviderAdapter {
  public readonly name = 'console' as const;
  private readonly logger?: Pick<FastifyBaseLogger, 'info'>;
  private readonly onDispatch?: (record: DispatchedOtpRecord) => void;

  constructor(options: ConsoleOtpProviderOptions = {}) {
    if (options.logger !== undefined) {
      this.logger = options.logger;
    }
    if (options.onDispatch !== undefined) {
      this.onDispatch = options.onDispatch;
    }
  }

  public async sendOtp(input: SendOtpInput): Promise<void> {
    const maskedPhone = maskPhoneE164(input.phoneE164);
    const expiresAtIso = input.expiresAt.toISOString();

    this.logger?.info(
      {
        provider: this.name,
        challengeId: input.challengeId,
        maskedPhone,
        purpose: input.purpose,
        expiresAt: expiresAtIso,
      },
      'otp_challenge_dispatched_console',
    );

    this.onDispatch?.({
      challengeId: input.challengeId,
      phoneE164: input.phoneE164,
      maskedPhone,
      code: input.code,
      purpose: input.purpose,
      expiresAt: expiresAtIso,
    });
  }
}

export interface HttpSmsOtpProviderOptions {
  readonly provider: 'msg91' | 'twilio';
  readonly apiKey?: string;
  readonly endpointUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
}

/**
 * Production SMS gateway adapter for MSG91 / Twilio (`00 §13`).
 */
export class HttpSmsOtpProvider implements OtpProviderAdapter {
  public readonly name: 'msg91' | 'twilio';
  private readonly apiKey?: string;
  private readonly endpointUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(options: HttpSmsOtpProviderOptions) {
    this.name = options.provider;
    if (options.apiKey !== undefined) {
      this.apiKey = options.apiKey;
    }
    this.endpointUrl =
      options.endpointUrl ??
      (options.provider === 'msg91'
        ? 'https://control.msg91.com/api/v5/otp'
        : 'https://api.twilio.com/2010-04-01/Messages.json');
    this.timeoutMs = options.timeoutMs ?? 5_000;
    this.fetchFn = options.fetchFn ?? globalThis.fetch;
  }

  public async sendOtp(input: SendOtpInput): Promise<void> {
    if (!this.apiKey || this.apiKey.trim().length === 0) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `SMS OTP provider '${this.name}' is missing API credentials`,
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    timer.unref?.();

    try {
      const response = await this.fetchFn(this.endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: this.apiKey,
        },
        body: JSON.stringify({
          mobile: input.phoneE164,
          otp: input.code,
          challenge_id: input.challengeId,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new ApiHttpError(
          'UPSTREAM_UNAVAILABLE',
          `SMS OTP gateway '${this.name}' returned HTTP ${response.status}`,
        );
      }
    } catch (err) {
      if (err instanceof ApiHttpError) {
        throw err;
      }
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `Failed to dispatch OTP via '${this.name}'`,
        { cause: err },
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createOtpProvider(
  config: Pick<ApiEnv, 'NODE_ENV' | 'OTP_PROVIDER' | 'OTP_PROVIDER_API_KEY'>,
  options?: {
    readonly logger?: Pick<FastifyBaseLogger, 'info'>;
    readonly onConsoleDispatch?: (record: DispatchedOtpRecord) => void;
    readonly smsFetchFn?: typeof fetch;
  },
): OtpProviderAdapter {
  if (config.OTP_PROVIDER === 'console') {
    if (config.NODE_ENV === 'production') {
      throw new Error('FATAL: ConsoleOtpProvider cannot be used when NODE_ENV=production');
    }
    return new ConsoleOtpProvider({
      ...(options?.logger !== undefined ? { logger: options.logger } : {}),
      ...(options?.onConsoleDispatch !== undefined
        ? { onDispatch: options.onConsoleDispatch }
        : {}),
    });
  }

  return new HttpSmsOtpProvider({
    provider: config.OTP_PROVIDER,
    ...(config.OTP_PROVIDER_API_KEY !== undefined
      ? { apiKey: config.OTP_PROVIDER_API_KEY }
      : {}),
    ...(options?.smsFetchFn !== undefined ? { fetchFn: options.smsFetchFn } : {}),
  });
}
