'use client';

import type { DealerPortalMeDto } from '@sellox/contracts';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { LoginForm } from '../../app/login/LoginForm';
import { AdminApiHttpError } from '../../lib/apiClient';
import { createDealersApi } from '../../lib/dealersApi';
import { signOutOperator } from '../../lib/operatorSession';
import { useOperatorSession } from '../../lib/useOperatorSession';
import './dealerShell.css';

const NAV = [
  { href: '/dealers', label: 'Dealers' },
  { href: '/dealers/import', label: 'Import sheet' },
  { href: '/dealers/team', label: 'Team' },
] as const;

type Access =
  | { readonly state: 'checking' }
  | { readonly state: 'allowed'; readonly me: DealerPortalMeDto }
  | { readonly state: 'refused' }
  | { readonly state: 'failed' };

function isCurrent(pathname: string, href: string): boolean {
  if (href !== '/dealers') {
    return pathname.startsWith(href);
  }
  return !NAV.some((item) => item.href !== href && pathname.startsWith(item.href));
}

export function DealerShell({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname() ?? '/dealers';
  const { ready, signedIn, client } = useOperatorSession();
  const [access, setAccess] = useState<Access>({ state: 'checking' });
  const [attempt, setAttempt] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!signedIn) {
      setAccess({ state: 'checking' });
      return;
    }
    let current = true;
    setAccess({ state: 'checking' });
    createDealersApi(client)
      .me()
      .then(
        (me) => current && setAccess({ state: 'allowed', me }),
        (error: unknown) =>
          current &&
          setAccess({
            state:
              error instanceof AdminApiHttpError && error.status === 403 ? 'refused' : 'failed',
          }),
      );
    return () => {
      current = false;
    };
  }, [attempt, client, signedIn]);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await signOutOperator();
    } catch {
      // Still signed in: the button comes back and can be pressed again.
    } finally {
      setSigningOut(false);
    }
  };

  const allowed = signedIn && access.state === 'allowed';

  let body: ReactNode;
  if (!ready || (signedIn && access.state === 'checking')) {
    body = (
      <p role="status" className="ds-message">
        Loading...
      </p>
    );
  } else if (!signedIn) {
    body = (
      <section className="ds-signin" aria-labelledby="ds-signin-heading">
        <h1 id="ds-signin-heading">Sign in</h1>
        <p>We text a code to your registered number.</p>
        <LoginForm />
      </section>
    );
  } else if (access.state === 'refused') {
    body = (
      <p role="alert" className="ds-message">
        This number does not have access. Ask an admin to add it to the team.
      </p>
    );
  } else if (access.state === 'failed') {
    body = (
      <div role="alert" className="ds-message">
        <p>Could not reach Sell-Ox. Check your connection.</p>
        <button type="button" onClick={() => setAttempt((count) => count + 1)}>
          Try again
        </button>
      </div>
    );
  } else {
    body = children;
  }

  return (
    <div className="ds-root dl-root">
      <header className="ds-bar">
        <div className="ds-bar-inner">
          <Link href="/dealers" className="ds-brand">
            Sell-Ox <span>Dealers</span>
          </Link>
          {allowed ? (
            <nav aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}
          {signedIn ? (
            <div className="ds-user">
              {allowed ? <span>{access.me.name}</span> : null}
              <button type="button" disabled={signingOut} onClick={() => void signOut()}>
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          ) : null}
        </div>
      </header>
      <main className="ds-main">{body}</main>
    </div>
  );
}
