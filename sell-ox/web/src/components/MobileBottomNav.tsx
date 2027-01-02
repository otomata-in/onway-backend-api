'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  apiFetch,
  fetchUnreadNotificationCount,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../lib/consumerApi';
import { isMobileTabRoot } from '../lib/mobileBar';
import { useWebLocale } from './LocaleProvider';
import { SxIcon } from './SxIcon';

const NOTIF_SYNC_EVENT = 'sellox:notifications-updated';

function hasAnyPendingAgentActions(payload: unknown): boolean {
  if (Array.isArray(payload)) {
    return payload.length > 0;
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as {
      items?: unknown[];
      actions?: unknown[];
      total?: number;
      pendingCount?: number;
    };
    if (Array.isArray(obj.items)) return obj.items.length > 0;
    if (Array.isArray(obj.actions)) return obj.actions.length > 0;
    if (typeof obj.pendingCount === 'number') return obj.pendingCount > 0;
    if (typeof obj.total === 'number') return obj.total > 0;
  }
  return false;
}

export function MobileBottomNav() {
  const pathname = usePathname() ?? '/';
  const searchParams = useSearchParams();
  const { t } = useWebLocale();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [unreadDeals, setUnreadDeals] = useState<number>(0);
  const [hasPendingApprovals, setHasPendingApprovals] = useState<boolean>(false);

  useEffect(() => {
    setSession(readWebSession());
    return subscribeWebSession(() => setSession(readWebSession()));
  }, []);

  const pollUnread = useCallback(async () => {
    if (!readWebSession()) {
      setUnreadDeals(0);
      setHasPendingApprovals(false);
      return;
    }
    const [unreadRes, actionsRes] = await Promise.allSettled([
      fetchUnreadNotificationCount(),
      apiFetch<unknown>('/v1/me/agent-actions', {
        method: 'GET',
        query: { status: 'PENDING_APPROVAL', limit: 1 },
      }),
    ]);
    if (unreadRes.status === 'fulfilled') {
      setUnreadDeals(unreadRes.value.unreadMessages ?? 0);
    }
    if (actionsRes.status === 'fulfilled') {
      setHasPendingApprovals(hasAnyPendingAgentActions(actionsRes.value));
    }
  }, []);

  useEffect(() => {
    if (!session) {
      setUnreadDeals(0);
      setHasPendingApprovals(false);
      return;
    }

    void pollUnread();
    const interval = window.setInterval(() => {
      void pollUnread();
    }, 30_000);

    const onSync = () => {
      void pollUnread();
    };
    window.addEventListener('focus', onSync);
    window.addEventListener(NOTIF_SYNC_EVENT, onSync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onSync);
      window.removeEventListener(NOTIF_SYNC_EVENT, onSync);
    };
  }, [session, pollUnread]);

  // Hide on desktop Broker Pro workspace
  if (pathname === '/broker' || pathname.startsWith('/broker/')) {
    return null;
  }

  const isExplore = pathname === '/explore' || pathname.startsWith('/explore/');
  const isBrowse = pathname === '/';
  const isSell = pathname === '/sell' || pathname.startsWith('/sell/');
  const isDeals = pathname === '/deals' || pathname.startsWith('/deals/');
  const isMe =
    pathname === '/me' ||
    pathname.startsWith('/me/') ||
    pathname === '/inbox/agent-actions' ||
    pathname === '/notifications';

  const renderTab = (
    href: string,
    label: string,
    iconName: string,
    active: boolean,
    badgeCount = 0,
    amberDot = false,
  ) => (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '3px',
        flex: 1,
        minWidth: 0,
        textDecoration: 'none',
        padding: '4px 2px',
        color: active ? 'var(--sx-mode-badge, #3730A3)' : 'var(--sx-ink-secondary)',
      }}
    >
      <span
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '48px',
          height: '28px',
          borderRadius: '999px',
          backgroundColor: active ? 'var(--sx-mode-soft, #EEF2FF)' : 'transparent',
          transition: 'background-color 140ms ease',
        }}
      >
        <SxIcon
          name={iconName}
          size={22}
          color="currentColor"
        />
        {badgeCount > 0 && (
          <span
            className="sx-tabular"
            style={{
              position: 'absolute',
              top: '-4px',
              right: '2px',
              minWidth: '16px',
              height: '16px',
              padding: '0 4px',
              borderRadius: '999px',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontSize: '10px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
              border: '1.5px solid var(--sx-surface)',
            }}
          >
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
        {badgeCount === 0 && amberDot && (
          <span
            aria-label="Pending AI approvals"
            title="Pending AI approvals"
            style={{
              position: 'absolute',
              top: '1px',
              right: '8px',
              width: '9px',
              height: '9px',
              borderRadius: '999px',
              backgroundColor: '#F59E0B',
              border: '1.5px solid var(--sx-surface)',
            }}
          />
        )}
      </span>
      <span
        style={{
          maxWidth: '100%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          fontSize: '12px',
          fontWeight: active ? 700 : 500,
          lineHeight: 1.25,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    </Link>
  );

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="sx-mobile-bottom-nav"
      data-hidden={!isMobileTabRoot(pathname, searchParams)}
    >
      {renderTab('/explore', t('explore'), 'map', isExplore)}
      {renderTab('/', t('browse'), 'view_agenda', isBrowse)}

      <div
        style={{
          flex: 1.15,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Link
          href="/sell"
          aria-current={isSell ? 'page' : undefined}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            height: '42px',
            padding: '0 14px',
            borderRadius: '999px',
            backgroundColor: 'var(--sx-mode-cta, #4F46E5)',
            color: 'var(--sx-mode-on-cta, #FFFFFF)',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '-0.01em',
            boxShadow: '0 6px 16px rgba(79, 70, 229, 0.28)',
            whiteSpace: 'nowrap',
          }}
        >
          <SxIcon name="add" size={18} color="currentColor" strokeWidth={2.4} />
          <span>{t('sell')}</span>
        </Link>
      </div>

      {renderTab('/deals', t('deals'), 'forum', isDeals, session ? unreadDeals : 0)}
      {renderTab('/me', t('me'), 'person', isMe, 0, Boolean(session && hasPendingApprovals))}
    </nav>
  );
}
