'use client';

import type { NotificationDto, NotificationType } from '@sellox/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '../../components/LocaleProvider';
import {
  ConsumerApiError,
  deleteNotification,
  fetchNotifications,
  markNotificationsRead,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';
import { MobileLoadingState } from '../me/saved/MobileLoadingState';
import { MobileSignInState } from '../me/saved/MobileSignInState';
import { NotificationsMobileView } from './NotificationsMobileView';

const NOTIF_SYNC_EVENT = 'sellox:notifications-updated';

interface NotificationVisualMeta {
  readonly icon: string;
  readonly label: string;
  readonly accent: string;
}

const NOTIFICATION_META: Readonly<Record<NotificationType, NotificationVisualMeta>> = {
  NEW_MATCH: { icon: '🔎', label: 'Alert Match', accent: '#7459D9' },
  PRICE_DROP: { icon: '📉', label: 'Price Drop', accent: '#059669' },
  NEW_MESSAGE: { icon: '💬', label: 'Message', accent: '#2563EB' },
  OFFER_RECEIVED: { icon: '🤝', label: 'Offer Received', accent: '#0D9488' },
  OFFER_UPDATED: { icon: '🤝', label: 'Offer Update', accent: '#0D9488' },
  VISIT_REQUESTED: { icon: '📅', label: 'Visit Request', accent: '#D97706' },
  VISIT_UPDATED: { icon: '📅', label: 'Visit Update', accent: '#D97706' },
  VISIT_REMINDER: { icon: '⏰', label: 'Visit Reminder', accent: '#D97706' },
  LISTING_EXPIRING: { icon: '⏳', label: 'Expiring Soon', accent: '#EA580C' },
  LISTING_EXPIRED: { icon: '⌛', label: 'Listing Expired', accent: '#DC2626' },
  LISTING_APPROVED: { icon: '✅', label: 'Approved', accent: '#059669' },
  LISTING_REJECTED: { icon: '⚠️', label: 'Needs Review', accent: '#DC2626' },
  LISTING_SOLD_WATCHED: { icon: '🏷️', label: 'Watched Sold', accent: '#64748B' },
  AGENT_ACTION_PENDING: { icon: '🤖', label: 'AI Approval Needed', accent: '#7459D9' },
  AGENT_ACTION_RESULT: { icon: '🤖', label: 'AI Action Update', accent: '#7459D9' },
  REVIEW_RECEIVED: { icon: '⭐', label: 'New Review', accent: '#CA8A04' },
  SAFETY_ALERT: { icon: '🛡️', label: 'Safety Alert', accent: '#DC2626' },
  SYSTEM: { icon: '🔔', label: 'System', accent: '#475569' },
};

function resolveNotificationRoute(item: NotificationDto): {
  readonly href: string;
  readonly ctaKey: string;
} {
  const entityType = (item.entityType ?? '').toUpperCase();
  const entityId = item.entityId ?? '';
  const deepLink = item.deepLink ?? '';

  if (entityType === 'CONVERSATION' && entityId) {
    return { href: `/deals?c=${encodeURIComponent(entityId)}`, ctaKey: 'notifActionOpenChat' };
  }
  if (entityType === 'LISTING' && entityId) {
    return { href: `/listing/${encodeURIComponent(entityId)}`, ctaKey: 'notifActionViewListing' };
  }
  if (entityType === 'AGENT_ACTION') {
    return { href: '/inbox/agent-actions', ctaKey: 'notifActionReviewAction' };
  }
  if (entityType === 'VISIT') {
    return {
      href: entityId ? `/deals?c=${encodeURIComponent(entityId)}` : '/deals',
      ctaKey: 'notifActionViewVisit',
    };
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
      return { href: `/deals?c=${encodeURIComponent(id)}`, ctaKey: 'notifActionOpenChat' };
    }
    if ((segment === 'listings' || segment === 'listing') && id) {
      return { href: `/listing/${encodeURIComponent(id)}`, ctaKey: 'notifActionViewListing' };
    }
    if (segment === 'agent-actions' || segment === 'approvals') {
      return { href: '/inbox/agent-actions', ctaKey: 'notifActionReviewAction' };
    }
    if (segment === 'sell') {
      return { href: '/sell', ctaKey: 'notifActionViewDetails' };
    }
    if (segment === 'alerts' || segment === 'saved-searches') {
      return { href: '/me/alerts', ctaKey: 'notifActionViewAlerts' };
    }
    if (segment === 'me' || segment === 'profile') {
      return { href: '/me', ctaKey: 'notifActionViewDetails' };
    }
  }

  switch (item.type) {
    case 'NEW_MESSAGE':
      return { href: '/deals', ctaKey: 'notifActionOpenChat' };
    case 'OFFER_RECEIVED':
    case 'OFFER_UPDATED':
      return { href: '/deals', ctaKey: 'notifActionViewOffer' };
    case 'VISIT_REQUESTED':
    case 'VISIT_UPDATED':
    case 'VISIT_REMINDER':
      return { href: '/deals', ctaKey: 'notifActionViewVisit' };
    case 'AGENT_ACTION_PENDING':
    case 'AGENT_ACTION_RESULT':
      return { href: '/inbox/agent-actions', ctaKey: 'notifActionReviewAction' };
    case 'NEW_MATCH':
      return { href: '/me/alerts', ctaKey: 'notifActionViewAlerts' };
    case 'LISTING_EXPIRING':
    case 'LISTING_EXPIRED':
    case 'LISTING_REJECTED':
      return { href: '/sell', ctaKey: 'notifActionViewListing' };
    case 'PRICE_DROP':
    case 'LISTING_APPROVED':
    case 'LISTING_SOLD_WATCHED':
      return { href: '/explore', ctaKey: 'notifActionViewListing' };
    case 'REVIEW_RECEIVED':
      return { href: '/me', ctaKey: 'notifActionViewReview' };
    case 'SAFETY_ALERT':
      return { href: '/me/settings', ctaKey: 'notifActionSecuritySettings' };
    case 'SYSTEM':
    default:
      return { href: '/me', ctaKey: 'notifActionViewDetails' };
  }
}

function formatTimestamp(
  iso: string,
  t: (key: string, params?: Readonly<Record<string, string | number | boolean | null | undefined>>) => string,
): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) {
    return iso;
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) {
    return t('timeJustNow');
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return t('timeMinutesAgo', { minutes: diffMin });
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return t('timeHoursAgo', { hours: diffHr });
  }
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NotificationsPage() {
  const t = useT();
  const router = useRouter();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [sessionReady, setSessionReady] = useState<boolean>(false);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setSessionReady(true);
    return subscribeWebSession(() => setSession(readWebSession()));
  }, []);

  const loadNotifications = useCallback(async (unreadOnly: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({ unreadOnly, limit: 50 });
      setItems(data);
    } catch (err) {
      const msg =
        err instanceof ConsumerApiError
          ? err.message
          : t('notifLoadError');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (sessionReady && session) {
      void loadNotifications(tab === 'unread');
    }
  }, [sessionReady, session, tab, loadNotifications]);

  const notifyNavSync = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(NOTIF_SYNC_EVENT));
    }
  };

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    try {
      await markNotificationsRead({ notificationIds: [id] });
      setItems((prev) =>
        tab === 'unread'
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      );
      notifyNavSync();
    } catch (err) {
      setError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to mark notification as read.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    setError(null);
    try {
      await markNotificationsRead({ all: true });
      setItems((prev) =>
        tab === 'unread' ? [] : prev.map((item) => ({ ...item, isRead: true })),
      );
      notifyNavSync();
    } catch (err) {
      setError(
        err instanceof ConsumerApiError
          ? err.message
          : t('notifMarkAllError'),
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteNotification(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      notifyNavSync();
    } catch (err) {
      setError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to delete notification.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenItem = async (item: NotificationDto) => {
    const target = resolveNotificationRoute(item);
    if (!item.isRead) {
      try {
        await markNotificationsRead({ notificationIds: [item.id] });
        notifyNavSync();
      } catch {
        // Proceed with navigation even if mark-read fails
      }
    }
    router.push(target.href);
  };

  if (!sessionReady) {
    return (
      <>
        <MobileLoadingState />
        <section
          className="sx-desktop-only"
          style={{ maxWidth: '880px', margin: '0 auto', padding: '16px 0' }}
        >
          <p style={{ color: 'var(--sx-ink-muted)', fontSize: '14px' }}>
            {t('statusLoading')}
          </p>
        </section>
      </>
    );
  }

  if (!session) {
    return (
      <>
      <MobileSignInState icon="notifications" text={t('notifEmptySubtitle')} from="/notifications" />
      <section
        className="sx-desktop-only"
        style={{
          maxWidth: '580px',
          margin: '32px auto',
          padding: '28px',
          borderRadius: '14px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '32px', marginBottom: '8px' }} aria-hidden="true">
          🔔
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '22px', color: 'var(--sx-ink)' }}>
          Sign in to view your notifications
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: '14px', color: 'var(--sx-ink-secondary)' }}>
          Track buyer offers, chat messages, price drops, visit reminders, and AI
          approval alerts in one place.
        </p>
        <Link
          href="/login?from=/notifications"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '10px 18px',
            borderRadius: '8px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '14px',
          }}
        >
          {t('actionSignIn')}
        </Link>
      </section>
      </>
    );
  }

  const unreadInView = items.filter((item) => !item.isRead).length;

  return (
    <>
    <NotificationsMobileView
      items={items}
      tab={tab}
      loading={loading}
      error={error}
      busyId={busyId}
      markingAll={markingAll}
      unreadCount={unreadInView}
      ctaKeyFor={(item) => resolveNotificationRoute(item).ctaKey}
      onTab={setTab}
      onMarkAllRead={() => void handleMarkAllRead()}
      onMarkRead={(id) => void handleMarkRead(id)}
      onOpen={(item) => void handleOpenItem(item)}
      onDelete={(id) => void handleDelete(id)}
      onRetry={() => void loadNotifications(tab === 'unread')}
      onDismissError={() => setError(null)}
    />
    <section className="sx-desktop-only" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '26px', color: 'var(--sx-ink)' }}>
            {t('notifTitle')}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-muted)' }}>
            {t('notifEmptySubtitle')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => void loadNotifications(tab === 'unread')}
            disabled={loading}
            style={{
              padding: '8px 13px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? t('statusLoading') : t('agentActionsRefresh')}
          </button>
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            disabled={markingAll || unreadInView === 0}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid transparent',
              backgroundColor:
                unreadInView === 0 ? 'var(--sx-surface-elevated)' : 'var(--sx-brand)',
              color: unreadInView === 0 ? 'var(--sx-ink-muted)' : '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: markingAll || unreadInView === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {markingAll ? t('statusLoading') : t('notifMarkAllRead')}
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label={t('notifTitle')}
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '16px',
          borderBottom: '1px solid var(--sx-border-subtle)',
          paddingBottom: '10px',
        }}
      >
        {(
          [
            { key: 'all', label: t('notifFilterAll') },
            { key: 'unread', label: t('notifFilterUnread') },
          ] as const
        ).map((tabItem) => {
          const active = tab === tabItem.key;
          return (
            <button
              key={tabItem.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(tabItem.key)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: active
                  ? '1px solid var(--sx-brand-border)'
                  : '1px solid var(--sx-border)',
                backgroundColor: active
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface)',
                color: active ? 'var(--sx-brand)' : 'var(--sx-ink-secondary)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tabItem.label}
              {tabItem.key === 'unread' && unreadInView > 0 ? ` (${unreadInView})` : ''}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
            fontSize: '13.5px',
            marginBottom: '14px',
          }}
        >
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div
          style={{
            padding: '32px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            textAlign: 'center',
            color: 'var(--sx-ink-muted)',
            fontSize: '14px',
          }}
        >
          {t('statusLoading')}
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            padding: '40px 24px',
            borderRadius: '14px',
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '30px', marginBottom: '8px' }} aria-hidden="true">
            {tab === 'unread' ? '✨' : '🔔'}
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: 'var(--sx-ink)' }}>
            {t('notifEmptyTitle')}
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sx-ink-muted)' }}>
            {t('notifEmptySubtitle')}
          </p>
        </div>
      ) : (
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'grid',
            gap: '10px',
          }}
        >
          {items.map((item) => {
            const meta = NOTIFICATION_META[item.type] ?? NOTIFICATION_META.SYSTEM;
            const route = resolveNotificationRoute(item);
            const isBusy = busyId === item.id;

            return (
              <li
                key={item.id}
                style={{
                  borderRadius: '12px',
                  backgroundColor: item.isRead
                    ? 'var(--sx-surface)'
                    : 'var(--sx-brand-soft)',
                  border: item.isRead
                    ? '1px solid var(--sx-border)'
                    : '1px solid var(--sx-brand-border)',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  boxShadow: 'var(--sx-shadow-sm)',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    border: '1px solid var(--sx-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '19px',
                    flexShrink: 0,
                  }}
                >
                  {meta.icon}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                        color: meta.accent,
                      }}
                    >
                      {meta.label}
                    </span>
                    {!item.isRead && (
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '1px 7px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--sx-brand)',
                          color: '#FFFFFF',
                        }}
                      >
                        Unread
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--sx-ink-muted)',
                        marginLeft: 'auto',
                      }}
                    >
                      {formatTimestamp(item.createdAt, t)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleOpenItem(item)}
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
                        fontSize: '15px',
                        fontWeight: item.isRead ? 600 : 700,
                        color: 'var(--sx-ink)',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.title}
                    </div>
                    <p
                      style={{
                        margin: '4px 0 0',
                        fontSize: '13.5px',
                        color: 'var(--sx-ink-secondary)',
                        lineHeight: 1.45,
                      }}
                    >
                      {item.body}
                    </p>
                  </button>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '10px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenItem(item)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '7px',
                        border: '1px solid var(--sx-brand-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-brand)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t(route.ctaKey)} →
                    </button>

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(item.id)}
                        disabled={isBusy}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '7px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink-secondary)',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: isBusy ? 'wait' : 'pointer',
                        }}
                      >
                        Mark read
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      disabled={isBusy}
                      aria-label={`Delete notification: ${item.title}`}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '7px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-danger)',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: isBusy ? 'wait' : 'pointer',
                        marginLeft: 'auto',
                      }}
                    >
                      {t('actionDelete')}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
    </>
  );
}
