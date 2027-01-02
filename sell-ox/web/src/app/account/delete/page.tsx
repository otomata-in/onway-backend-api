'use client';

import {
  E164_PHONE_REGEX,
  SIX_DIGIT_OTP_REGEX,
  type AuthSessionResponse,
  type DeleteMeResponse,
  type OtpRequestResponse,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useT } from '../../../components/LocaleProvider';
import {
  ConsumerApiError,
  apiFetch,
  clearCompareIds,
  generateIdempotencyKey,
  readWebSession,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import { useMobileBarTitle } from '../../../lib/mobileBar';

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
  { prefix: '+91', label: '+91 (India)' },
  { prefix: '+971', label: '+971 (UAE)' },
  { prefix: '+966', label: '+966 (Saudi)' },
  { prefix: '+974', label: '+974 (Qatar)' },
  { prefix: '+968', label: '+968 (Oman)' },
  { prefix: '+44', label: '+44 (UK)' },
  { prefix: '+1', label: '+1 (US/CA)' },
];

export default function AccountDeletePage() {
  const t = useT();
  useMobileBarTitle(t('settingsDeleteAccountTitle'));
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [authStep, setAuthStep] = useState<'PHONE' | 'OTP'>('PHONE');

  // OTP sign-in fields when not authenticated yet
  const [countryPrefix, setCountryPrefix] = useState<string>('+91');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [normalizedPhoneE164, setNormalizedPhoneE164] = useState<string>('');
  const [challenge, setChallenge] = useState<OtpRequestResponse | null>(null);
  const [otpCode, setOtpCode] = useState<string>('');
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  // Account deletion form state (`DELETE /v1/me`)
  const [reason, setReason] = useState<string>('');
  const [confirmText, setConfirmText] = useState<string>('');
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deletionReceipt, setDeletionReceipt] = useState<DeleteMeResponse | null>(null);

  // Feedback banners
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const handleOtpRequest = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setErrorMessage(null);
      setStatusNotice(null);

      const candidate = normalizePhoneToE164(phoneInput, countryPrefix);
      if (!E164_PHONE_REGEX.test(candidate)) {
        setErrorMessage(t('authMobileNumberInvalid'));
        return;
      }

      setAuthSubmitting(true);
      try {
        const res = await apiFetch<OtpRequestResponse>('/v1/auth/otp/request', {
          method: 'POST',
          auth: false,
          body: {
            phone: candidate,
            phoneE164: candidate,
            purpose: 'LOGIN',
          },
        });
        setNormalizedPhoneE164(candidate);
        setChallenge(res);
        setOtpCode('');
        setAuthStep('OTP');
        setStatusNotice(t('authOtpSentTo', { phone: res.maskedPhone }));
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`${err.message} (${err.code})`);
        } else {
          setErrorMessage(t('errorNetwork'));
        }
      } finally {
        setAuthSubmitting(false);
      }
    },
    [phoneInput, countryPrefix, t],
  );

  const handleOtpVerify = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!challenge) {
        setAuthStep('PHONE');
        return;
      }

      const cleaned = otpCode.replace(/\D/g, '').slice(0, 6);
      if (!SIX_DIGIT_OTP_REGEX.test(cleaned)) {
        setErrorMessage(t('authOtpInvalid'));
        return;
      }

      setAuthSubmitting(true);
      setErrorMessage(null);
      setStatusNotice(null);

      try {
        const authRes = await apiFetch<AuthSessionResponse>('/v1/auth/otp/verify', {
          method: 'POST',
          auth: false,
          body: {
            challengeId: challenge.challengeId,
            otp: cleaned,
            code: cleaned,
            deviceName: 'Sell-Ox Web Account Deletion Portal',
            device: {
              platform: 'WEB',
              appVersion: '0.1.0',
            },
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
        setStatusNotice(
          `Authenticated as ${nextSession.user.displayName}. Type DELETE below to permanently erase your account.`,
        );
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`${err.message} (${err.code})`);
        } else {
          setErrorMessage(t('authOtpInvalid'));
        }
      } finally {
        setAuthSubmitting(false);
      }
    },
    [challenge, otpCode, t],
  );

  const handleDeleteAccount = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setErrorMessage(null);
      setStatusNotice(null);

      if (confirmText !== 'DELETE') {
        setErrorMessage(t('settingsDeleteAccountWarning'));
        return;
      }

      setDeleting(true);
      try {
        const trimmedReason = reason.trim();
        const res = await apiFetch<DeleteMeResponse>('/v1/me', {
          method: 'DELETE',
          idempotencyKey: generateIdempotencyKey(),
          body: {
            confirmText: 'DELETE' as const,
            ...(trimmedReason.length > 0 ? { reason: trimmedReason } : {}),
          },
        });
        writeWebSession(null);
        clearCompareIds();
        setDeletionReceipt(res);
        setConfirmText('');
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`${err.message} (${err.code})`);
        } else {
          setErrorMessage(
            'Account deletion request failed. Please try again or contact wavelet.in@gmail.com.',
          );
        }
      } finally {
        setDeleting(false);
      }
    },
    [confirmText, reason, t],
  );

  return (
    <div
      className="sx-info-page sx-info-delete"
      style={{
        maxWidth: '940px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
    >
      {/* Top Legal Links */}
      <nav
        aria-label="Legal and privacy links"
        className="sx-info-tabs"
        style={{
          display: 'flex',
          gap: '14px',
          flexWrap: 'wrap',
          fontSize: '13.5px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <Link
          href="/legal/privacy"
          style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
        >
          Privacy Policy
        </Link>
        <Link
          href="/legal/terms"
          style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
        >
          Terms of Use
        </Link>
        <Link
          href="/legal/prohibited-items"
          style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
        >
          {t('settingsProhibitedTitle')}
        </Link>
        <span aria-current="page" style={{ color: 'var(--sx-danger)', fontWeight: 800, textDecoration: 'underline' }}>
          {t('settingsDeleteAccountTitle')}
        </span>
      </nav>

      {/* Header */}
      <header
        className="sx-info-legal-intro"
        style={{
          backgroundColor: 'var(--sx-surface-elevated)',
          color: 'var(--sx-ink)',
          borderRadius: '16px',
          padding: '28px',
          border: '1px solid var(--sx-border)',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid rgba(220, 38, 38, 0.4)',
            color: 'var(--sx-danger)',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          Google Play Data Deletion Portal · DPDP Act 2023 Right to Erasure
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: 800, color: 'var(--sx-ink)' }}>
          {t('settingsDeleteAccountTitle')} (app.sellox.android / onwaymarket.in)
        </h1>
        <p style={{ margin: 0, fontSize: '14.5px', color: 'var(--sx-ink-secondary)' }}>
          You can permanently delete your <strong>Sell-Ox</strong> account and scrub associated
          personal data either inside the Sell-Ox mobile app (<code>app.sellox.android</code>) or
          directly on this web page without reinstalling the app.
        </p>
      </header>

      {/* Step-by-Step Instructions (In-App + Web) */}
      <section
        aria-labelledby="deletion-steps-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="deletion-steps-heading"
          style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          1. How to Delete Your Sell-Ox Account
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border)',
            }}
          >
            <strong style={{ display: 'block', color: 'var(--sx-ink)', marginBottom: '8px' }}>
              Option A — Inside the Sell-Ox Mobile App (app.sellox.android)
            </strong>
            <ol
              style={{
                margin: 0,
                paddingLeft: '20px',
                fontSize: '13.5px',
                color: 'var(--sx-ink-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <li>
                Open the <strong>Sell-Ox</strong> app on Android or iOS.
              </li>
              <li>
                Navigate to <code>Me -&gt; Settings -&gt; Delete Account</code>.
              </li>
              <li>
                Ensure you have no active <code>RESERVED</code> handover deal open (complete or
                cancel active reservations first).
              </li>
              <li>
                Type <code>DELETE</code> and confirm to execute <code>DELETE /v1/me</code>.
              </li>
            </ol>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
            }}
          >
            <strong style={{ display: 'block', color: 'var(--sx-brand)', marginBottom: '8px' }}>
              Option B — Directly on This Web Page (No App Required)
            </strong>
            <ol
              style={{
                margin: 0,
                paddingLeft: '20px',
                fontSize: '13.5px',
                color: 'var(--sx-ink)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <li>
                Verify your account below via <strong>6-digit Phone OTP</strong> (or use your
                existing signed-in web session).
              </li>
              <li>Optionally provide feedback on why you are leaving.</li>
              <li>
                Type <code>DELETE</code> in the confirmation box and click{' '}
                <strong>Permanently Delete My Sell-Ox Account</strong>.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* What Gets Deleted vs Purged <=72h vs Retained Table */}
      <section
        aria-labelledby="data-retention-schedule-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="data-retention-schedule-heading"
          style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          2. Data Deletion Timeline &amp; Statutory Retention Disclosure
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table
            className="sx-info-stack-table"
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13.5px',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--sx-surface-elevated)',
                  borderBottom: '2px solid var(--sx-border)',
                }}
              >
                <th style={{ padding: '10px 12px', width: '28%', color: 'var(--sx-ink)' }}>
                  Erasure Tier &amp; SLA
                </th>
                <th style={{ padding: '10px 12px', color: 'var(--sx-ink)' }}>
                  Exact Data Types &amp; Action Taken
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--sx-border-subtle)', verticalAlign: 'top' }}>
                <td style={{ padding: '12px', fontWeight: 800, color: 'var(--sx-success)' }}>
                  Deleted Immediately
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sx-ink-muted)' }}>
                    Synchronous on DELETE /v1/me
                  </div>
                </td>
                <td style={{ padding: '12px', color: 'var(--sx-ink-secondary)' }}>
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    <li>
                      <strong>Profile PII scrubbed:</strong> Display name replaced with{' '}
                      <code>&quot;Deleted User&quot;</code>; phone number (<code>phoneE164</code>),
                      email address, avatar URL, bio, and verification flags set to{' '}
                      <code>NULL</code> / cleared.
                    </li>
                    <li>
                      <strong>Credentials &amp; AI tokens revoked:</strong> All JWT refresh tokens,
                      active sessions, FCM/APNs push registrations, OAuth tokens, and MCP Personal
                      Access Tokens (<code>sx_pat_*</code> + Redis cache entries) revoked
                      instantaneously.
                    </li>
                    <li>
                      <strong>Listings unpublished &amp; coordinates scrubbed:</strong> All active,
                      draft, paused, and pending-review listings move to <code>REMOVED</code>; exact
                      seller coordinates and plot boundaries are scrubbed.
                    </li>
                  </ul>
                </td>
              </tr>

              <tr style={{ borderBottom: '1px solid var(--sx-border-subtle)', verticalAlign: 'top' }}>
                <td style={{ padding: '12px', fontWeight: 800, color: 'var(--sx-brand)' }}>
                  Purged Within &lt;= 72 Hours
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sx-ink-muted)' }}>
                    media.purge background worker
                  </div>
                </td>
                <td style={{ padding: '12px', color: 'var(--sx-ink-secondary)' }}>
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    <li>
                      <strong>Uploaded photos &amp; videos:</strong> Raw and variant listing images,
                      videos, and avatar objects stored in S3/R2 object storage are permanently
                      deleted within <strong>&lt;= 72 hours</strong>.
                    </li>
                    <li>
                      <strong>CDN &amp; ephemeral caches:</strong> Edge media caches and Redis keys
                      associated with your listings expire or are evicted within{' '}
                      <strong>&lt;= 72 hours</strong>.
                    </li>
                  </ul>
                </td>
              </tr>

              <tr style={{ verticalAlign: 'top' }}>
                <td style={{ padding: '12px', fontWeight: 800, color: 'var(--sx-warning)' }}>
                  Retained Solely for Legal, Tax &amp; Fraud Prevention
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sx-ink-muted)' }}>
                    Anonymized · Statutory period only
                  </div>
                </td>
                <td style={{ padding: '12px', color: 'var(--sx-ink-secondary)' }}>
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    <li>
                      <strong>Anonymized safety &amp; moderation audit logs:</strong> De-identified
                      moderation actions, scam/abuse report records, and cryptographic media audit
                      hashes retained strictly to prevent ban evasion and comply with IT Rules 2021
                      law-enforcement obligations (with zero phone/email PII).
                    </li>
                    <li>
                      <strong>Statutory tax &amp; accounting records:</strong> If you purchased paid
                      boosts or partner services, GST/accounting invoice records are retained solely
                      for the statutory period required under Indian tax law (up to 8 financial
                      years where applicable).
                    </li>
                  </ul>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Self-Service Deletion Execution Card */}
      <section
        aria-labelledby="execute-deletion-heading"
        className="sx-info-delete-form"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '2px solid rgba(220, 38, 38, 0.45)',
          borderRadius: '16px',
          padding: '26px',
        }}
      >
        <h2
          id="execute-deletion-heading"
          style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: 800, color: 'var(--sx-danger)' }}
        >
          3. Authenticate &amp; Submit Permanent Account Deletion (DELETE /v1/me)
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '14px', color: 'var(--sx-ink-secondary)' }}>
          {t('settingsDeleteAccountWarning')}
        </p>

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

        {deletionReceipt ? (
          <div
            role="status"
            style={{
              padding: '20px',
              borderRadius: '12px',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid rgba(5, 150, 105, 0.45)',
              color: 'var(--sx-success)',
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800 }}>
              Account Deleted ({deletionReceipt.status})
            </h3>
            <p style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--sx-ink)' }}>
              Your Sell-Ox profile PII, refresh tokens, sessions, and <code>sx_pat_*</code> tokens
              have been scrubbed, and uploaded media purge (<code>&lt;= 72 hours</code>) has been
              queued.
            </p>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
              Final tombstone audit window ends: <code>{deletionReceipt.scheduledPurgeAt}</code>
            </div>
          </div>
        ) : !session ? (
          <div>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border)',
                fontSize: '13.5px',
                color: 'var(--sx-ink-secondary)',
                marginBottom: '16px',
              }}
            >
              <strong>Step 3A — Verify Account Ownership via Phone OTP:</strong> Sign in below with
              your registered Sell-Ox mobile number (or{' '}
              <Link
                href="/login?from=/account/delete"
                style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
              >
                use the full sign-in page
              </Link>
              ).
            </div>

            {authStep === 'PHONE' ? (
              <form onSubmit={(e) => void handleOtpRequest(e)}>
                <label
                  htmlFor="delete-phone-input"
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
                  className="sx-info-stack"
                  style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}
                >
                  <select
                    aria-label="Country Calling Code"
                    value={countryPrefix}
                    onChange={(e) => setCountryPrefix(e.target.value)}
                    disabled={authSubmitting || phoneInput.trim().startsWith('+')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    {COUNTRY_PREFIX_OPTIONS.map((opt) => (
                      <option key={opt.prefix} value={opt.prefix}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="delete-phone-input"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder={t('authMobileNumberHint')}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    disabled={authSubmitting}
                    style={{
                      flex: 1,
                      minWidth: '220px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '15px',
                      fontWeight: 600,
                    }}
                  />
                  <button
                    type="submit"
                    disabled={authSubmitting || phoneInput.trim().length < 6}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor:
                        authSubmitting || phoneInput.trim().length < 6
                          ? 'var(--sx-ink-muted)'
                          : 'var(--sx-brand)',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor:
                        authSubmitting || phoneInput.trim().length < 6 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {authSubmitting ? t('authSendingOtp') : t('authSendOtp')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => void handleOtpVerify(e)}>
                <label
                  htmlFor="delete-otp-input"
                  style={{
                    display: 'block',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: 'var(--sx-ink)',
                    marginBottom: '6px',
                  }}
                >
                  {t('authOtpSentTo', { phone: challenge?.maskedPhone ?? normalizedPhoneE164 })}
                </label>
                <div
                  className="sx-info-stack"
                  style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}
                >
                  <input
                    id="delete-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    placeholder={t('verificationOtpHint')}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    disabled={authSubmitting}
                    style={{
                      width: '180px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '2px solid var(--sx-brand)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '18px',
                      fontWeight: 800,
                      letterSpacing: '0.2em',
                      textAlign: 'center',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={authSubmitting || otpCode.length !== 6}
                    style={{
                      padding: '11px 18px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor:
                        authSubmitting || otpCode.length !== 6
                          ? 'var(--sx-ink-muted)'
                          : 'var(--sx-brand)',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor:
                        authSubmitting || otpCode.length !== 6 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {authSubmitting ? t('authOtpVerifying') : t('authOtpVerifyButton')}
                  </button>
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={() => {
                      setAuthStep('PHONE');
                      setErrorMessage(null);
                    }}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink-secondary)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {t('verificationChangeNumber')}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={(e) => void handleDeleteAccount(e)}>
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-danger-soft)',
                border: '1px solid rgba(220, 38, 38, 0.4)',
                marginBottom: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '13.5px', color: 'var(--sx-danger)' }}>
                Authenticated account to delete:{' '}
                <strong style={{ color: 'var(--sx-ink)' }}>{session.user.displayName}</strong> (
                <code>{session.user.id}</code>)
              </div>
              <button
                type="button"
                onClick={() => writeWebSession(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('actionSignOut')}
              </button>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label
                htmlFor="delete-reason-input"
                style={{
                  display: 'block',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  marginBottom: '6px',
                }}
              >
                Reason for deletion (optional, max 200 characters)
              </label>
              <input
                id="delete-reason-input"
                type="text"
                maxLength={200}
                placeholder="Optional feedback (e.g. sold my items, privacy preference)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={deleting}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '14px',
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="delete-confirm-input"
                style={{
                  display: 'block',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-danger)',
                  marginBottom: '6px',
                }}
              >
                Type <code>DELETE</code> in uppercase to confirm permanent erasure
              </label>
              <input
                id="delete-confirm-input"
                type="text"
                required
                autoComplete="off"
                placeholder="DELETE"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={deleting}
                style={{
                  width: '240px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '2px solid var(--sx-danger)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '16px',
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={deleting || confirmText !== 'DELETE'}
              style={{
                padding: '12px 22px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor:
                  deleting || confirmText !== 'DELETE'
                    ? 'var(--sx-ink-muted)'
                    : 'var(--sx-danger)',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 800,
                cursor: deleting || confirmText !== 'DELETE' ? 'not-allowed' : 'pointer',
              }}
            >
              {deleting ? t('statusLoading') : t('settingsConfirmDelete')}
            </button>
          </form>
        )}
      </section>

      {/* Grievance Officer Footer Note */}
      <section
        style={{
          backgroundColor: 'rgba(217, 119, 6, 0.12)',
          border: '1px solid rgba(217, 119, 6, 0.45)',
          borderRadius: '14px',
          padding: '16px 20px',
          fontSize: '13.5px',
          color: 'var(--sx-ink)',
        }}
      >
        <strong>{t('settingsGrievanceTitle')}</strong>:{' '}
        <a
          href="mailto:wavelet.in@gmail.com"
          style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
        >
          wavelet.in@gmail.com
        </a>{' '}
        (acknowledgement within <code>&lt;= 24 hours</code>, resolution within{' '}
        <code>&lt;= 15 days</code>).
      </section>
    </div>
  );
}
