import { describe, expect, it, vi } from 'vitest';
import { TwilioVerifyOtpProvider } from '../src/modules/auth/otpProvider.js';

function provider(status: number, body: unknown = {}) {
  const fetchFn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  return {
    fetchFn,
    otp: new TwilioVerifyOtpProvider({
      accountSid: 'ACtest',
      authToken: 'token',
      serviceSid: 'VAtest',
      fetchFn: fetchFn as unknown as typeof fetch,
    }),
  };
}

const input = {
  challengeId: 'c1',
  phoneE164: '+919447100101',
  code: '482913',
  purpose: 'LOGIN' as const,
  expiresAt: new Date(),
};

describe('TwilioVerifyOtpProvider', () => {
  it('requests an SMS verification without sending the local code', async () => {
    const { otp, fetchFn } = provider(201, { status: 'pending' });
    await otp.sendOtp(input);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://verify.twilio.com/v2/Services/VAtest/Verifications');
    expect(init.body).toBe('To=%2B919447100101&Channel=sms');
    expect((init.headers as Record<string, string>)['Authorization']).toBe(
      `Basic ${Buffer.from('ACtest:token').toString('base64')}`,
    );
  });

  it('approves only an approved check', async () => {
    await expect(provider(200, { status: 'approved' }).otp.checkOtp(input.phoneE164, '111111')).resolves.toBe(true);
    await expect(provider(200, { status: 'pending' }).otp.checkOtp(input.phoneE164, '111111')).resolves.toBe(false);
    await expect(provider(404).otp.checkOtp(input.phoneE164, '111111')).resolves.toBe(false);
  });

  it('surfaces gateway failures instead of counting them as wrong codes', async () => {
    await expect(provider(401).otp.checkOtp(input.phoneE164, '111111')).rejects.toThrow('HTTP 401');
    await expect(provider(400).otp.sendOtp(input)).rejects.toThrow('HTTP 400');
  });
});
