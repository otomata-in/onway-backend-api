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
import { useT, useWebLocale } from '../../components/LocaleProvider';
import { MobileBarActions } from '../../components/MobileBarSlot';
import { SxIcon } from '../../components/SxIcon';
import {
  ConsumerApiError,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';
import { useMobileBarTitle } from '../../lib/mobileBar';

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

/** Same sign-in reason the app shows when a protected page sent the visitor here. */
function signInReasonKey(from: string): string {
  if (from.startsWith('/deals')) return 'authReasonDeals';
  if (from.startsWith('/sell')) return 'authReasonSell';
  return 'authReasonDefault';
}

function LoginContent() {
  const t = useT();
  const { locale, setLocale } = useWebLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = useMemo(
    () => sanitizeInternalRedirect(searchParams?.get('from') ?? null),
    [searchParams],
  );

  const [existingSession, setExistingSession] = useState<WebAuthSession | null>(null);
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  useMobileBarTitle(step === 'PHONE' ? t('actionSignIn') : t('authOtpTitle'));

  // Step 1 state
  const [countryPrefix, setCountryPrefix] = useState<string>('+91');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [normalizedPhoneE164, setNormalizedPhoneE164] = useState<string>('');
  const [referralCodeInput, setReferralCodeInput] = useState<string>('');
  const [referralExpanded, setReferralExpanded] = useState<boolean>(false);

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
      setReferralExpanded(true);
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
          setReferralExpanded(true);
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
      // Google draws this button in an iframe, so CSS cannot give it the mobile look.
      const isMobile = window.matchMedia('(max-width: 900px)').matches;
      const isDark = document.documentElement.dataset.theme === 'dark';
      gsi.renderButton(container, {
        theme: isMobile && isDark ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: isMobile ? 'pill' : 'rectangular',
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
      setErrorMessage(t('authMobileNumberInvalid'));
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
      setStatusNotice(t('authOtpSentTo', { phone: res.maskedPhone }));
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`${err.message} (${err.code})`);
      } else {
        setErrorMessage(t('errorNetwork'));
      }
    } finally {
      setSubmitting(false);
    }
  }, [t]);

  const phoneIncomplete = phoneInput.trim().length < 6;

  const handleRequestSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phoneIncomplete) {
      setErrorMessage(t('authMobileNumberInvalid'));
      return;
    }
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
      setErrorMessage(t('authOtpInvalid'));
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
        setErrorMessage(t('authOtpInvalid'));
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
      className="sx-info-login"
      data-step={step}
      style={{
        maxWidth: '520px',
        margin: '16px auto 40px',
      }}
    >
      {step === 'PHONE' && (
        <MobileBarActions>
          <button
            type="button"
            className="sx-mobile-bar-btn sx-info-lang-toggle"
            onClick={() => setLocale(locale === 'ml' ? 'en' : 'ml')}
          >
            <SxIcon name="translate" size={18} />
            <span>{locale === 'ml' ? t('languageEnglish') : t('languageMalayalam')}</span>
          </button>
        </MobileBarActions>
      )}
      <div
        className="sx-info-login-card"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: 'var(--sx-shadow-md)',
        }}
      >
        <img
          className="sx-info-login-logo"
          src="/sellox-mark.png"
          alt=""
          width={96}
          height={96}
        />

        <div
          className="sx-desktop-only"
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
          className="sx-info-login-title"
          style={{
            margin: '0 0 8px',
            fontSize: '24px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
            letterSpacing: '-0.02em',
          }}
        >
          {step === 'PHONE' ? t('authSignInTitle') : t('authOtpTitle')}
        </h1>
        <p
          className="sx-info-login-subtitle"
          style={{
            margin: '0 0 20px',
            fontSize: '14px',
            color: 'var(--sx-ink-secondary)',
          }}
        >
          {step === 'PHONE'
            ? t('authSignInSubtitle')
            : t('authOtpSentTo', { phone: challenge?.maskedPhone ?? normalizedPhoneE164 })}
        </p>

        {redirectTarget !== '/' && step === 'PHONE' && (
          <div className="sx-info-reason">
            <SxIcon name="lock" size={20} />
            <span>{t(signInReasonKey(redirectTarget))}</span>
          </div>
        )}

        {redirectTarget !== '/' && (
          <div
            className="sx-desktop-only"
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
            className="sx-info-session"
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
          className="sx-desktop-only"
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
            className="sx-desktop-only"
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
                className="sx-info-label"
                style={{
                  display: 'block',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  marginBottom: '6px',
                }}
              >
                {t('authMobileNumberLabel')}
              </label>

              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                <span className="sx-info-dial">
                  <span className="sx-info-dial-label" aria-hidden="true">
                    {(COUNTRY_PREFIX_OPTIONS.find((opt) => opt.prefix === countryPrefix)?.label ?? '').replace(/ \(.*$/, '')}
                  </span>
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
                </span>

                <input
                  id="phone-e164-input"
                  className="sx-info-field"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  placeholder={t('authMobileNumberHint')}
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
                className="sx-desktop-only"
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

              <button
                type="button"
                className="sx-info-referral-toggle"
                aria-expanded={referralExpanded}
                aria-controls="login-referral-section"
                onClick={() => setReferralExpanded((prev) => !prev)}
              >
                <SxIcon name={referralExpanded ? 'chevron_down' : 'card_giftcard'} size={18} />
                {t('shellReferralPrompt')}
              </button>

              <div
                id="login-referral-section"
                className="sx-info-referral"
                data-open={referralExpanded}
                style={{ marginBottom: '18px' }}
              >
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
                  {t('shellReferralCodeLabel')}
                </label>
                <input
                  id="referral-code-input"
                  className="sx-info-field"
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
                  className="sx-desktop-only"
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
                className="sx-info-cta sx-info-send-otp"
                data-incomplete={phoneIncomplete}
                disabled={submitting || googleSubmitting}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor:
                    submitting || googleSubmitting || phoneIncomplete
                      ? 'var(--sx-ink-muted)'
                      : 'var(--sx-brand)',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor:
                    submitting || googleSubmitting || phoneIncomplete
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {submitting ? t('authSendingOtp') : t('authSendOtp')}
              </button>
            </form>

            {/* Divider + Continue with Google */}
            <div
              data-testid="google-signin-section"
              className="sx-info-google"
              style={{
                marginTop: '20px',
                paddingTop: '18px',
                borderTop: '1px solid var(--sx-border-subtle)',
              }}
            >
              <div className="sx-info-or">{t('authOr')}</div>
              <div
                className="sx-desktop-only"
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
                {t('authOr')} · {t('authContinueWithGoogle')}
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
                      {t('authOtpVerifying')}
                    </span>
                  ) : !googleSdkReady ? (
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--sx-ink-muted)',
                      }}
                    >
                      {t('statusLoading')}
                    </span>
                  ) : null}
                </div>
              ) : (
                <div
                  className="sx-info-google-off"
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
                    {t('authContinueWithGoogle')}
                  </span>
                  <span
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    {t('authGoogleUnavailable')}
                  </span>
                </div>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={(e) => void handleVerifySubmit(e)}>
            <p className="sx-info-otp-expiry">
              {challenge && Date.parse(challenge.expiresAt) <= Date.now()
                ? t('authOtpExpired')
                : t('authOtpExpiresIn', { time: formatMmSs(expirySecondsLeft) })}
            </p>
            <div
              className="sx-desktop-only"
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
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: expirySecondsLeft <= 30 ? 'var(--sx-danger)' : 'var(--sx-brand)',
                  }}
                >
                  {t('authOtpExpiresIn', { time: formatMmSs(expirySecondsLeft) })}
                </div>
              </div>
            </div>

            <label
              htmlFor="otp-code-input"
              className="sx-page-heading"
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
              className="sx-info-otp-field"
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

            <div className="sx-desktop-only" style={{ marginBottom: '16px' }}>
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
              className="sx-info-cta"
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
              {submitting ? t('authOtpVerifying') : t('authOtpVerifyButton')}
            </button>

            <div
              className="sx-info-otp-actions"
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
                ← {t('verificationChangeNumber')}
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
                  ? t('authOtpResendIn', { seconds: resendSecondsLeft })
                  : t('authOtpResendButton')}
              </button>
            </div>
          </form>
        )}

        <div
          className="sx-info-login-terms"
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid var(--sx-border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12.5px',
            color: 'var(--sx-ink-muted)',
            gap: '12px',
          }}
        >
          <span>{t('authDpdpNotice')}</span>
          <Link
            href="/"
            className="sx-desktop-only"
            style={{ color: 'var(--sx-brand)', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            {t('actionBack')} · {t('navBrowse')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const t = useT();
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
          {t('statusLoading')}
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
