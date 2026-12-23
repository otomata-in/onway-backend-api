import { parseEnv } from '@sellox/config';
import { describe, expect, it, vi } from 'vitest';
import { TwoFactorOtpProvider, createOtpProvider } from '../src/modules/auth/otpProvider.js';

const BASE_PROD_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://sellox:pass@localhost:5432/sellox',
  DIRECT_URL: 'postgresql://sellox:pass@localhost:5432/sellox',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'prod_jwt_access_secret_minimum_32_characters_long',
  JWT_REFRESH_PEPPER: 'prod_jwt_refresh_pepper_minimum_32_characters_long',
  LOCATION_FUZZ_SECRET: 'prod_location_fuzz_secret_minimum_32_characters_long',
  IDENTITY_BAN_PEPPER: 'prod_identity_ban_pepper_minimum_32_characters_long',
  MCP_INTERNAL_SERVICE_TOKEN: 'prod_mcp_internal_token_minimum_32_characters_long',
  S3_ENDPOINT: 'https://s3.onwaymarket.in',
  S3_BUCKET: 'sellox-media',
  S3_ACCESS_KEY_ID: 's3_access_key_id',
  S3_SECRET_ACCESS_KEY: 's3_secret_access_key',
  CDN_BASE_URL: 'https://cdn.onwaymarket.in',
  MCP_PUBLIC_BASE_URL: 'https://mcp.onwaymarket.in/mcp',
  API_INTERNAL_BASE_URL: 'http://127.0.0.1:4100',
  AI_PROVIDER: 'gemini',
  GEMINI_API_KEY: 'gemini_live_key_placeholder',
  FCM_MODE: 'fcm',
  PAYMENT_PROVIDER: 'razorpay',
  PAYMENT_KEY_ID: 'rzp_live_placeholder',
  PAYMENT_KEY_SECRET: 'rzp_secret_placeholder',
  PAYMENT_WEBHOOK_SECRET: 'prod_payment_webhook_secret_minimum_32_chars',
  MASKED_CALL_PROVIDER: 'exotel',
};

describe('TwoFactorOtpProvider & OTP_PROVIDER="twofactor" wiring', () => {
  it('accepts OTP_PROVIDER="twofactor" in production when OTP_PROVIDER_API_KEY is present and rejects when missing', () => {
    const valid = parseEnv(
      {
        ...BASE_PROD_ENV,
        OTP_PROVIDER: 'twofactor',
        OTP_PROVIDER_API_KEY: 'test-twofactor-uuid-key',
        TWOFACTOR_TEMPLATE_NAME: 'sell-ox',
      },
      'api',
    );
    expect(valid.OTP_PROVIDER).toBe('twofactor');
    expect(valid.TWOFACTOR_TEMPLATE_NAME).toBe('sell-ox');

    expect(() =>
      parseEnv(
        {
          ...BASE_PROD_ENV,
          OTP_PROVIDER: 'twofactor',
        },
        'api',
      ),
    ).toThrow(/OTP_PROVIDER_API_KEY/);
  });

  it('dispatches 6-digit OTP using custom template name "sell-ox" via 2Factor API', async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      calls.push(String(input));
      return new Response(
        JSON.stringify({ Status: 'Success', Details: 'sess-uuid-123' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const provider = createOtpProvider(
      {
        NODE_ENV: 'production',
        OTP_PROVIDER: 'twofactor',
        OTP_PROVIDER_API_KEY: 'fake-2factor-api-key',
        TWOFACTOR_TEMPLATE_NAME: 'sell-ox',
        TWILIO_ACCOUNT_SID: undefined,
        TWILIO_AUTH_TOKEN: undefined,
        TWILIO_VERIFY_SERVICE_SID: undefined,
      },
      { smsFetchFn: fetchMock },
    );

    expect(provider.name).toBe('twofactor');
    await provider.sendOtp({
      challengeId: 'chal-1',
      phoneE164: '+919847012345',
      code: '482910',
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() + 300_000),
    });

    expect(calls).toEqual([
      'https://2factor.in/API/V1/fake-2factor-api-key/SMS/%2B919847012345/482910/sell-ox',
    ]);
  });

  it('falls back automatically to 2Factor default OTP route if custom template is pending DLT approval', async () => {
    const calls: string[] = [];
    const warnSpy = vi.fn();
    const infoSpy = vi.fn();

    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith('/sell-ox')) {
        return new Response(
          JSON.stringify({ Status: 'Error', Details: 'Invalid Template Name' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ Status: 'Success', Details: 'sess-fallback-456' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const provider = new TwoFactorOtpProvider({
      apiKey: 'fake-2factor-api-key',
      templateName: 'sell-ox',
      fetchFn: fetchMock,
      logger: { info: infoSpy, warn: warnSpy },
    });

    await provider.sendOtp({
      challengeId: 'chal-2',
      phoneE164: '+919847012345',
      code: '739104',
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() + 300_000),
    });

    expect(calls).toHaveLength(2);
    expect(calls[0]).toContain('/SMS/%2B919847012345/739104/sell-ox');
    expect(calls[1]).toBe(
      'https://2factor.in/API/V1/fake-2factor-api-key/SMS/%2B919847012345/739104',
    );
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('redacts the API key from thrown upstream/network error messages', async () => {
    const secretKey = 'super-secret-2factor-uuid';
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      throw new Error(`connect ETIMEDOUT ${String(input)}`);
    }) as unknown as typeof fetch;

    const provider = new TwoFactorOtpProvider({
      apiKey: secretKey,
      templateName: 'sell-ox',
      fetchFn: fetchMock,
    });

    let caughtError: Error | undefined;
    try {
      await provider.sendOtp({
        challengeId: 'chal-3',
        phoneE164: '+919847012345',
        code: '112233',
        purpose: 'LOGIN',
        expiresAt: new Date(Date.now() + 300_000),
      });
    } catch (err) {
      caughtError = err as Error;
    }

    expect(caughtError).toBeDefined();
    expect(caughtError!.message).not.toContain(secretKey);
    expect(caughtError!.message).not.toContain('112233');
    expect(caughtError!.message).toContain('[REDACTED]');
  });
});
