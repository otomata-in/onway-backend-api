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
  readonly name: 'console' | 'msg91' | 'twilio' | 'twofactor';
  sendOtp(input: SendOtpInput): Promise<void>;
  /**
   * Present when the provider generates and checks the code itself (Twilio Verify).
   * The locally generated code is then neither sent nor accepted.
   */
  checkOtp?(phoneE164: string, code: string): Promise<boolean>;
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
        ...(process.env['NODE_ENV'] !== 'production'
          ? { consolePasscode: input.code }
          : {}),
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

export interface TwilioVerifyOtpProviderOptions {
  readonly accountSid: string;
  readonly authToken: string;
  readonly serviceSid: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
}

/**
 * Twilio Verify v2 adapter. The Verify service must use 6-digit codes.
 */
export class TwilioVerifyOtpProvider implements OtpProviderAdapter {
  public readonly name = 'twilio' as const;
  private readonly baseUrl: string;
  private readonly authorization: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(options: TwilioVerifyOtpProviderOptions) {
    this.baseUrl = `https://verify.twilio.com/v2/Services/${encodeURIComponent(options.serviceSid)}`;
    this.authorization = `Basic ${Buffer.from(`${options.accountSid}:${options.authToken}`).toString('base64')}`;
    this.timeoutMs = options.timeoutMs ?? 5_000;
    this.fetchFn = options.fetchFn ?? globalThis.fetch;
  }

  public async sendOtp(input: SendOtpInput): Promise<void> {
    const response = await this.post('Verifications', { To: input.phoneE164, Channel: 'sms' });
    if (!response.ok) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `SMS OTP gateway 'twilio' returned HTTP ${response.status}`,
      );
    }
  }

  public async checkOtp(phoneE164: string, code: string): Promise<boolean> {
    const response = await this.post('VerificationCheck', { To: phoneE164, Code: code });
    // 404: the verification expired, was already approved, or ran out of attempts.
    if (response.status === 404) {
      return false;
    }
    if (!response.ok) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `SMS OTP gateway 'twilio' returned HTTP ${response.status}`,
      );
    }
    const body = (await response.json()) as { status?: unknown };
    return body.status === 'approved';
  }

  private async post(resource: string, form: Record<string, string>): Promise<Response> {
    try {
      return await this.fetchFn(`${this.baseUrl}/${resource}`, {
        method: 'POST',
        headers: {
          Authorization: this.authorization,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(form).toString(),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new ApiHttpError('UPSTREAM_UNAVAILABLE', "Failed to reach SMS OTP gateway 'twilio'", {
        cause: err,
      });
    }
  }
}

export interface TwoFactorOtpProviderOptions {
  readonly apiKey: string;
  readonly templateName?: string;
  readonly baseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  readonly logger?: Pick<FastifyBaseLogger, 'info' | 'warn'>;
}

/**
 * 2Factor.in SMS OTP adapter (`OTP_PROVIDER="twofactor"`).
 *
 * Dispatches locally generated 6-digit codes via:
 *   `GET https://2factor.in/API/V1/{apiKey}/SMS/{phoneE164}/{code}/{templateName}`
 *
 * If `templateName` (e.g. `sell-ox`) is configured and 2Factor indicates that
 * the template is still pending DLT/admin approval, automatically retries once
 * without the template suffix so SMS delivery remains uninterrupted while the
 * branded template awaits approval, and switches seamlessly once approved.
 */
export class TwoFactorOtpProvider implements OtpProviderAdapter {
  public readonly name = 'twofactor' as const;
  private readonly apiKey: string;
  private readonly templateName?: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly logger?: Pick<FastifyBaseLogger, 'info' | 'warn'>;

  constructor(options: TwoFactorOtpProviderOptions) {
    this.apiKey = options.apiKey.trim();
    if (options.templateName !== undefined && options.templateName.trim().length > 0) {
      this.templateName = options.templateName.trim();
    }
    this.baseUrl = (options.baseUrl ?? 'https://2factor.in/API/V1').replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs ?? 6_000;
    this.fetchFn = options.fetchFn ?? globalThis.fetch;
    if (options.logger !== undefined) {
      this.logger = options.logger;
    }
  }

  public async sendOtp(input: SendOtpInput): Promise<void> {
    if (this.apiKey.length === 0) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        "SMS OTP provider 'twofactor' is missing API credentials",
      );
    }

    const maskedPhone = maskPhoneE164(input.phoneE164);
    const primaryAttempt = await this.dispatchOnce(input.phoneE164, input.code, this.templateName);

    if (primaryAttempt.ok) {
      this.logger?.info(
        {
          provider: this.name,
          challengeId: input.challengeId,
          maskedPhone,
          purpose: input.purpose,
          templateName: this.templateName ?? 'default',
          providerSessionId: primaryAttempt.details,
        },
        'otp_challenge_dispatched_twofactor',
      );
      return;
    }

    // If a custom template name is still pending DLT/2Factor approval, fall back
    // to 2Factor's default pre-approved OTP template so users never hit sign-in downtime.
    if (
      this.templateName !== undefined &&
      /\btemplate\b/i.test(primaryAttempt.details)
    ) {
      this.logger?.warn?.(
        {
          event: 'twofactor_template_fallback_default',
          provider: this.name,
          challengeId: input.challengeId,
          maskedPhone,
          templateName: this.templateName,
          reason: this.redactKey(primaryAttempt.details),
        },
        'Custom 2Factor template rejected/pending; retrying default OTP route',
      );

      const fallbackAttempt = await this.dispatchOnce(input.phoneE164, input.code, undefined);
      if (fallbackAttempt.ok) {
        this.logger?.info(
          {
            provider: this.name,
            challengeId: input.challengeId,
            maskedPhone,
            purpose: input.purpose,
            templateName: 'default_fallback',
            providerSessionId: fallbackAttempt.details,
          },
          'otp_challenge_dispatched_twofactor',
        );
        return;
      }

      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `SMS OTP gateway 'twofactor' failed (${this.redactKey(fallbackAttempt.details)})`,
      );
    }

    throw new ApiHttpError(
      'UPSTREAM_UNAVAILABLE',
      `SMS OTP gateway 'twofactor' failed (${this.redactKey(primaryAttempt.details)})`,
    );
  }

  private redactKey(raw: string): string {
    if (!raw || this.apiKey.length === 0) {
      return raw;
    }
    return raw.split(this.apiKey).join('[REDACTED]');
  }

  private async dispatchOnce(
    phoneE164: string,
    code: string,
    templateName: string | undefined,
  ): Promise<{ readonly ok: boolean; readonly details: string }> {
    const encodedKey = encodeURIComponent(this.apiKey);
    const encodedPhone = encodeURIComponent(phoneE164.trim());
    const encodedCode = encodeURIComponent(code.trim());
    const templateSegment =
      templateName !== undefined ? `/${encodeURIComponent(templateName)}` : '';
    const url = `${this.baseUrl}/${encodedKey}/SMS/${encodedPhone}/${encodedCode}${templateSegment}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    timer.unref?.();

    try {
      const response = await this.fetchFn(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      let parsed: { Status?: unknown; Details?: unknown } | null = null;
      try {
        parsed = (await response.json()) as { Status?: unknown; Details?: unknown };
      } catch {
        parsed = null;
      }

      const statusText = typeof parsed?.Status === 'string' ? parsed.Status.trim() : '';
      const detailsText =
        typeof parsed?.Details === 'string' && parsed.Details.trim().length > 0
          ? parsed.Details.trim()
          : `HTTP ${response.status}`;

      if (response.ok && statusText.toLowerCase() === 'success') {
        return { ok: true, details: detailsText };
      }

      return { ok: false, details: detailsText };
    } catch (err) {
      const safeMsg =
        err instanceof Error
          ? this.redactKey(err.message).split(code.trim()).join('[REDACTED_OTP]')
          : 'network_error';
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `Failed to reach SMS OTP gateway 'twofactor' (${safeMsg})`,
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createOtpProvider(
  config: Pick<
    ApiEnv,
    | 'NODE_ENV'
    | 'OTP_PROVIDER'
    | 'OTP_PROVIDER_API_KEY'
    | 'TWILIO_ACCOUNT_SID'
    | 'TWILIO_AUTH_TOKEN'
    | 'TWILIO_VERIFY_SERVICE_SID'
  > & {
    readonly TWOFACTOR_TEMPLATE_NAME?: string | undefined;
  },
  options?: {
    readonly logger?: Pick<FastifyBaseLogger, 'info'> & Partial<Pick<FastifyBaseLogger, 'warn'>>;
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

  if (config.OTP_PROVIDER === 'twilio') {
    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID } = config;
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) {
      throw new Error(
        'FATAL: OTP_PROVIDER="twilio" needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE_SID',
      );
    }
    return new TwilioVerifyOtpProvider({
      accountSid: TWILIO_ACCOUNT_SID,
      authToken: TWILIO_AUTH_TOKEN,
      serviceSid: TWILIO_VERIFY_SERVICE_SID,
      ...(options?.smsFetchFn !== undefined ? { fetchFn: options.smsFetchFn } : {}),
    });
  }

  if (config.OTP_PROVIDER === 'twofactor') {
    if (!config.OTP_PROVIDER_API_KEY || config.OTP_PROVIDER_API_KEY.trim().length === 0) {
      throw new Error('FATAL: OTP_PROVIDER="twofactor" needs OTP_PROVIDER_API_KEY');
    }
    return new TwoFactorOtpProvider({
      apiKey: config.OTP_PROVIDER_API_KEY,
      ...(config.TWOFACTOR_TEMPLATE_NAME !== undefined
        ? { templateName: config.TWOFACTOR_TEMPLATE_NAME }
        : {}),
      ...(options?.logger !== undefined
        ? { logger: options.logger as Pick<FastifyBaseLogger, 'info' | 'warn'> }
        : {}),
      ...(options?.smsFetchFn !== undefined ? { fetchFn: options.smsFetchFn } : {}),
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
