'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type CSSProperties } from 'react';
import { signOutOperator } from '../../lib/operatorSession';
import { useOperatorSession } from '../../lib/useOperatorSession';

const control: CSSProperties = {
  padding: '7px 12px',
  borderRadius: '8px',
  border: '1px solid #475569',
  backgroundColor: '#0F172A',
  color: '#F8FAFC',
  fontSize: '12px',
  fontWeight: 600,
  textDecoration: 'none',
  cursor: 'pointer',
};

const ROLE_NAMES: Readonly<Record<string, string>> = { ADMIN: 'admin', MODERATOR: 'moderator' };

/** Opens the sign-in page and comes back to this page afterwards. */
export function SignInLink() {
  const pathname = usePathname();
  const next = pathname && !pathname.startsWith('/login') ? pathname : null;
  return (
    <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} style={control}>
      Sign in
    </Link>
  );
}

export function SignedOutNotice({ purpose }: { readonly purpose: string }) {
  return (
    <section
      aria-label="Sign in needed"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '14px 16px',
        borderRadius: '10px',
        backgroundColor: '#1E293B',
        border: '1px solid #334155',
        fontSize: '14px',
      }}
    >
      <span>Sign in to {purpose}.</span>
      <SignInLink />
    </section>
  );
}

/** Who is signed in, and the way out. Shown in the header of every page. */
export function SessionBadge() {
  const { ready, signedIn, actor } = useOperatorSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready) {
    return null;
  }
  if (!signedIn) {
    return <SignInLink />;
  }

  const signOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await signOutOperator();
    } catch {
      setError('Could not sign out. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {error ? (
        <span role="alert" style={{ color: '#FCA5A5' }}>
          {error}
        </span>
      ) : null}
      <span style={{ color: '#CBD5E1' }}>
        Signed in as {ROLE_NAMES[actor?.role ?? ''] ?? 'dealer team'}
      </span>
      <button type="button" disabled={busy} onClick={() => void signOut()} style={control}>
        {busy ? 'Signing out...' : 'Sign out'}
      </button>
    </>
  );
}
