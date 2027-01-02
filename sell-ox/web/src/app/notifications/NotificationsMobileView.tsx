'use client';

import type { NotificationDto, NotificationType } from '@sellox/contracts';
import type { CSSProperties } from 'react';
import { useWebLocale } from '../../components/LocaleProvider';
import { MobileBarActions } from '../../components/MobileBarSlot';
import { SxIcon } from '../../components/SxIcon';
import { formatListRelative } from '../me/saved/mobileListHelpers';

const PRIMARY = 'var(--sx-mode-primary)';
const DANGER = 'var(--sx-danger)';
const GOOD = 'var(--sx-success)';
const CAUTION = 'var(--sx-warning)';

const TYPE_VISUALS: Readonly<Record<NotificationType, readonly [icon: string, accent: string]>> = {
  NEW_MATCH: ['search', PRIMARY],
  PRICE_DROP: ['trending_down', GOOD],
  NEW_MESSAGE: ['chat', PRIMARY],
  OFFER_RECEIVED: ['local_offer', PRIMARY],
  OFFER_UPDATED: ['local_offer', PRIMARY],
  VISIT_REQUESTED: ['calendar_today', PRIMARY],
  VISIT_UPDATED: ['calendar_today', PRIMARY],
  VISIT_REMINDER: ['calendar_today', PRIMARY],
  LISTING_EXPIRING: ['hourglass', CAUTION],
  LISTING_EXPIRED: ['hourglass', CAUTION],
  LISTING_APPROVED: ['verified', GOOD],
  LISTING_REJECTED: ['warning', DANGER],
  LISTING_SOLD_WATCHED: ['sell', PRIMARY],
  AGENT_ACTION_PENDING: ['smart_toy', CAUTION],
  AGENT_ACTION_RESULT: ['smart_toy', PRIMARY],
  REVIEW_RECEIVED: ['star', 'var(--sx-gold)'],
  SAFETY_ALERT: ['shield', DANGER],
  SYSTEM: ['notifications', PRIMARY],
};

export interface NotificationsMobileViewProps {
  readonly items: readonly NotificationDto[];
  readonly tab: 'all' | 'unread';
  readonly loading: boolean;
  readonly error: string | null;
  readonly busyId: string | null;
  readonly markingAll: boolean;
  readonly unreadCount: number;
  readonly ctaKeyFor: (item: NotificationDto) => string;
  readonly onTab: (tab: 'all' | 'unread') => void;
  readonly onMarkAllRead: () => void;
  readonly onMarkRead: (id: string) => void;
  readonly onOpen: (item: NotificationDto) => void;
  readonly onDelete: (id: string) => void;
  readonly onRetry: () => void;
  readonly onDismissError: () => void;
}

/** The app's notifications screen (`NotificationsScreen`), shown at <=900px. */
export function NotificationsMobileView({
  items,
  tab,
  loading,
  error,
  busyId,
  markingAll,
  unreadCount,
  ctaKeyFor,
  onTab,
  onMarkAllRead,
  onMarkRead,
  onOpen,
  onDelete,
  onRetry,
  onDismissError,
}: NotificationsMobileViewProps) {
  const { locale, tArb: t } = useWebLocale();
  const loadFailed = items.length === 0 && error !== null;
  const tabs = [
    { key: 'all', label: t('notifFilterAll') },
    {
      key: 'unread',
      label: `${t('notifFilterUnread')}${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
    },
  ] as const;

  return (
    <div className="sx-lists-m">
      <MobileBarActions>
        <button
          type="button"
          className="sx-lists-bar-text"
          disabled={markingAll || unreadCount === 0}
          onClick={onMarkAllRead}
        >
          {t('notifMarkAllRead')}
        </button>
      </MobileBarActions>

      <div
        className="sx-lists-chips sx-lists-notif-chips"
        role="tablist"
        aria-label={t('notifTitle')}
      >
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            className="sx-lists-chip"
            aria-selected={tab === key}
            onClick={() => onTab(key)}
          >
            {tab === key ? <SxIcon name="check" size={17} /> : null}
            {label}
          </button>
        ))}
      </div>

      {loading && items.length === 0 ? (
        <div className="sx-lists-state">
          <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
        </div>
      ) : loadFailed ? (
        <div className="sx-lists-state" role="alert">
          <p className="sx-lists-state-text">{t('notifLoadError')}</p>
          <button type="button" className="sx-lists-btn" data-kind="outline" onClick={onRetry}>
            {t('notifRetry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="sx-lists-state">
          <SxIcon name="notifications_off" size={48} />
          <h2 className="sx-lists-state-title" style={{ fontSize: '16px' }}>
            {t('notifEmptyTitle')}
          </h2>
          <p className="sx-lists-state-text" style={{ color: 'inherit' }}>
            {t('notifEmptySubtitle')}
          </p>
        </div>
      ) : (
        <ul className="sx-lists-notifs">
          {items.map((item) => {
            const [icon, accent] = TYPE_VISUALS[item.type] ?? TYPE_VISUALS.SYSTEM;
            const busy = busyId === item.id;
            return (
              <li
                key={item.id}
                className="sx-lists-notif"
                data-unread={!item.isRead}
                style={{ '--sxl-accent': accent } as CSSProperties}
              >
                <button
                  type="button"
                  className="sx-lists-notif-open"
                  onClick={() => onOpen(item)}
                >
                  <span className="sx-lists-notif-icon" aria-hidden="true">
                    <SxIcon name={icon} size={22} />
                  </span>
                  <span className="sx-lists-notif-main">
                    <strong>{item.title}</strong>
                    <span className="sx-lists-notif-body">{item.body}</span>
                    <span className="sx-lists-notif-cta">
                      {t(ctaKeyFor(item))}
                      <SxIcon name="chevron_right" size={13} />
                    </span>
                  </span>
                </button>
                <div className="sx-lists-notif-side">
                  <span>{formatListRelative(item.createdAt, locale, t)}</span>
                  <div>
                    {!item.isRead ? (
                      <button
                        type="button"
                        className="sx-lists-icon-btn"
                        aria-label={`Mark read: ${item.title}`}
                        disabled={busy}
                        onClick={() => onMarkRead(item.id)}
                      >
                        <SxIcon name="check" size={19} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="sx-lists-icon-btn"
                      aria-label={`${t('actionDelete')}: ${item.title}`}
                      disabled={busy}
                      onClick={() => onDelete(item.id)}
                    >
                      <SxIcon name="delete" size={19} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {error && !loadFailed ? (
        <div className="sx-lists-snack" role="alert">
          <span>{error}</span>
          <button type="button" onClick={onDismissError}>
            {t('actionClose')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
