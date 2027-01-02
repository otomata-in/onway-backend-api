'use client';

import type { NotificationDto, NotificationType } from '@sellox/contracts';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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
import {
  applyModeThemeTokens,
  getModeTheme,
  type SellOxModeKey,
} from '../lib/modeThemes';
import {
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
  getLocalizedModeLabel,
  type SupportedWebLocale,
} from '../lib/seoMetadata';
import { useWebLocale, type WebUiChromeKey } from './LocaleProvider';
import {
  isMobileSearchView,
  isMobileTabRoot,
  mobileParentPath,
  mobileTitleKeyFor,
  useMobileBarTitleValue,
} from '../lib/mobileBar';
import { MOBILE_BAR_ACTIONS_ID } from './MobileBarSlot';
import { ModeSelectorSheet } from './ModeSelectorSheet';
import { SxIcon, type SxIconName } from './SxIcon';
import { SxLoadingMark } from './SxLoadingMark';

interface NavLinkSpec {
  readonly href: string;
  readonly labelKey: WebUiChromeKey;
  readonly icon: SxIconName;
}

const DESKTOP_PRIMARY_LINKS: readonly NavLinkSpec[] = [
  { href: '/explore', labelKey: 'explore', icon: 'map' },
  { href: '/', labelKey: 'browse', icon: 'view_agenda' },
  { href: '/deals', labelKey: 'deals', icon: 'forum' },
  { href: '/assistant', labelKey: 'aiAssistant', icon: 'auto_awesome' },
];

const ACCOUNT_MENU_LINKS: readonly {
  readonly href: string;
  readonly label?: string;
  readonly labelKey?: WebUiChromeKey;
  readonly icon: SxIconName;
}[] = [
  { href: '/me', labelKey: 'me', icon: 'person' },
  { href: '/me/saved', labelKey: 'saved', icon: 'favorite' },
  { href: '/me/alerts', labelKey: 'alerts', icon: 'notifications' },
  { href: '/me/ai', label: 'Connect AI', icon: 'hub' },
  { href: '/inbox/agent-actions', label: 'AI Approvals', icon: 'smart_toy' },
  { href: '/developers', label: 'Developers', icon: 'code' },
  { href: '/me/settings', labelKey: 'settings', icon: 'settings' },
];

const THEME_STORAGE_KEY = 'sellox_theme';
const THEME_SYNC_EVENT = 'sellox:theme-updated';
const NOTIF_SYNC_EVENT = 'sellox:notifications-updated';

function resolveEffectiveTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') {
    return 'dark';
  }
  return 'light';
}

function notificationIconName(type: NotificationType): SxIconName {
  switch (type) {
    case 'NEW_MATCH':
      return 'search';
    case 'PRICE_DROP':
      return 'trending_down';
    case 'NEW_MESSAGE':
      return 'forum';
    case 'OFFER_RECEIVED':
    case 'OFFER_UPDATED':
      return 'handshake';
    case 'VISIT_REQUESTED':
    case 'VISIT_UPDATED':
    case 'VISIT_REMINDER':
      return 'calendar_today';
    case 'LISTING_EXPIRING':
    case 'LISTING_EXPIRED':
      return 'schedule';
    case 'LISTING_APPROVED':
      return 'check_circle';
    case 'LISTING_REJECTED':
      return 'warning';
    case 'LISTING_SOLD_WATCHED':
      return 'local_offer';
    case 'AGENT_ACTION_PENDING':
    case 'AGENT_ACTION_RESULT':
      return 'smart_toy';
    case 'REVIEW_RECEIVED':
      return 'star';
    case 'SAFETY_ALERT':
      return 'shield';
    case 'SYSTEM':
    default:
      return 'notifications';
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
    if (
      (segment === 'conversations' ||
        segment === 'conversation' ||
        segment === 'deals' ||
        segment === 'chat') &&
      id
    ) {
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
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function WebTopNav() {
  const pathname = usePathname() ?? '/';
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale, setLocale, t, tArb } = useWebLocale();

  const isTabRoot = isMobileTabRoot(pathname, searchParams);
  const pageBarTitle = useMobileBarTitleValue();
  const mobileTitleKey = isMobileSearchView(pathname, searchParams)
    ? 'actionSearch'
    : mobileTitleKeyFor(pathname);
  const mobileTitle = pageBarTitle ?? (mobileTitleKey ? tArb(mobileTitleKey) : 'Sell-Ox');

  // Counts in-app navigations so Back never leaves the site on a direct visit.
  const navigationCountRef = useRef<number>(-1);
  useEffect(() => {
    navigationCountRef.current += 1;
  }, [pathname]);

  const handleMobileBack = () => {
    // An open chat replaces the inbox URL, so its parent is always the inbox.
    if (pathname !== '/deals' && navigationCountRef.current > 0) {
      router.back();
    } else {
      router.push(mobileParentPath(pathname));
    }
  };

  const urlModeParam = searchParams?.get('mode');
  const [activeModeKey, setActiveModeKey] = useState<SellOxModeKey>('all');
  const [modeSheetOpen, setModeSheetOpen] = useState<boolean>(false);

  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [compareCount, setCompareCount] = useState<number>(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [accountOpen, setAccountOpen] = useState<boolean>(false);

  // Notifications state
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [notifLoading, setNotifLoading] = useState<boolean>(false);
  const [recentNotifs, setRecentNotifs] = useState<NotificationDto[]>([]);
  const bellContainerRef = useRef<HTMLDivElement | null>(null);
  const accountContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setCompareCount(readCompareIds().length);

    const syncThemeFromStorageOrSystem = () => {
      const resolved = resolveEffectiveTheme();
      setTheme(resolved);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = resolved;
      }
    };

    syncThemeFromStorageOrSystem();

    const onThemeSync = () => {
      syncThemeFromStorageOrSystem();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === THEME_STORAGE_KEY) {
        syncThemeFromStorageOrSystem();
      }
    };

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onMediaChange = (e: MediaQueryListEvent) => {
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') {
          return;
        }
      } catch {
        // Ignore storage errors
      }
      const next: 'light' | 'dark' = e.matches ? 'dark' : 'light';
      setTheme(next);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = next;
      }
    };

    window.addEventListener(THEME_SYNC_EVENT, onThemeSync);
    window.addEventListener('storage', onStorage);
    mql?.addEventListener('change', onMediaChange);

    const unsubAuth = subscribeWebSession(() => setSession(readWebSession()));
    const unsubCmp = subscribeCompareIds(() =>
      setCompareCount(readCompareIds().length),
    );
    return () => {
      window.removeEventListener(THEME_SYNC_EVENT, onThemeSync);
      window.removeEventListener('storage', onStorage);
      mql?.removeEventListener('change', onMediaChange);
      unsubAuth();
      unsubCmp();
    };
  }, []);

  // Sync mode from URL query parameter
  useEffect(() => {
    const resolved = getModeTheme(urlModeParam).key;
    setActiveModeKey(resolved);
  }, [urlModeParam]);

  // Apply mode-reactive CSS tokens to <html> whenever mode or theme changes
  useEffect(() => {
    applyModeThemeTokens(activeModeKey, theme);
  }, [activeModeKey, theme]);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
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
      if (
        bellContainerRef.current &&
        !bellContainerRef.current.contains(e.target as Node)
      ) {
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

  // Close account dropdown on outside click / Escape
  useEffect(() => {
    if (!accountOpen) {
      return;
    }
    const onMouseDown = (e: MouseEvent) => {
      if (
        accountContainerRef.current &&
        !accountContainerRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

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
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(THEME_SYNC_EVENT, {
          detail: { choice: next, resolved: next },
        }),
      );
    }
  };

  const toggleNotifDropdown = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    setAccountOpen(false);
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
      setRecentNotifs((prev) =>
        prev.map((item) => ({ ...item, isRead: true })),
      );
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
      setAccountOpen(false);
    }
  };

  const activeMode = getModeTheme(activeModeKey);
  const activePalette = theme === 'dark' ? activeMode.dark : activeMode.light;
  const localizedActiveModeLabel =
    activeModeKey === 'all'
      ? tArb('modeAll')
      : getLocalizedModeLabel(activeModeKey, locale) || activeMode.label;

  const renderModeSwitcherPill = () => (
    <button
      type="button"
      onClick={() => setModeSheetOpen(true)}
      aria-label={`Switch marketplace mode (current: ${localizedActiveModeLabel})`}
      aria-haspopup="dialog"
      aria-expanded={modeSheetOpen}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '7px 11px',
        borderRadius: '999px',
        border: `1px solid ${activePalette.primary}44`,
        backgroundColor: activePalette.soft,
        color: activePalette.badge,
        fontSize: '13px',
        fontWeight: 700,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      <SxIcon name={activeMode.icon} size={16} color={activePalette.primary} />
      <span>{localizedActiveModeLabel}</span>
      <SxIcon name="chevron_down" size={14} color={activePalette.primary} />
    </button>
  );

  const renderGlobeIcon = (size: number) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={true}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13.5 13.5 0 0 1 3.6 9 13.5 13.5 0 0 1-3.6 9 13.5 13.5 0 0 1-3.6-9A13.5 13.5 0 0 1 12 3z" />
    </svg>
  );

  const renderLanguagePill = (variant: 'desktop' | 'drawer') => {
    const isDrawer = variant === 'drawer';
    const activeMeta = WEB_LOCALE_METADATA[locale];
    const displayLabel = isDrawer
      ? `${activeMeta.nativeName} — ${activeMeta.englishName}`
      : locale === 'en'
        ? 'EN'
        : activeMeta.nativeName;

    return (
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: isDrawer ? 'space-between' : 'center',
          gap: '5px',
          padding: isDrawer
            ? '8px 14px'
            : '7px 11px',
          borderRadius: '999px',
          border: '1px solid var(--sx-border)',
          backgroundColor: 'var(--sx-surface-elevated)',
          color: 'var(--sx-ink)',
          fontSize: '13px',
          fontWeight: 700,
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
          flexShrink: 0,
          width: isDrawer ? '100%' : 'auto',
          cursor: 'pointer',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            minWidth: 0,
            pointerEvents: 'none',
          }}
        >
          <span style={{ color: 'var(--sx-ink-muted)', display: 'inline-flex' }}>
            {renderGlobeIcon(15)}
          </span>
          <span
            style={{
              maxWidth: isDrawer ? 'none' : '76px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {displayLabel}
          </span>
        </span>
        <SxIcon
          name="chevron_down"
          size={14}
          color="var(--sx-ink-muted)"
          style={{ pointerEvents: 'none' }}
        />
        <select
          aria-label={t('language')}
          title={`${t('language')}: ${activeMeta.nativeName} (${activeMeta.englishName})`}
          value={locale}
          onChange={(e) => setLocale(e.target.value as SupportedWebLocale)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            cursor: 'pointer',
            appearance: 'none',
            WebkitAppearance: 'none',
            border: 'none',
            backgroundColor: 'var(--sx-surface-elevated)',
            color: 'var(--sx-ink)',
            fontSize: '16px',
          }}
        >
          {SUPPORTED_WEB_LOCALES.map((code) => {
            const meta = WEB_LOCALE_METADATA[code];
            return (
              <option key={code} value={code} lang={meta.bcp47}>
                {`${meta.nativeName} — ${meta.englishName}`}
              </option>
            );
          })}
        </select>
      </div>
    );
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
        borderRadius: '10px',
        border: '1px solid var(--sx-border)',
        backgroundColor: 'var(--sx-surface-elevated)',
        color: 'var(--sx-ink)',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <SxIcon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} />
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
            borderRadius: '10px',
            border: notifOpen
              ? '1px solid var(--sx-mode-primary)'
              : '1px solid var(--sx-border)',
            backgroundColor: notifOpen
              ? 'var(--sx-mode-soft)'
              : 'var(--sx-surface-elevated)',
            color: notifOpen ? 'var(--sx-mode-primary)' : 'var(--sx-ink)',
            cursor: 'pointer',
          }}
        >
          <SxIcon name="notifications" size={18} />
          {unreadCount > 0 && (
            <span
              className="sx-tabular"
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
              borderRadius: '14px',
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
                {t('notifications')} {unreadCount > 0 ? `(${unreadCount})` : ''}
              </strong>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--sx-mode-primary)',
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
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SxLoadingMark size={36} compact />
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
                          : 'var(--sx-mode-soft)',
                        padding: '10px 14px',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <span
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--sx-surface-elevated)',
                          color: 'var(--sx-mode-primary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '1px',
                        }}
                      >
                        <SxIcon name={notificationIconName(item.type)} size={15} />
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
                                border: '1px solid var(--sx-border)',
                                backgroundColor: 'var(--sx-surface)',
                                color: 'var(--sx-mode-primary)',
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
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--sx-mode-primary)',
                  textDecoration: 'none',
                }}
              >
                <span>View all notifications</span>
                <SxIcon name="arrow_forward" size={14} />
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
        gap: '5px',
        padding: fullWidth ? '10px 12px' : '7px 11px',
        borderRadius: '999px',
        textDecoration: 'none',
        fontSize: fullWidth ? '13.5px' : '12.5px',
        fontWeight: 700,
        color: '#FFFFFF',
        background: 'linear-gradient(135deg, #0F766E 0%, #4F46E5 100%)',
        border: '1px solid transparent',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        ...(fullWidth ? { width: '100%' } : {}),
      }}
    >
      <span>{t('brokerPro')}</span>
      <SxIcon name="open_in_new" size={13} color="#FFFFFF" />
    </a>
  );

  return (
    <>
      <nav
        aria-label="Primary Marketplace Navigation"
        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
      >
        {/* Desktop Single-Row Navigation (>=900px) */}
        <ul
          className="sx-nav-desktop"
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
          }}
        >
          <li>{renderModeSwitcherPill()}</li>

          <li>{renderLanguagePill('desktop')}</li>

          {DESKTOP_PRIMARY_LINKS.map((item) => {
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
                    gap: '5px',
                    padding: '7px 10px',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: isActive ? 700 : 600,
                    color: isActive ? 'var(--sx-mode-primary)' : 'var(--sx-ink)',
                    backgroundColor: isActive
                      ? 'var(--sx-mode-soft)'
                      : 'transparent',
                    border: isActive
                      ? '1px solid var(--sx-border-subtle)'
                      : '1px solid transparent',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <SxIcon
                    name={item.icon}
                    size={16}
                    color={isActive ? 'var(--sx-mode-primary)' : 'var(--sx-ink-muted)'}
                  />
                  <span>{t(item.labelKey)}</span>
                </Link>
              </li>
            );
          })}

          <li>
            <Link
              href="/sell"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 13px',
                borderRadius: '999px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundColor: 'var(--sx-mode-cta, #4F46E5)',
                whiteSpace: 'nowrap',
              }}
            >
              <SxIcon name="add" size={16} color="#FFFFFF" strokeWidth={2.4} />
              <span>{t('sell')}</span>
            </Link>
          </li>

          <li>{renderBrokerPill(false)}</li>

          {compareCount > 0 && (
            <li>
              <Link
                href="/compare"
                className="sx-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 10px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--sx-mode-badge)',
                  backgroundColor: 'var(--sx-mode-soft)',
                  border: '1px solid var(--sx-border)',
                  whiteSpace: 'nowrap',
                }}
              >
                <SxIcon name="compare_arrows" size={15} />
                <span>{compareCount}</span>
              </Link>
            </li>
          )}

          {session && <li>{renderNotificationBell()}</li>}

          <li>{renderThemeToggle()}</li>

          {session ? (
            <li style={{ position: 'relative' }}>
              <div ref={accountContainerRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 11px',
                    borderRadius: '10px',
                    border: accountOpen
                      ? '1px solid var(--sx-mode-primary)'
                      : '1px solid var(--sx-border)',
                    backgroundColor: accountOpen
                      ? 'var(--sx-mode-soft)'
                      : 'var(--sx-surface-elevated)',
                    color: 'var(--sx-ink)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <SxIcon name="person" size={16} />
                  <span
                    style={{
                      maxWidth: '104px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {session.user.displayName || 'Me'}
                  </span>
                  <SxIcon name="chevron_down" size={14} />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: '220px',
                      backgroundColor: 'var(--sx-surface)',
                      border: '1px solid var(--sx-border)',
                      borderRadius: '14px',
                      boxShadow: 'var(--sx-shadow-lg)',
                      padding: '6px',
                      zIndex: 120,
                      display: 'grid',
                      gap: '2px',
                    }}
                  >
                    {ACCOUNT_MENU_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                          padding: '9px 10px',
                          borderRadius: '9px',
                          textDecoration: 'none',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--sx-ink)',
                        }}
                      >
                        <SxIcon
                          name={item.icon}
                          size={16}
                          color="var(--sx-ink-muted)"
                        />
                        <span>{item.labelKey ? t(item.labelKey) : item.label}</span>
                      </Link>
                    ))}
                    <div
                      style={{
                        borderTop: '1px solid var(--sx-border-subtle)',
                        marginTop: '4px',
                        paddingTop: '4px',
                      }}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '9px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--sx-danger)',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <SxIcon name="logout" size={16} color="var(--sx-danger)" />
                        <span>{t('signOut')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </li>
          ) : (
            <li>
              <Link
                href="/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 13px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  backgroundColor: 'var(--sx-brand)',
                  whiteSpace: 'nowrap',
                }}
              >
                <SxIcon name="login" size={15} color="#FFFFFF" />
                <span>{t('signIn')}</span>
              </Link>
            </li>
          )}
        </ul>

        {/* Mobile bar (<=900px): mode bar on tab roots, back + title elsewhere */}
        <div className="sx-nav-mobile-actions">
          {isTabRoot ? (
            <>
              <button
                type="button"
                className="sx-mobile-mode-pill"
                onClick={() => setModeSheetOpen(true)}
                aria-label={`Switch marketplace mode (current: ${localizedActiveModeLabel})`}
                aria-haspopup="dialog"
                aria-expanded={modeSheetOpen}
              >
                <span className="sx-mobile-mode-pill-icon" aria-hidden="true">
                  <SxIcon
                    name={activeModeKey === 'all' ? 'category' : activeMode.icon}
                    size={15}
                    color="#FFFFFF"
                  />
                </span>
                <span className="sx-mobile-mode-pill-label">{localizedActiveModeLabel}</span>
                <SxIcon name="chevron_down" size={18} color="currentColor" />
              </button>

              <Link
                href="/?focus=search"
                className="sx-mobile-bar-btn"
                aria-label={tArb('actionSearch')}
              >
                <SxIcon name="search" size={22} />
              </Link>

              <Link
                href="/assistant"
                className="sx-mobile-bar-btn"
                aria-label={t('aiAssistant')}
                style={{ color: 'var(--sx-mode-primary)' }}
              >
                <SxIcon name="auto_awesome" size={22} />
              </Link>

              {pathname === '/deals' && (
                <Link
                  href="/inbox/agent-actions"
                  className="sx-mobile-bar-btn"
                  aria-label={tArb('agentActionsAppBarTitle')}
                  style={{ color: 'var(--sx-mode-primary)' }}
                >
                  <SxIcon name="checklist" size={22} />
                </Link>
              )}

              <Link
                href="/notifications"
                className="sx-mobile-bar-btn"
                aria-label={
                  unreadCount > 0
                    ? `${t('notifications')} (${unreadCount})`
                    : t('notifications')
                }
              >
                <SxIcon name="notifications" size={22} />
                {session && unreadCount > 0 && (
                  <span className="sx-mobile-bar-badge sx-tabular">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                className="sx-mobile-bar-btn"
                onClick={handleMobileBack}
                aria-label={tArb('actionBack')}
              >
                <SxIcon name="arrow_back" size={22} />
              </button>
              <span className="sx-mobile-bar-title">{mobileTitle}</span>
              <span id={MOBILE_BAR_ACTIONS_ID} className="sx-mobile-bar-actions" />
            </>
          )}

          <button
            type="button"
            className="sx-nav-mobile-toggle sx-mobile-bar-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            <SxIcon name={mobileOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>

        {/* Mobile Overflow Drawer (<900px) */}
        <div
          className="sx-nav-mobile-drawer"
          data-open={mobileOpen ? 'true' : 'false'}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            {renderBrokerPill(true)}

            <div style={{ display: 'grid', gap: '4px' }}>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink-muted)',
                  paddingLeft: '2px',
                }}
              >
                {t('language')}
              </span>
              {renderLanguagePill('drawer')}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="sx-mobile-drawer-row"
            >
              <SxIcon
                name={theme === 'dark' ? 'light_mode' : 'dark_mode'}
                size={18}
                color="var(--sx-ink-muted)"
              />
              <span>{tArb('settingsThemeTitle')}</span>
              <span className="sx-mobile-drawer-row-value">
                {tArb(theme === 'dark' ? 'settingsThemeDark' : 'settingsThemeLight')}
              </span>
            </button>

            {compareCount > 0 && (
              <Link
                href="/compare"
                onClick={() => setMobileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-mode-badge)',
                  backgroundColor: 'var(--sx-mode-soft)',
                  border: '1px solid var(--sx-border)',
                }}
              >
                <SxIcon name="compare_arrows" size={16} />
                <span>Compare ({compareCount})</span>
              </Link>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '8px',
              }}
            >
              {[
                { href: '/me/saved', label: t('saved'), icon: 'favorite' as SxIconName },
                { href: '/me/alerts', label: t('alerts'), icon: 'notifications' as SxIconName },
                { href: '/me/ai', label: 'Connect AI', icon: 'hub' as SxIconName },
                {
                  href: '/inbox/agent-actions',
                  label: 'AI Approvals',
                  icon: 'smart_toy' as SxIconName,
                },
                { href: '/developers', label: 'Developers', icon: 'code' as SxIconName },
                { href: '/me/settings', label: t('settings'), icon: 'settings' as SxIconName },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--sx-ink)',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    border: '1px solid var(--sx-border-subtle)',
                  }}
                >
                  <SxIcon name={item.icon} size={16} color="var(--sx-ink-muted)" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>

            <div
              style={{
                borderTop: '1px solid var(--sx-border-subtle)',
                paddingTop: '8px',
                display: 'grid',
                gap: '8px',
              }}
            >
              {session ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-danger)',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <SxIcon name="logout" size={16} color="var(--sx-danger)" />
                  <span>{t('signOut')}</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#FFFFFF',
                    backgroundColor: 'var(--sx-brand)',
                  }}
                >
                  <SxIcon name="login" size={16} color="#FFFFFF" />
                  <span>{t('signIn')}</span>
                </Link>
              )}
            </div>

            <div className="sx-mobile-drawer-legal">
              {[
                { href: '/help', label: tArb('settingsHelpFaqTitle') },
                { href: '/partners', label: 'Partners' },
                { href: '/legal/privacy', label: 'Privacy' },
                { href: '/legal/terms', label: 'Terms' },
                { href: '/legal/prohibited-items', label: 'Prohibited Items' },
              ].map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <ModeSelectorSheet
        open={modeSheetOpen}
        activeModeKey={activeModeKey}
        colorScheme={theme}
        onClose={() => setModeSheetOpen(false)}
        onSelectMode={(modeKey) => setActiveModeKey(modeKey)}
      />
    </>
  );
}
