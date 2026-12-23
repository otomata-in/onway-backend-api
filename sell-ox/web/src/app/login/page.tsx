'use client';

import {
  E164_PHONE_REGEX,
  SIX_DIGIT_OTP_REGEX,
  type AuthSessionResponse,
  type OtpRequestResponse,
} from '@sellox/contracts';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { PENDING_REFERRAL_STORAGE_KEY } from '../../components/InviteReferralPersister';
import {
  ConsumerApiError,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

/**
 * Strictly sanitizes `?from=` redirect targets to same-origin internal paths,
 * rejecting protocol-relative URLs (`//evil.com`), external schemes, backslashes,
 * or self-loops back to `/login`.
 */
function sanitizeInternalRedirect(rawFrom: string | null): string {
  if (!rawFrom) {
    return '/';
  }
  const trimmed = rawFrom.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://') ||
    trimmed === '/login' ||
    trimmed.startsWith('/login?')
  ) {
    return '/';
  }
  return trimmed;
}

/**
 * Normalizes user phone input into strict E.164 (`+91...` or international `+<country><subscriber>`).
 * Supports typing 10-digit Indian mobile numbers directly (`9876543210` -> `+919876543210`)
 * as well as full international E.164 strings (`+919876543210`, `+14155552671`, `+971501234567`).
 */
function normalizePhoneToE164(rawInput: string, countryPrefix: string): string {
  const compact = rawInput.replace(/[\s\-().]/g, '');
  if (compact.startsWith('+')) {
    return compact;
  }
  const digitsOnly = compact.replace(/\D/g, '');
  if (countryPrefix === '+91' && digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    return `+${digitsOnly}`;
  }
  if (countryPrefix === '+91' && digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return `+91${digitsOnly.slice(1)}`;
  }
  return `${countryPrefix}${digitsOnly}`;
}

const COUNTRY_PREFIX_OPTIONS: ReadonlyArray<{
  readonly prefix: string;
  readonly label: string;
}> = [
  { prefix: '+91', label: '🇮🇳 +91 (India)' },
  { prefix: '+971', label: '🇦🇪 +971 (UAE)' },
  { prefix: '+966', label: '🇸🇦 +966 (Saudi)' },
  { prefix: '+974', label: '🇶🇦 +974 (Qatar)' },
  { prefix: '+968', label: '🇴🇲 +968 (Oman)' },
  { prefix: '+44', label: '🇬🇧 +44 (UK)' },
  { prefix: '+1', label: '🇺🇸 +1 (US/CA)' },
  { prefix: '+61', label: '🇦🇺 +61 (AU)' },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = useMemo(
    () => sanitizeInternalRedirect(searchParams?.get('from') ?? null),
    [searchParams],
  );

  const [existingSession, setExistingSession] = useState<WebAuthSession | null>(null);
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');

  // Step 1 state
  const [countryPrefix, setCountryPrefix] = useState<string>('+91');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [normalizedPhoneE164, setNormalizedPhoneE164] = useState<string>('');
  const [referralCodeInput, setReferralCodeInput] = useState<string>('');

  // Step 2 state
  const [challenge, setChallenge] = useState<OtpRequestResponse | null>(null);
  const [otpCode, setOtpCode] = useState<string>('');
  const [resendSecondsLeft, setResendSecondsLeft] = useState<number>(0);
  const [expirySecondsLeft, setExpirySecondsLeft] = useState<number>(0);

  // Request status
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    setExistingSession(readWebSession());
    return subscribeWebSession(() => {
      setExistingSession(readWebSession());
    });
  }, []);

  useEffect(() => {
    const queryRef = searchParams?.get('ref')?.trim();
    if (queryRef) {
      const normalized = queryRef.toUpperCase();
      setReferralCodeInput(normalized);
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          window.localStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, normalized);
        } catch {
          // Ignore storage errors
        }
      }
      return;
    }

    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        const storedRef = window.localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY)?.trim();
        if (storedRef) {
          setReferralCodeInput((prev) => prev || storedRef.toUpperCase());
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [searchParams]);

  // Countdown tick for OTP resend cooldown & challenge expiry
  useEffect(() => {
    if (step !== 'OTP' || !challenge) {
      return;
    }
    const updateExpiry = () => {
      const expiresMs = Date.parse(challenge.expiresAt);
      if (Number.isFinite(expiresMs)) {
        const diffSec = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
        setExpirySecondsLeft(diffSec);
      }
    };
    updateExpiry();

    const timer = window.setInterval(() => {
      setResendSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      updateExpiry();
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step, challenge]);

  const requestOtpChallenge = useCallback(
    async (e164Phone: string) => {
      setErrorMessage(null);
      setStatusNotice(null);

      if (!E164_PHONE_REGEX.test(e164Phone)) {
        setErrorMessage(
          'Enter a valid E.164 phone number (for example +919876543210 or 10-digit Indian mobile).',
        );
        return;
      }

      setSubmitting(true);
      try {
        const res = await apiFetch<OtpRequestResponse>('/v1/auth/otp/request', {
          method: 'POST',
          auth: false,
          body: {
            phone: e164Phone,
            phoneE164: e164Phone,
            purpose: 'LOGIN',
          },
        });
        setNormalizedPhoneE164(e164Phone);
        setChallenge(res);
        setOtpCode('');
        setResendSecondsLeft(Math.max(0, res.resendAfterSec ?? 30));
        setStep('OTP');
        setStatusNotice(`6-digit verification code sent to ${res.maskedPhone}.`);
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`${err.message} (${err.code})`);
        } else {
          setErrorMessage('Unable to request OTP right now. Please check your connection and retry.');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const handleRequestSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const candidate = normalizePhoneToE164(phoneInput, countryPrefix);
    await requestOtpChallenge(candidate);
  };

  const handleVerifySubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!challenge) {
      setStep('PHONE');
      return;
    }

    const cleanedCode = otpCode.replace(/\D/g, '').slice(0, 6);
    if (!SIX_DIGIT_OTP_REGEX.test(cleanedCode)) {
      setErrorMessage('Please enter the complete 6-digit numeric OTP code.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setStatusNotice(null);

    try {
      const trimmedReferralCode = referralCodeInput.trim().toUpperCase();
      const authRes = await apiFetch<AuthSessionResponse>('/v1/auth/otp/verify', {
        method: 'POST',
        auth: false,
        body: {
          challengeId: challenge.challengeId,
          otp: cleanedCode,
          code: cleanedCode,
          deviceName: 'Sell-Ox Web (0.1.0)',
          device: {
            platform: 'WEB',
            appVersion: '0.1.0',
          },
          ...(trimmedReferralCode.length > 0
            ? { referralCode: trimmedReferralCode }
            : {}),
        },
      });

      const expiresAt =
        typeof authRes.expiresInSec === 'number' && authRes.expiresInSec > 0
          ? new Date(Date.now() + authRes.expiresInSec * 1000).toISOString()
          : undefined;

      const verifications = Array.isArray(authRes.user.verifications)
        ? authRes.user.verifications
        : [];

      const nextSession: WebAuthSession = {
        accessToken: authRes.accessToken,
        refreshToken: authRes.refreshToken,
        ...(expiresAt ? { expiresAt } : {}),
        user: {
          id: authRes.user.id,
          displayName: authRes.user.displayName,
          phoneVerified: verifications.includes('PHONE') || true,
          emailVerified: verifications.includes('EMAIL'),
          role: authRes.user.role,
          preferredLanguage: authRes.user.language,
        },
      };

      writeWebSession(nextSession);
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          window.localStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
      router.push(redirectTarget);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`${err.message} (${err.code})`);
      } else {
        setErrorMessage('Verification failed. Please check the 6-digit code and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatMmSs = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      style={{
        maxWidth: '520px',
        margin: '16px auto 40px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1E3A8A',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '14px',
          }}
        >
          🔒 Zero-Spam Phone Verification · Private by Default
        </div>

        <h1
          style={{
            margin: '0 0 8px',
            fontSize: '24px',
            fontWeight: 800,
            color: '#0F172A',
            letterSpacing: '-0.02em',
          }}
        >
          {step === 'PHONE' ? 'Sign in to Sell-Ox' : 'Verify 6-Digit OTP'}
        </h1>
        <p
          style={{
            margin: '0 0 20px',
            fontSize: '14px',
            color: '#475569',
          }}
        >
          {step === 'PHONE'
            ? 'Your phone number is never shown publicly on listings or chat. Buyers and sellers connect safely via in-app chat, structured offers, and confirmed visits.'
            : `Enter the 6-digit code sent to ${challenge?.maskedPhone ?? normalizedPhoneE164}.`}
        </p>

        {redirectTarget !== '/' && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              fontSize: '12.5px',
              color: '#334155',
              marginBottom: '16px',
            }}
          >
            After signing in, you&apos;ll continue to{' '}
            <code
              style={{
                fontWeight: 700,
                color: '#1E3A8A',
                backgroundColor: '#EFF6FF',
                padding: '2px 6px',
                borderRadius: '4px',
              }}
            >
              {redirectTarget}
            </code>
          </div>
        )}

        {existingSession && step === 'PHONE' && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #6EE7B7',
              marginBottom: '20px',
            }}
          >
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#065F46' }}>
              Signed in as {existingSession.user.displayName}
            </div>
            <div
              style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '10px',
              }}
            >
              <button
                type="button"
                onClick={() => router.push(redirectTarget)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#047857',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Continue to {redirectTarget === '/' ? 'Marketplace' : redirectTarget}
              </button>
              <button
                type="button"
                onClick={() => writeWebSession(null)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #047857',
                  backgroundColor: '#FFFFFF',
                  color: '#065F46',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Switch Account
              </button>
            </div>
          </div>
        )}

        {/* Step Indicator */}
        <div
          aria-label="Sign-in steps"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: 700,
              backgroundColor: step === 'PHONE' ? '#1E3A8A' : '#EFF6FF',
              color: step === 'PHONE' ? '#FFFFFF' : '#1E3A8A',
              border: '1px solid #93C5FD',
            }}
          >
            1. Phone Number
          </div>
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: 700,
              backgroundColor: step === 'OTP' ? '#1E3A8A' : '#F1F5F9',
              color: step === 'OTP' ? '#FFFFFF' : '#64748B',
              border: step === 'OTP' ? '1px solid #1E3A8A' : '1px solid #CBD5E1',
            }}
          >
            2. 6-Digit OTP
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FCA5A5',
              color: '#991B1B',
              fontSize: '13.5px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            {errorMessage}
          </div>
        )}

        {statusNotice && !errorMessage && (
          <div
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #6EE7B7',
              color: '#065F46',
              fontSize: '13.5px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            {statusNotice}
          </div>
        )}

        {step === 'PHONE' ? (
          <form onSubmit={(e) => void handleRequestSubmit(e)}>
            <label
              htmlFor="phone-e164-input"
              style={{
                display: 'block',
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#0F172A',
                marginBottom: '6px',
              }}
            >
              Mobile Number (Indian +91 or International E.164)
            </label>

            <div
              style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '8px',
              }}
            >
              <select
                aria-label="Country Calling Code"
                value={countryPrefix}
                onChange={(e) => setCountryPrefix(e.target.value)}
                disabled={submitting || phoneInput.trim().startsWith('+')}
                style={{
                  padding: '11px 10px',
                  borderRadius: '10px',
                  border: '1px solid #94A3B8',
                  backgroundColor: '#F8FAFC',
                  color: '#0F172A',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  minWidth: '140px',
                }}
              >
                {COUNTRY_PREFIX_OPTIONS.map((opt) => (
                  <option key={opt.prefix} value={opt.prefix}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <input
                id="phone-e164-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="9876543210 or +919876543210"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                disabled={submitting}
                style={{
                  flex: 1,
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #94A3B8',
                  fontSize: '15px',
                  color: '#0F172A',
                  fontWeight: 600,
                  minWidth: 0,
                }}
              />
            </div>

            <div
              style={{
                fontSize: '12px',
                color: '#64748B',
                marginBottom: '16px',
              }}
            >
              Formatted E.164 preview:{' '}
              <code style={{ color: '#0F172A', fontWeight: 700 }}>
                {phoneInput.trim()
                  ? normalizePhoneToE164(phoneInput, countryPrefix)
                  : `${countryPrefix}••••••••••`}
              </code>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label
                htmlFor="referral-code-input"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '6px',
                }}
              >
                Referral Code (Optional)
              </label>
              <input
                id="referral-code-input"
                type="text"
                maxLength={24}
                placeholder="SX-XXXXXX"
                value={referralCodeInput}
                onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                disabled={submitting}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#F8FAFC',
                  fontSize: '14px',
                  color: '#0F172A',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              />
              <div style={{ marginTop: '4px', fontSize: '11.5px', color: '#64748B' }}>
                Have a friend&apos;s invite code? Apply it here before signing in.
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || phoneInput.trim().length < 6}
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor:
                  submitting || phoneInput.trim().length < 6 ? '#94A3B8' : '#1E3A8A',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor:
                  submitting || phoneInput.trim().length < 6 ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Sending OTP…' : 'Send 6-Digit OTP →'}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerifySubmit(e)}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #CBD5E1',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>OTP Challenge Target</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                  {challenge?.maskedPhone ?? normalizedPhoneE164}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: '#64748B' }}>Expires in</div>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: expirySecondsLeft <= 30 ? '#B91C1C' : '#1E3A8A',
                  }}
                >
                  {formatMmSs(expirySecondsLeft)}
                </div>
              </div>
            </div>

            <label
              htmlFor="otp-code-input"
              style={{
                display: 'block',
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#0F172A',
                marginBottom: '6px',
              }}
            >
              6-Digit Verification Code
            </label>
            <input
              id="otp-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              placeholder="••••••"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={submitting}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px 16px',
                borderRadius: '10px',
                border: '2px solid #1E3A8A',
                fontSize: '22px',
                letterSpacing: '0.35em',
                textAlign: 'center',
                fontWeight: 800,
                color: '#0F172A',
                marginBottom: '16px',
              }}
            />

            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="otp-referral-code-input"
                style={{
                  display: 'block',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '5px',
                }}
              >
                Referral Code (Optional)
              </label>
              <input
                id="otp-referral-code-input"
                type="text"
                maxLength={24}
                placeholder="SX-XXXXXX"
                value={referralCodeInput}
                onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                disabled={submitting}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '9px 12px',
                  borderRadius: '9px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#F8FAFC',
                  fontSize: '13.5px',
                  color: '#0F172A',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || otpCode.length !== 6 || expirySecondsLeft === 0}
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor:
                  submitting || otpCode.length !== 6 || expirySecondsLeft === 0
                    ? '#94A3B8'
                    : '#047857',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor:
                  submitting || otpCode.length !== 6 || expirySecondsLeft === 0
                    ? 'not-allowed'
                    : 'pointer',
                marginBottom: '12px',
              }}
            >
              {submitting ? 'Verifying…' : 'Verify & Sign In'}
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setStep('PHONE');
                  setErrorMessage(null);
                  setStatusNotice(null);
                }}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                ← Change Number
              </button>

              <button
                type="button"
                disabled={submitting || resendSecondsLeft > 0}
                onClick={() => void requestOtpChallenge(normalizedPhoneE164)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #93C5FD',
                  backgroundColor: resendSecondsLeft > 0 ? '#F1F5F9' : '#EFF6FF',
                  color: resendSecondsLeft > 0 ? '#64748B' : '#1E3A8A',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor:
                    submitting || resendSecondsLeft > 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {resendSecondsLeft > 0
                  ? `Resend OTP in ${resendSecondsLeft}s`
                  : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        {/* Staging / Console OTP Provider Tip */}
        <div
          style={{
            marginTop: '22px',
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#FFFBEB',
            border: '1px solid #FCD34D',
            color: '#78350F',
            fontSize: '12.5px',
            lineHeight: 1.5,
          }}
        >
          <strong style={{ display: 'block', marginBottom: '2px' }}>
            🛠️ Staging &amp; Local Environment Note
          </strong>
          On staging environments running with <code>OTP_PROVIDER=console</code>, 6-digit
          OTP verification codes are written directly to <code>sellox-api</code> server logs
          instead of external SMS gateways.
        </div>

        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12.5px',
            color: '#64748B',
          }}
        >
          <span>DPDP-compliant privacy protection</span>
          <Link
            href="/"
            style={{ color: '#1E3A8A', fontWeight: 600, textDecoration: 'none' }}
          >
            Back to Browse
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            maxWidth: '520px',
            margin: '32px auto',
            padding: '28px',
            borderRadius: '16px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#475569',
            fontSize: '14px',
          }}
        >
          Loading Sell-Ox sign-in…
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
