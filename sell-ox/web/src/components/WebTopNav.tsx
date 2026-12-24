'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  apiFetch,
  readCompareIds,
  readWebSession,
  subscribeCompareIds,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../lib/consumerApi';

interface NavLinkSpec {
  readonly href: string;
  readonly label: string;
  readonly highlight?: boolean;
}

const PRIMARY_LINKS: readonly NavLinkSpec[] = [
  { href: '/', label: 'Browse' },
  { href: '/explore', label: 'Explore Map' },
  { href: '/sell', label: '+ Sell', highlight: true },
  { href: '/deals', label: 'Deals & Chat' },
  { href: '/assistant', label: 'AI Assistant' },
  { href: '/me/ai', label: 'Connect AI (MCP)' },
  { href: '/developers', label: 'Developers' },
];

export function WebTopNav() {
  const pathname = usePathname() ?? '/';
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [compareCount, setCompareCount] = useState<number>(0);

  useEffect(() => {
    setSession(readWebSession());
    setCompareCount(readCompareIds().length);
    const unsubAuth = subscribeWebSession(() => setSession(readWebSession()));
    const unsubCmp = subscribeCompareIds(() => setCompareCount(readCompareIds().length));
    return () => {
      unsubAuth();
      unsubCmp();
    };
  }, []);

  const handleLogout = async () => {
    const current = readWebSession();
    try {
      if (current?.refreshToken) {
        await apiFetch('/v1/auth/logout', {
          method: 'POST',
          body: { refreshToken: current.refreshToken },
        });
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      writeWebSession(null);
    }
  };

  return (
    <nav aria-label="Primary Marketplace Navigation">
      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        {PRIMARY_LINKS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '8px 13px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: item.highlight ? '#FFFFFF' : isActive ? '#5B3FC0' : '#0F172A',
                  backgroundColor: item.highlight
                    ? '#7459D9'
                    : isActive
                      ? '#EDE7FF'
                      : '#F1F5F9',
                  border:
                    item.highlight
                      ? '1px solid transparent'
                      : isActive
                        ? '1px solid #C4B5FD'
                        : '1px solid #CBD5E1',
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}

        {compareCount > 0 && (
          <li>
            <Link
              href="/compare"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 700,
                color: '#4338CA',
                backgroundColor: '#EEF2FF',
                border: '1px solid #A5B4FC',
              }}
            >
              Compare ({compareCount})
            </Link>
          </li>
        )}

        {session ? (
          <>
            <li>
              <Link
                href="/inbox/agent-actions"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#7C2D12',
                  backgroundColor: '#FFF7ED',
                  border: '1px solid #FDBA74',
                }}
              >
                AI Approvals
              </Link>
            </li>
            <li>
              <Link
                href="/me"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#0F172A',
                  backgroundColor: '#E2E8F0',
                  border: '1px solid #94A3B8',
                }}
              >
                {session.user.displayName || 'My Account'}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => void handleLogout()}
                style={{
                  padding: '8px 11px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Sign Out
              </button>
            </li>
          </>
        ) : (
          <li>
            <Link
              href="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '8px 14px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundColor: '#7459D9',
              }}
            >
              Sign In
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

