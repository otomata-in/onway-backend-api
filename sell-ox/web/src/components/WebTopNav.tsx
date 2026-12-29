'use client';

import type { NotificationDto, NotificationType } from '@sellox/contracts';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiFetch,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationsRead,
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

const THEME_STORAGE_KEY = 'sellox_theme';
const NOTIF_SYNC_EVENT = 'sellox:notifications-updated';

function notificationIcon(type: NotificationType): string {
  switch (type) {
    case 'NEW_MATCH':
      return '🔎';
    case 'PRICE_DROP':
      return '📉';
    case 'NEW_MESSAGE':
      return '💬';
    case 'OFFER_RECEIVED':
    case 'OFFER_UPDATED':
      return '🤝';
    case 'VISIT_REQUESTED':
    case 'VISIT_UPDATED':
    case 'VISIT_REMINDER':
      return '📅';
    case 'LISTING_EXPIRING':
    case 'LISTING_EXPIRED':
      return '⏳';
    case 'LISTING_APPROVED':
      return '✅';
    case 'LISTING_REJECTED':
      return '⚠️';
    case 'LISTING_SOLD_WATCHED':
      return '🏷️';
    case 'AGENT_ACTION_PENDING':
    case 'AGENT_ACTION_RESULT':
      return '🤖';
    case 'REVIEW_RECEIVED':
      return '⭐';
    case 'SAFETY_ALERT':
      return '🛡️';
    case 'SYSTEM':
    default:
      return '🔔';
  }
}

function resolveNotificationTarget(item: NotificationDto): string {
  const entityType = (item.entityType ?? '').toUpperCase();
  const entityId = item.entityId ?? '';
  const deepLink = item.deepLink ?? '';

  if (entityType === 'CONVERSATION' && entityId) {
    return `/deals?c=${encodeURIComponent(entityId)}`;
  }
  if (entityType === 'LISTING' && entityId) {
    return `/listing/${encodeURIComponent(entityId)}`;
  }
  if (entityType === 'AGENT_ACTION') {
    return '/inbox/agent-actions';
  }
  if (entityType === 'VISIT') {
    return entityId ? `/deals?c=${encodeURIComponent(entityId)}` : '/deals';
  }

  if (deepLink.startsWith('sellox://')) {
    const cleaned = deepLink.slice('sellox://'.length).replace(/^\/+/, '');
    const [segment, id] = cleaned.split('/');
    if ((segment === 'conversations' || segment === 'conversation' || segment === 'deals' || segment === 'chat') && id) {
      return `/deals?c=${encodeURIComponent(id)}`;
    }
    if ((segment === 'listings' || segment === 'listing') && id) {
      return `/listing/${encodeURIComponent(id)}`;
    }
    if (segment === 'agent-actions' || segment === 'approvals') {
      return '/inbox/agent-actions';
    }
    if (segment === 'sell') {
      return '/sell';
    }
    if (segment === 'alerts' || segment === 'saved-searches') {
      return '/me/alerts';
    }
    if (segment === 'me' || segment === 'profile') {
      return '/me';
    }
  }

  switch (item.type) {
    case 'NEW_MESSAGE':
    case 'OFFER_RECEIVED':
    case 'OFFER_UPDATED':
    case 'VISIT_REQUESTED':
    case 'VISIT_UPDATED':
    case 'VISIT_REMINDER':
      return '/deals';
    case 'AGENT_ACTION_PENDING':
    case 'AGENT_ACTION_RESULT':
      return '/inbox/agent-actions';
    case 'NEW_MATCH':
      return '/me/alerts';
    case 'LISTING_EXPIRING':
    case 'LISTING_EXPIRED':
    case 'LISTING_REJECTED':
      return '/sell';
    case 'PRICE_DROP':
    case 'LISTING_APPROVED':
    case 'LISTING_SOLD_WATCHED':
      return '/explore';
    case 'REVIEW_RECEIVED':
    case 'SAFETY_ALERT':
    case 'SYSTEM':
    default:
      return '/me';
  }
}

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) {
    return '';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) {
    return 'just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) {
    return `${diffDay}d ago`;
  }
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function WebTopNav() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [compareCount, setCompareCount] = useState<number>(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  // Notifications state
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [notifLoading, setNotifLoading] = useState<boolean>(false);
  const [recentNotifs, setRecentNotifs] = useState<NotificationDto[]>([]);
  const bellContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setCompareCount(readCompareIds().length);

    if (typeof document !== 'undefined') {
      const currentAttr = document.documentElement.dataset.theme;
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const resolved = currentAttr === 'dark' || saved === 'dark' ? 'dark' : 'light';
      setTheme(resolved);
    }

    const unsubAuth = subscribeWebSession(() => setSession(readWebSession()));
    const unsubCmp = subscribeCompareIds(() => setCompareCount(readCompareIds().length));
    return () => {
      unsubAuth();
      unsubCmp();
    };
  }, []);

  // Close mobile drawer & dropdown on route change
  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  const pollUnreadCount = useCallback(async () => {
    if (!readWebSession()) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await fetchUnreadNotificationCount();
      setUnreadCount(data.unreadNotifications ?? 0);
    } catch {
      // Non-fatal background poll error
    }
  }, []);

  useEffect(() => {
    if (!session) {
      setUnreadCount(0);
      setRecentNotifs([]);
      setNotifOpen(false);
      return;
    }

    void pollUnreadCount();
    const interval = window.setInterval(() => {
      void pollUnreadCount();
    }, 30_000);

    const onFocus = () => {
      void pollUnreadCount();
    };
    const onSync = () => {
      void pollUnreadCount();
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener(NOTIF_SYNC_EVENT, onSync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(NOTIF_SYNC_EVENT, onSync);
    };
  }, [session, pollUnreadCount]);

  // Close notification dropdown on outside click / Escape
  useEffect(() => {
    if (!notifOpen) {
      return;
    }
    const onMouseDown = (e: MouseEvent) => {
      if (bellContainerRef.current && !bellContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = next;
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleNotifDropdown = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    if (nextOpen) {
      setNotifLoading(true);
      try {
        const list = await fetchNotifications({ limit: 6 });
        setRecentNotifs(list);
      } catch {
        // Keep prior list on error
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleMarkOneRead = async (id: string) => {
    try {
      const res = await markNotificationsRead({ notificationIds: [id] });
      setUnreadCount(res.unreadCount);
      setRecentNotifs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      );
      window.dispatchEvent(new CustomEvent(NOTIF_SYNC_EVENT));
    } catch {
      // Ignore transient error
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markNotificationsRead({ all: true });
      setUnreadCount(res.unreadCount);
      setRecentNotifs((prev) => prev.map((item) => ({ ...item, isRead: true })));
      window.dispatchEvent(new CustomEvent(NOTIF_SYNC_EVENT));
    } catch {
      // Ignore transient error
    }
  };

  const handleNotificationClick = async (item: NotificationDto) => {
    setNotifOpen(false);
    if (!item.isRead) {
      void handleMarkOneRead(item.id);
    }
    router.push(resolveNotificationTarget(item));
  };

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
      setMobileOpen(false);
    }
  };

  const renderThemeToggle = () => (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        borderRadius: '8px',
        border: '1px solid var(--sx-border)',
        backgroundColor: 'var(--sx-surface-elevated)',
        color: 'var(--sx-ink)',
        fontSize: '16px',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );

  const renderNotificationBell = () => {
    if (!session) {
      return null;
    }
    return (
      <div ref={bellContainerRef} style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => void toggleNotifDropdown()}
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : 'Notifications'
          }
          aria-expanded={notifOpen}
          aria-haspopup="dialog"
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            border: notifOpen
              ? '1px solid var(--sx-brand)'
              : '1px solid var(--sx-border)',
            backgroundColor: notifOpen
              ? 'var(--sx-brand-soft)'
              : 'var(--sx-surface-elevated)',
            color: 'var(--sx-ink)',
            fontSize: '16px',
            cursor: 'pointer',
          }}
        >
          <span aria-hidden="true">🔔</span>
          {unreadCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                minWidth: '18px',
                height: '18px',
                padding: '0 5px',
                borderRadius: '999px',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                fontSize: '10.5px',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
                border: '2px solid var(--sx-surface)',
              }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {notifOpen && (
          <div
            role="dialog"
            aria-label="Recent notifications"
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 8px)',
              width: 'min(360px, 90vw)',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '12px',
              boxShadow: 'var(--sx-shadow-lg)',
              zIndex: 120,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderBottom: '1px solid var(--sx-border-subtle)',
              }}
            >
              <strong style={{ fontSize: '14px', color: 'var(--sx-ink)' }}>
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </strong>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--sx-brand)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  Mark all read
                </button>
              )}
            </div>

            <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
              {notifLoading ? (
                <div
                  style={{
                    padding: '20px 14px',
                    fontSize: '13px',
                    color: 'var(--sx-ink-muted)',
                    textAlign: 'center',
                  }}
                >
                  Loading notifications…
                </div>
              ) : recentNotifs.length === 0 ? (
                <div
                  style={{
                    padding: '24px 14px',
                    fontSize: '13px',
                    color: 'var(--sx-ink-muted)',
                    textAlign: 'center',
                  }}
                >
                  You&apos;re all caught up! No notifications yet.
                </div>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {recentNotifs.map((item) => (
                    <li
                      key={item.id}
                      style={{
                        borderBottom: '1px solid var(--sx-border-subtle)',
                        backgroundColor: item.isRead
                          ? 'transparent'
                          : 'var(--sx-brand-soft)',
                        padding: '10px 14px',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{ fontSize: '17px', lineHeight: 1.2, flexShrink: 0 }}
                      >
                        {notificationIcon(item.type)}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <button
                          type="button"
                          onClick={() => void handleNotificationClick(item)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            margin: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            width: '100%',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: item.isRead ? 600 : 700,
                              color: 'var(--sx-ink)',
                              lineHeight: 1.3,
                            }}
                          >
                            {item.title}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--sx-ink-secondary)',
                              marginTop: '2px',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {item.body}
                          </div>
                        </button>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: '6px',
                            gap: '8px',
                          }}
                        >
                          <span style={{ fontSize: '11px', color: 'var(--sx-ink-muted)' }}>
                            {formatRelativeTime(item.createdAt)}
                          </span>
                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() => void handleMarkOneRead(item.id)}
                              style={{
                                border: '1px solid var(--sx-brand-border)',
                                backgroundColor: 'var(--sx-surface)',
                                color: 'var(--sx-brand)',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '2px 7px',
                                cursor: 'pointer',
                              }}
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderTop: '1px solid var(--sx-border-subtle)',
                textAlign: 'center',
                backgroundColor: 'var(--sx-surface-subtle)',
              }}
            >
              <Link
                href="/notifications"
                onClick={() => setNotifOpen(false)}
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--sx-brand)',
                  textDecoration: 'none',
                }}
              >
                View all notifications →
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderBrokerPill = (fullWidth = false) => (
    <a
      href="/broker"
      target="_blank"
      rel="noopener noreferrer"
      title="Open Broker Pro Workspace in a new window"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: fullWidth ? 'center' : 'flex-start',
        gap: '4px',
        padding: '7px 12px',
        borderRadius: '999px',
        textDecoration: 'none',
        fontSize: '12.5px',
        fontWeight: 700,
        color: '#FFFFFF',
        background: 'linear-gradient(135deg, #0F766E 0%, #7459D9 100%)',
        border: '1px solid transparent',
        whiteSpace: 'nowrap',
        ...(fullWidth ? { width: '100%' } : {}),
      }}
    >
      Broker Pro ↗
    </a>
  );

  return (
    <nav aria-label="Primary Marketplace Navigation" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      {/* Desktop Navigation */}
      <ul
        className="sx-nav-desktop"
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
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
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: item.highlight
                    ? '#FFFFFF'
                    : isActive
                      ? 'var(--sx-brand)'
                      : 'var(--sx-ink)',
                  backgroundColor: item.highlight
                    ? 'var(--sx-brand)'
                    : isActive
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface-elevated)',
                  border: item.highlight
                    ? '1px solid transparent'
                    : isActive
                      ? '1px solid var(--sx-brand-border)'
                      : '1px solid var(--sx-border)',
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}

        <li>{renderBrokerPill()}</li>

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
                  padding: '8px 11px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#9A3412',
                  backgroundColor: '#FFF7ED',
                  border: '1px solid #FDBA74',
                }}
              >
                AI Approvals
              </Link>
            </li>
            <li>{renderNotificationBell()}</li>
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
                  color: 'var(--sx-ink)',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  border: '1px solid var(--sx-border)',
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
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink-secondary)',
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
                backgroundColor: 'var(--sx-brand)',
              }}
            >
              Sign In
            </Link>
          </li>
        )}

        <li>{renderThemeToggle()}</li>
      </ul>

      {/* Mobile Compact Action Bar (<900px) */}
      <div className="sx-nav-mobile-actions">
        {session && (
          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : 'Notifications'
            }
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-elevated)',
              color: 'var(--sx-ink)',
              textDecoration: 'none',
              fontSize: '16px',
            }}
          >
            🔔
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  minWidth: '17px',
                  height: '17px',
                  padding: '0 4px',
                  borderRadius: '999px',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        )}
        {renderThemeToggle()}
        <button
          type="button"
          className="sx-nav-mobile-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Slide-Down Drawer (<900px) */}
      <div className="sx-nav-mobile-drawer" data-open={mobileOpen ? 'true' : 'false'}>
        <div style={{ display: 'grid', gap: '8px' }}>
          {PRIMARY_LINKS.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: item.highlight
                    ? '#FFFFFF'
                    : isActive
                      ? 'var(--sx-brand)'
                      : 'var(--sx-ink)',
                  backgroundColor: item.highlight
                    ? 'var(--sx-brand)'
                    : isActive
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface-elevated)',
                  border: item.highlight
                    ? '1px solid transparent'
                    : '1px solid var(--sx-border)',
                }}
              >
                <span>{item.label}</span>
                {isActive && <span aria-hidden="true">•</span>}
              </Link>
            );
          })}

          {renderBrokerPill(true)}

          {compareCount > 0 && (
            <Link
              href="/compare"
              onClick={() => setMobileOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '10px 12px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: 700,
                color: '#4338CA',
                backgroundColor: '#EEF2FF',
                border: '1px solid #A5B4FC',
              }}
            >
              Compare ({compareCount})
            </Link>
          )}

          <div
            style={{
              borderTop: '1px solid var(--sx-border-subtle)',
              paddingTop: '8px',
              marginTop: '4px',
              display: 'grid',
              gap: '8px',
            }}
          >
            {session ? (
              <>
                <Link
                  href="/notifications"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: 'var(--sx-ink)',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    border: '1px solid var(--sx-border)',
                  }}
                >
                  <span>🔔 Notifications</span>
                  {unreadCount > 0 && (
                    <span
                      style={{
                        backgroundColor: '#DC2626',
                        color: '#FFFFFF',
                        borderRadius: '999px',
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/inbox/agent-actions"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#9A3412',
                    backgroundColor: '#FFF7ED',
                    border: '1px solid #FDBA74',
                  }}
                >
                  AI Approvals
                </Link>
                <Link
                  href="/me"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: 'var(--sx-ink)',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    border: '1px solid var(--sx-border)',
                  }}
                >
                  {session.user.displayName || 'My Account'}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink-secondary)',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  backgroundColor: 'var(--sx-brand)',
                }}
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
