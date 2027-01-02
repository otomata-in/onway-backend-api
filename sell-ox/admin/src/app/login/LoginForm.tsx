'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ApiErrorEnvelopeSchema, type OtpRequestResponse } from '@sellox/contracts';
import { AdminApiHttpError, createAdminApiClient } from '../../lib/apiClient';
import {
  normalizeOperatorPhone,
  safeNextPath,
  writeOperatorToken,
} from '../../lib/operatorSession';
import { useOperatorSession } from '../../lib/useOperatorSession';
import { describeSignInError } from './loginModel';

const api = createAdminApiClient();

const field: CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  marginTop: '6px',
  padding: '11px 12px',
  borderRadius: '8px',
  border: '1px solid var(--login-field-border, #475569)',
  backgroundColor: 'var(--login-field-bg, #0F172A)',
  color: 'var(--login-field-ink, #F8FAFC)',
  fontSize: '16px',
};
const form: CSSProperties = { display: 'flex', flexDirection: 'column', gap: '14px' };
const label: CSSProperties = { fontSize: '13px', fontWeight: 600 };
const primary = (disabled: boolean): CSSProperties => ({
  padding: '11px 16px',
  borderRadius: '8px',
  border: 'none',
  backgroundColor: disabled ? 'var(--login-disabled, #334155)' : 'var(--login-primary, #0369A1)',
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: '14px',
  cursor: disabled ? 'default' : 'pointer',
});
const textButton = (disabled: boolean): CSSProperties => ({
  padding: '6px 0',
  border: 'none',
  background: 'none',
  color: disabled ? 'var(--login-muted, #94A3B8)' : 'var(--login-link, #7DD3FC)',
  fontSize: '13px',
  cursor: disabled ? 'default' : 'pointer',
});

/** Without `next` the form stays on the page, which then shows its signed-in view. */
export function LoginForm({ next }: { readonly next?: string | null }) {
  const session = useOperatorSession();
  const [phone, setPhone] = useState('');
  const [challenge, setChallenge] = useState<OtpRequestResponse | null>(null);
  const [otp, setOtp] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (challenge) {
      codeRef.current?.focus();
    }
  }, [challenge]);

  useEffect(() => {
    if (resendIn <= 0) {
      return;
    }
    const timer = setTimeout(() => setResendIn((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(describeSignInError(err));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    attempt(async () => {
      const e164 = normalizeOperatorPhone(phone);
      if (!e164) {
        setError('Enter a 10-digit mobile number, or the full number starting with +.');
        return;
      }
      const sent = await api.requestSignInCode(e164);
      setOtp('');
      setChallenge(sent);
      setResendIn(sent.resendAfterSec);
    });

  const verify = (event: FormEvent) => {
    event.preventDefault();
    void attempt(async () => {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge?.challengeId, otp }),
      });
      const payload: unknown = await res.json();
      if (!res.ok) {
        setOtp('');
        const { code, message } = ApiErrorEnvelopeSchema.parse(payload).error;
        throw new AdminApiHttpError({ status: res.status, code, message });
      }
      const { data } = payload as { data: { accessToken: string } };
      writeOperatorToken(data.accessToken);
      if (next !== undefined) {
        window.location.replace(safeNextPath(next));
      }
    });
  };

  if (session.signedIn) {
    return (
      <p style={{ margin: 0, fontSize: '14px' }}>
        You are signed in. To use another
        account, sign out at the top of the page.
      </p>
    );
  }

  const alert = error ? (
    <div role="alert" style={{ color: 'var(--login-error, #FCA5A5)', fontSize: '13px' }}>
      {error}
    </div>
  ) : null;

  if (!challenge) {
    return (
      <form
        style={form}
        onSubmit={(event) => {
          event.preventDefault();
          void sendCode();
        }}
      >
        <label style={label}>
          Mobile number
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            style={field}
          />
        </label>
        {alert}
        <button type="submit" disabled={busy || !session.ready} style={primary(busy)}>
          {busy ? 'Sending...' : 'Send code'}
        </button>
      </form>
    );
  }

  const incomplete = otp.length !== 6;
  return (
    <form style={form} onSubmit={verify}>
      <p style={{ margin: 0, fontSize: '14px' }}>We sent a code to {challenge.maskedPhone}.</p>
      <label style={label}>
        6-digit code
        <input
          ref={codeRef}
          type="text"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
          style={{ ...field, letterSpacing: '0.3em' }}
        />
      </label>
      {alert}
      <button type="submit" disabled={busy || incomplete} style={primary(busy || incomplete)}>
        {busy ? 'Checking...' : 'Sign in'}
      </button>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button
          type="button"
          disabled={busy || resendIn > 0}
          onClick={() => void sendCode()}
          style={textButton(busy || resendIn > 0)}
        >
          {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setChallenge(null);
            setError(null);
          }}
          style={textButton(busy)}
        >
          Use another number
        </button>
      </div>
    </form>
  );
}
