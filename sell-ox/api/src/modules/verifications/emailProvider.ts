import type { ApiEnv } from '@sellox/config';
import type { FastifyBaseLogger } from 'fastify';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { maskEmail } from '../auth/otpProvider.js';

export interface SendEmailOtpInput {
  readonly to: string;
  readonly code: string;
  readonly config: Pick<ApiEnv, 'NODE_ENV' | 'EMAIL_PROVIDER' | 'RESEND_API_KEY' | 'EMAIL_FROM'>;
  readonly logger?: Pick<FastifyBaseLogger, 'info' | 'warn' | 'error'>;
  readonly fetchFn?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface SendEmailOtpResult {
  readonly provider: 'resend' | 'console';
  readonly delivered: boolean;
  readonly messageId?: string;
}

const RESEND_EMAILS_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_EMAIL_TIMEOUT_MS = 6_000;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailOtpHtml(code: string): string {
  const safeCode = escapeHtml(code);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sell-Ox Email Verification</title>
</head>
<body style="margin:0;padding:24px;background-color:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e5e7eb;">
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#111827;">Verify your Sell-Ox email</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#374151;">
      Use the 6-digit verification code below to confirm your email address on Sell-Ox. This code expires in 5 minutes.
    </p>
    <div style="margin:20px 0;padding:16px 24px;background:#f3f4f6;border-radius:8px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">
      ${safeCode}
    </div>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
    <h2 style="margin:0 0 8px;font-size:17px;font-weight:600;color:#111827;">നിങ്ങളുടെ Sell-Ox ഇമെയിൽ സ്ഥിരീകരിക്കുക</h2>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
      Sell-Ox-ൽ നിങ്ങളുടെ ഇമെയിൽ വിലാസം സ്ഥിരീകരിക്കാൻ മുകളിലുള്ള 6 അക്ക കോഡ് നൽകുക. ഈ കോഡ് 5 മിനിറ്റിനുള്ളിൽ കാലഹരണപ്പെടും.
    </p>
    <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#6b7280;">
      If you did not request this code, you can safely ignore this email. Never share your OTP with anyone.
    </p>
  </div>
</body>
</html>`;
}

function buildEmailOtpText(code: string): string {
  return [
    'Verify your Sell-Ox email / നിങ്ങളുടെ Sell-Ox ഇമെയിൽ സ്ഥിരീകരിക്കുക',
    '',
    `Your 6-digit verification code is: ${code}`,
    'This code expires in 5 minutes.',
    '',
    `നിങ്ങളുടെ 6 അക്ക പരിശോധന കോഡ്: ${code}`,
    'ഈ കോഡ് 5 മിനിറ്റിനുള്ളിൽ കാലഹരണപ്പെടും.',
    '',
    'If you did not request this code, please ignore this email. Never share your OTP with anyone.',
  ].join('\n');
}

/**
 * Dispatches a 6-digit bilingual email verification OTP.
 * - Uses Resend (`https://api.resend.com/emails`) whenever `RESEND_API_KEY` is configured.
 * - Falls back safely to structured console logging in dev/fallback mode without crashing.
 */
export async function sendEmailOtp(input: SendEmailOtpInput): Promise<SendEmailOtpResult> {
  const { to, code, config, logger } = input;
  const masked = maskEmail(to);
  const resendApiKey = config.RESEND_API_KEY?.trim();

  if (!resendApiKey) {
    logger?.info(
      {
        provider: 'console',
        maskedEmail: masked,
        emailFrom: config.EMAIL_FROM,
        ...(config.NODE_ENV !== 'production' ? { consolePasscode: code } : {}),
      },
      'email_otp_dispatched_console_fallback',
    );
    return {
      provider: 'console',
      delivered: true,
    };
  }

  const fetchFn = input.fetchFn ?? globalThis.fetch;
  const timeoutMs = input.timeoutMs ?? DEFAULT_EMAIL_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();

  try {
    const response = await fetchFn(RESEND_EMAILS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.EMAIL_FROM,
        to: [to],
        subject: 'Your Sell-Ox verification code / നിങ്ങളുടെ Sell-Ox പരിശോധന കോഡ്',
        html: buildEmailOtpHtml(code),
        text: buildEmailOtpText(code),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorSummary = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { message?: unknown; name?: unknown };
        if (typeof errBody.message === 'string' && errBody.message.trim().length > 0) {
          errorSummary = errBody.message.trim();
        }
      } catch {
        // ignore JSON parse failure on error body
      }

      logger?.warn(
        {
          provider: 'resend',
          maskedEmail: masked,
          status: response.status,
          errorSummary,
        },
        'email_otp_resend_failed',
      );
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `Email OTP delivery failed (${errorSummary})`,
      );
    }

    let messageId: string | undefined;
    try {
      const parsed = (await response.json()) as { id?: unknown };
      if (typeof parsed.id === 'string' && parsed.id.trim().length > 0) {
        messageId = parsed.id.trim();
      }
    } catch {
      // response body may be empty
    }

    logger?.info(
      {
        provider: 'resend',
        maskedEmail: masked,
        ...(messageId !== undefined ? { messageId } : {}),
      },
      'email_otp_dispatched_resend',
    );

    return {
      provider: 'resend',
      delivered: true,
      ...(messageId !== undefined ? { messageId } : {}),
    };
  } catch (err) {
    if (err instanceof ApiHttpError) {
      throw err;
    }
    logger?.error(
      {
        provider: 'resend',
        maskedEmail: masked,
        reason: err instanceof Error ? err.message : 'network_error',
      },
      'email_otp_resend_network_error',
    );
    throw new ApiHttpError('UPSTREAM_UNAVAILABLE', 'Failed to reach email OTP gateway', {
      cause: err,
    });
  } finally {
    clearTimeout(timer);
  }
}
