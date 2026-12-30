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
  useRef,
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

const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '').trim();

interface GoogleIdCredentialResponse {
  readonly credential?: string;
}

interface GoogleAccountsIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleIdCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill';
      width?: number;
    },
  ) => void;
}

function getGoogleAccountsId(): GoogleAccountsIdApi | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    google?: { accounts?: { id?: GoogleAccountsIdApi } };
  };
  return win.google?.accounts?.id ?? null;
}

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
  const [googleSubmitting, setGoogleSubmitting] = useState<boolean>(false);
  const [googleSdkReady, setGoogleSdkReady] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);
  const referralCodeRef = useRef<string>(referralCodeInput);
  referralCodeRef.current = referralCodeInput;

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

  const persistAuthSessionAndRedirect = useCallback(
    (authRes: AuthSessionResponse, defaultPhoneVerified: boolean) => {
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
          phoneVerified: verifications.includes('PHONE') || defaultPhoneVerified,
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
    },
    [redirectTarget, router],
  );

  const handleGoogleCredential = useCallback(
    async (response: GoogleIdCredentialResponse) => {
      const idToken = response.credential?.trim();
      if (!idToken) {
        setErrorMessage('Google Sign-In did not return a valid ID token. Please try again.');
        return;
      }

      setGoogleSubmitting(true);
      setErrorMessage(null);
      setStatusNotice(null);

      try {
        const trimmedReferralCode = referralCodeRef.current.trim().toUpperCase();
        const authRes = await apiFetch<AuthSessionResponse>('/v1/auth/google', {
          method: 'POST',
          auth: false,
          body: {
            idToken,
            deviceName: 'Sell-Ox Web (0.1.0)',
            ...(trimmedReferralCode.length > 0
              ? { referralCode: trimmedReferralCode }
              : {}),
          },
        });
        persistAuthSessionAndRedirect(authRes, false);
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`${err.message} (${err.code})`);
        } else {
          setErrorMessage('Google Sign-In failed. Please try again or use Phone OTP.');
        }
      } finally {
        setGoogleSubmitting(false);
      }
    },
    [persistAuthSessionAndRedirect],
  );

  // Load Google Identity Services SDK when NEXT_PUBLIC_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || step !== 'PHONE' || typeof window === 'undefined') {
      return;
    }

    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled) return;
      const gsi = getGoogleAccountsId();
      const container = googleButtonContainerRef.current;
      if (!gsi || !container) return;

      container.innerHTML = '';
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (resp) => {
          void handleGoogleCredential(resp);
        },
        auto_select: false,
      });
      gsi.renderButton(container, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: Math.min(440, Math.max(260, container.clientWidth || 380)),
      });
      setGoogleSdkReady(true);
    };

    if (getGoogleAccountsId()) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existingScript) {
      existingScript.addEventListener('load', renderGoogleButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', renderGoogleButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleButton;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.onload = null;
    };
  }, [step, handleGoogleCredential]);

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

  const requestOtpChallenge = useCallback(async (e164Phone: string) => {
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
        setErrorMessage(
          'Unable to request OTP right now. Please check your connection and retry.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }, []);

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

      persistAuthSessionAndRedirect(authRes, true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`${err.message} (${err.code})`);
      } else {
        setErrorMessage(
          'Verification failed. Please check the 6-digit code and try again.',
        );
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
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: 'var(--sx-shadow-md)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: 'var(--sx-brand-soft)',
            border: '1px solid var(--sx-brand-border)',
            color: 'var(--sx-brand)',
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
            color: 'var(--sx-ink)',
            letterSpacing: '-0.02em',
          }}
        >
          {step === 'PHONE' ? 'Sign in to Sell-Ox' : 'Verify 6-Digit OTP'}
        </h1>
        <p
          style={{
            margin: '0 0 20px',
            fontSize: '14px',
            color: 'var(--sx-ink-secondary)',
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
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border-subtle)',
              fontSize: '12.5px',
              color: 'var(--sx-ink-secondary)',
              marginBottom: '16px',
            }}
          >
            After signing in, you&apos;ll continue to{' '}
            <code
              style={{
                fontWeight: 700,
                color: 'var(--sx-brand)',
                backgroundColor: 'var(--sx-brand-soft)',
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
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid rgba(5, 150, 105, 0.4)',
              marginBottom: '20px',
            }}
          >
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--sx-success)' }}>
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
                  backgroundColor: 'var(--sx-brand)',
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
                  border: '1px solid var(--sx-brand-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-brand)',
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
              backgroundColor: step === 'PHONE' ? 'var(--sx-brand)' : 'var(--sx-brand-soft)',
              color: step === 'PHONE' ? '#FFFFFF' : 'var(--sx-brand)',
              border: '1px solid var(--sx-brand-border)',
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
              backgroundColor:
                step === 'OTP' ? 'var(--sx-brand)' : 'var(--sx-surface-elevated)',
              color: step === 'OTP' ? '#FFFFFF' : 'var(--sx-ink-muted)',
              border:
                step === 'OTP'
                  ? '1px solid var(--sx-brand)'
                  : '1px solid var(--sx-border)',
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
              backgroundColor: 'var(--sx-danger-soft)',
              border: '1px solid rgba(220, 38, 38, 0.4)',
              color: 'var(--sx-danger)',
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
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid rgba(5, 150, 105, 0.4)',
              color: 'var(--sx-success)',
              fontSize: '13.5px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            {statusNotice}
          </div>
        )}

        {step === 'PHONE' ? (
          <>
            <form onSubmit={(e) => void handleRequestSubmit(e)}>
              <label
                htmlFor="phone-e164-input"
                style={{
                  display: 'block',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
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
                  disabled={submitting || googleSubmitting || phoneInput.trim().startsWith('+')}
                  style={{
                    padding: '11px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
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
                  disabled={submitting || googleSubmitting}
                  style={{
                    flex: 1,
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    fontSize: '15px',
                    color: 'var(--sx-ink)',
                    fontWeight: 600,
                    minWidth: 0,
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--sx-ink-muted)',
                  marginBottom: '16px',
                }}
              >
                Formatted E.164 preview:{' '}
                <code style={{ color: 'var(--sx-ink)', fontWeight: 700 }}>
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
                    color: 'var(--sx-ink)',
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
                  disabled={submitting || googleSubmitting}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    fontSize: '14px',
                    color: 'var(--sx-ink)',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                  }}
                />
                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '11.5px',
                    color: 'var(--sx-ink-muted)',
                  }}
                >
                  Have a friend&apos;s invite code? Apply it here before signing in with OTP or
                  Google.
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || googleSubmitting || phoneInput.trim().length < 6}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor:
                    submitting || googleSubmitting || phoneInput.trim().length < 6
                      ? 'var(--sx-ink-muted)'
                      : 'var(--sx-brand)',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor:
                    submitting || googleSubmitting || phoneInput.trim().length < 6
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {submitting ? 'Sending OTP…' : 'Send 6-Digit OTP →'}
              </button>
            </form>

            {/* Divider + Continue with Google */}
            <div
              data-testid="google-signin-section"
              style={{
                marginTop: '20px',
                paddingTop: '18px',
                borderTop: '1px solid var(--sx-border-subtle)',
              }}
            >
              <div
                style={{
                  textAlign: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--sx-ink-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: '12px',
                }}
              >
                Or continue with Google
              </div>

              {GOOGLE_CLIENT_ID ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <div
                    ref={googleButtonContainerRef}
                    style={{
                      width: '100%',
                      minHeight: '42px',
                      display: 'flex',
                      justifyContent: 'center',
                    }}
                  />
                  {googleSubmitting ? (
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: 'var(--sx-brand)',
                      }}
                    >
                      Completing Google Sign-In…
                    </span>
                  ) : !googleSdkReady ? (
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--sx-ink-muted)',
                      }}
                    >
                      Loading Google Sign-In…
                    </span>
                  ) : null}
                </div>
              ) : (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px dashed var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--sx-ink-secondary)',
                    }}
                  >
                    Continue with Google
                  </span>
                  <span
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    Google OAuth not configured in this environment — use Phone OTP above.
                  </span>
                </div>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={(e) => void handleVerifySubmit(e)}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border)',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                  OTP Challenge Target
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                  {challenge?.maskedPhone ?? normalizedPhoneE164}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                  Expires in
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: expirySecondsLeft <= 30 ? 'var(--sx-danger)' : 'var(--sx-brand)',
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
                color: 'var(--sx-ink)',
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
                border: '2px solid var(--sx-brand)',
                backgroundColor: 'var(--sx-surface-subtle)',
                fontSize: '22px',
                letterSpacing: '0.35em',
                textAlign: 'center',
                fontWeight: 800,
                color: 'var(--sx-ink)',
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
                  color: 'var(--sx-ink-secondary)',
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
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  fontSize: '13.5px',
                  color: 'var(--sx-ink)',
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
                    ? 'var(--sx-ink-muted)'
                    : 'var(--sx-brand)',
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
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink-secondary)',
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
                  border: '1px solid var(--sx-brand-border)',
                  backgroundColor:
                    resendSecondsLeft > 0
                      ? 'var(--sx-surface-elevated)'
                      : 'var(--sx-brand-soft)',
                  color:
                    resendSecondsLeft > 0 ? 'var(--sx-ink-muted)' : 'var(--sx-brand)',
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

        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid var(--sx-border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12.5px',
            color: 'var(--sx-ink-muted)',
          }}
        >
          <span>DPDP-compliant privacy protection</span>
          <Link
            href="/"
            style={{ color: 'var(--sx-brand)', fontWeight: 600, textDecoration: 'none' }}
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
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            color: 'var(--sx-ink-secondary)',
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
