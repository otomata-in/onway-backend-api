'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

type CallbackKycStatus = 'verified' | 'pending' | 'failed';

function normalizeStatus(raw: string | null): CallbackKycStatus {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'verified' || normalized === 'success' || normalized === 'approved') {
    return 'verified';
  }
  if (normalized === 'failed' || normalized === 'rejected' || normalized === 'error' || normalized === 'cancelled') {
    return 'failed';
  }
  return 'pending';
}

interface StatusPresentation {
  readonly badgeLabel: string;
  readonly heading: string;
  readonly description: string;
  readonly iconSymbol: string;
  readonly iconBg: string;
  readonly iconColor: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly borderColor: string;
}

function getStatusPresentation(status: CallbackKycStatus): StatusPresentation {
  switch (status) {
    case 'verified':
      return {
        badgeLabel: 'KYC Verified',
        heading: 'Identity Verification Complete',
        description:
          'Your DigiLocker / Government ID verification succeeded. Your verified trust badge is now linked to your Sell-Ox account.',
        iconSymbol: '✓',
        iconBg: '#DCFCE7',
        iconColor: '#15803D',
        badgeBg: 'var(--sx-fp-great-deal-soft)',
        badgeColor: 'var(--sx-info-emerald)',
        borderColor: '#86EFAC',
      };
    case 'failed':
      return {
        badgeLabel: 'Verification Failed',
        heading: 'We Could Not Complete Verification',
        description:
          'Your DigiLocker / KYC session did not complete. Return to the Sell-Ox app or your web profile to try again.',
        iconSymbol: '!',
        iconBg: '#FEE2E2',
        iconColor: '#B91C1C',
        badgeBg: 'var(--sx-danger-soft)',
        badgeColor: 'var(--sx-info-red)',
        borderColor: '#FCA5A5',
      };
    case 'pending':
      return {
        badgeLabel: 'Verification Pending',
        heading: 'Verification In Progress',
        description:
          'Your DigiLocker / KYC submission has been received and is currently being processed. You can return to the Sell-Ox app to check your status.',
        iconSymbol: '…',
        iconBg: '#FEF3C7',
        iconColor: '#B45309',
        badgeBg: 'var(--sx-fp-slightly-high-soft)',
        badgeColor: 'var(--sx-gold)',
        borderColor: 'var(--sx-gold-border)',
      };
  }
}

function VerificationCallbackContent() {
  const searchParams = useSearchParams();
  const status = useMemo(
    () => normalizeStatus(searchParams.get('status')),
    [searchParams],
  );
  const reason = useMemo(() => {
    const raw = searchParams.get('reason');
    return raw && raw.trim().length > 0 ? raw.trim() : null;
  }, [searchParams]);

  const deepLinkHref = `sellox://me/verification?kyc=${status}`;
  const presentation = getStatusPresentation(status);
  const [redirectAttempted, setRedirectAttempted] = useState(false);

  useEffect(() => {
    setRedirectAttempted(true);
    const timer = window.setTimeout(() => {
      window.location.href = deepLinkHref;
    }, 150);
    return () => window.clearTimeout(timer);
  }, [deepLinkHref]);

  return (
    <section
      aria-labelledby="kyc-callback-heading"
      className="sx-info-kyc"
      style={{
        maxWidth: '480px',
        margin: '24px auto 40px',
        padding: '28px 24px',
        borderRadius: '16px',
        backgroundColor: 'var(--sx-surface)',
        border: `1px solid ${presentation.borderColor}`,
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
        textAlign: 'center',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '999px',
          backgroundColor: presentation.iconBg,
          color: presentation.iconColor,
          fontSize: '28px',
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
        }}
      >
        {presentation.iconSymbol}
      </div>

      <span
        style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: '999px',
          backgroundColor: presentation.badgeBg,
          color: presentation.badgeColor,
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}
      >
        {presentation.badgeLabel}
      </span>

      <h1
        id="kyc-callback-heading"
        style={{
          margin: '14px 0 8px',
          fontSize: '22px',
          fontWeight: 800,
          color: 'var(--sx-ink)',
          letterSpacing: '-0.02em',
        }}
      >
        {presentation.heading}
      </h1>

      <p
        style={{
          margin: '0 0 18px',
          fontSize: '14px',
          color: 'var(--sx-info-note)',
          lineHeight: 1.55,
        }}
      >
        {presentation.description}
      </p>

      {reason ? (
        <div
          role={status === 'failed' ? 'alert' : 'status'}
          style={{
            marginBottom: '20px',
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: status === 'failed' ? 'var(--sx-danger-soft)' : 'var(--sx-surface-elevated)',
            border: `1px solid ${status === 'failed' ? '#FECACA' : 'var(--sx-border)'}`,
            color: status === 'failed' ? 'var(--sx-info-red)' : 'var(--sx-ink-secondary)',
            fontSize: '13px',
            textAlign: 'left',
          }}
        >
          <strong>Details:</strong> {reason}
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginTop: '8px',
        }}
      >
        <a
          href={deepLinkHref}
          className="sx-info-pill"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '48px',
            padding: '12px 20px',
            borderRadius: '10px',
            backgroundColor: '#7459D9',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '15px',
            textDecoration: 'none',
          }}
        >
          Return to Sell-Ox App
        </a>

        <Link
          href="/me"
          className="sx-info-pill-outlined"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '46px',
            padding: '11px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-surface-subtle)',
            border: '1px solid var(--sx-border)',
            color: 'var(--sx-ink)',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
          }}
        >
          Go to Web Profile
        </Link>
      </div>

      {redirectAttempted ? (
        <p
          style={{
            margin: '18px 0 0',
            fontSize: '12px',
            color: 'var(--sx-ink-muted)',
          }}
        >
          Attempting to open the Sell-Ox app automatically. If nothing happens,
          tap <strong>Return to Sell-Ox App</strong> above or continue on web.
        </p>
      ) : null}
    </section>
  );
}

export default function VerificationCallbackPage() {
  return (
    <Suspense
      fallback={
        <section
          className="sx-info-kyc"
          style={{
            maxWidth: '480px',
            margin: '24px auto 40px',
            padding: '28px 24px',
            borderRadius: '16px',
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            textAlign: 'center',
            color: 'var(--sx-info-note)',
            fontSize: '14px',
          }}
        >
          Loading verification status...
        </section>
      }
    >
      <VerificationCallbackContent />
    </Suspense>
  );
}
